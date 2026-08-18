const FeeStructure = require("../models/FeeStructure");
const User = require("../models/User.model");

/**
 * FEE CONCESSION ENGINE (Module 3)
 *
 * Evaluates the configured `discountRules` on active FeeStructure documents
 * plus any per-student concessions assigned by administrators (User
 * `concessions` array). Values are NEVER hard-coded — they come from the
 * school's own rule configuration.
 *
 * Priority model: every applicable rule produces a candidate discount; the
 * candidate with the highest PKR discount wins (priority breaks ties). A
 * single concession is applied per challan — no accidental stacking.
 */

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const discountValue = (rule, amount) => {
  const v = Number(rule?.value) || 0;
  if (rule?.discountType === "fixed") return Math.min(v, amount);
  return (amount * v) / 100;
};

/**
 * Returns the sibling rank (1 = first child) of a student within their family
 * for the tenant. 0 when the student has no linked parent.
 */
const siblingRankOf = async (student) => {
  if (!student?.parentId) return 0;
  const siblings = await User.find({
    schoolId: student.schoolId,
    parentId: student.parentId,
    role: "student",
    deletedAt: null,
  }).sort({ createdAt: 1 });
  return siblings.findIndex((s) => s._id.toString() === student._id.toString()) + 1;
};

/**
 * Staff-child detection: true when the linked parent account belongs to a
 * teacher (a staff member who is also a guardian in the system).
 */
const isStaffChildOf = async (student) => {
  if (!student?.parentId) return false;
  const parent = await User.findById(student.parentId);
  return parent?.role === "teacher";
};

/**
 * Computes the concession for a fee amount.
 *
 * @param {object} opts
 * @param {object} opts.student       User (student) document
 * @param {number} opts.amount        Original fee amount before concession
 * @param {string} opts.schoolId      Tenant scope
 * @param {string} opts.campusId      Campus scope
 * @param {Date}   [opts.date]        Billing/effective date for rule windows
 * @returns {Promise<{originalAmount:number, discountAmount:number, discountReason:string, discountRuleCode:string}>}
 */
const computeConcession = async ({ student, amount, schoolId, campusId, date }) => {
  const originalAmount = Number(amount) || 0;
  const effectiveDate = date || new Date();
  if (!student || originalAmount <= 0) {
    return { originalAmount, discountAmount: 0, discountReason: "", discountRuleCode: "" };
  }

  // 1. Gather active rules from fee structures in scope.
  const structures = await FeeStructure.find({
    schoolId,
    campusId,
    isActive: true,
    discountRules: { $exists: true, $ne: [] },
  });
  const rules = [];
  structures.forEach((s) => {
    (s.discountRules || []).forEach((r) => {
      if (!r.isActive) return;
      if (r.startDate && effectiveDate < new Date(r.startDate)) return;
      if (r.endDate && effectiveDate > new Date(r.endDate)) return;
      rules.push({ ...(r.toObject ? r.toObject() : r), structureId: s._id });
    });
  });

  const siblingRank = await siblingRankOf(student);
  const isStaffChild = await isStaffChildOf(student);

  const candidates = [];

  for (const rule of rules) {
    let eligible = false;
    const code = String(rule.code || "").toUpperCase();

    if (code === "SIBLING_2" && siblingRank === 2) eligible = true;
    else if (code === "SIBLING_3" && siblingRank >= 3) eligible = true;
    else if (rule.appliesTo === "siblings" && siblingRank >= 2) eligible = true;
    else if (rule.appliesTo === "staffChildren" && isStaffChild) eligible = true;
    else if (rule.appliesTo === "all") eligible = true;
    // appliesTo "merit" / "custom" are handled via student-specific concessions.

    if (eligible) {
      const discount = discountValue(rule, originalAmount);
      if (discount > 0) {
        candidates.push({
          code: code || "GENERAL",
          label: rule.label || code || "Concession",
          priority: Number(rule.priority) || 0,
          discount,
        });
      }
    }
  }

  // 2. Administrator-assigned per-student concessions (scholarships).
  for (const c of student.concessions || []) {
    if (!c.isActive) continue;
    if (c.startDate && effectiveDate < new Date(c.startDate)) continue;
    if (c.endDate && effectiveDate > new Date(c.endDate)) continue;
    const discount = discountValue(c, originalAmount);
    if (discount > 0) {
      candidates.push({
        code: String(c.ruleCode || "CUSTOM").toUpperCase(),
        label: c.label || "Scholarship / Concession",
        priority: 999, // individually-assigned scholarships win over family rules
        discount,
      });
    }
  }

  if (candidates.length === 0) {
    return { originalAmount, discountAmount: 0, discountReason: "", discountRuleCode: "" };
  }

  // Best discount wins (max PKR, priority as tiebreaker).
  candidates.sort((a, b) => b.discount - a.discount || b.priority - a.priority);
  const best = candidates[0];

  return {
    originalAmount,
    discountAmount: round2(Math.min(best.discount, originalAmount)),
    discountReason: best.label,
    discountRuleCode: best.code,
  };
};

module.exports = { computeConcession, siblingRankOf, isStaffChildOf };
