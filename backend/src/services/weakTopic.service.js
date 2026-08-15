const env = require("../config/env");
const logger = require("../utils/logger");
const ApiError = require("../utils/apiError");
const ExamResult = require("../models/ExamResult");
const User = require("../models/User.model");
const Class = require("../models/Class");
const WeakTopicReport = require("../models/WeakTopicReport");
const { sendNotification } = require("./notification.service");
const whatsapp = require("./whatsapp.service");

/**
 * WEAK-TOPIC SERVICE — the "AI Weak-Topic Report" feature.
 *
 * 1. Aggregates a student's ExamResult marks into per-subject percentages
 *    (weighted by max marks) and compares them against the class average.
 * 2. Asks the configured AI model (same OpenAI-compatible infra as the
 *    school-code generator) for a short parent-friendly summary in English
 *    and simple Urdu, plus concrete revision tips.
 * 3. Falls back to deterministic templates when AI is not configured or the
 *    model call fails — the feature never breaks.
 * 4. Notifies the parent by email now, and WhatsApp as soon as
 *    WHATSAPP_PHONE_ID/WHATSAPP_TOKEN are configured.
 */

const round1 = (n) => Math.round(n * 10) / 10;

const levelOf = (pct) => {
  if (pct >= 80) return "strong";
  if (pct >= 60) return "good";
  if (pct >= 40) return "weak";
  return "critical";
};

/**
 * Groups ExamResult docs by subject into weighted percentages.
 * Weighted by max marks so a 10-mark quiz and a 100-mark exam are combined fairly.
 */
const groupBySubject = (results) => {
  const map = {};
  for (const r of results) {
    const subject = String(r.subject || "General").trim() || "General";
    const max = Number(r.maxMarks) || 0;
    const got = Math.max(0, Number(r.marksObtained) || 0);
    const clamped = max > 0 ? Math.min(got, max) : got;
    if (!map[subject]) map[subject] = { subject, obtained: 0, max: 0 };
    map[subject].obtained += clamped;
    map[subject].max += max;
  }
  return Object.values(map).map((s) => ({
    subject: s.subject,
    percentage: s.max > 0 ? round1((s.obtained / s.max) * 100) : 0,
    obtained: s.obtained,
    max: s.max,
  }));
};

/**
 * Analyzes one student's results. Returns structured stats or null when the
 * student has no exam results yet.
 */
const analyzeStudent = async (student, examIds = []) => {
  const ownFilter = { schoolId: student.schoolId, studentId: student._id };
  if (examIds.length) ownFilter.examId = { $in: examIds };

  const own = await ExamResult.find(ownFilter);
  if (!own.length) return null;

  const subjectStats = groupBySubject(own);

  // Class averages for the same exams/subjects (only when the student has a class).
  let classAverages = {};
  if (student.classId) {
    const classFilter = { schoolId: student.schoolId, classId: student.classId };
    if (examIds.length) classFilter.examId = { $in: examIds };
    const classResults = await ExamResult.find(classFilter);
    classAverages = groupBySubject(classResults).reduce((acc, s) => {
      acc[s.subject] = s.percentage;
      return acc;
    }, {});
  }

  const subjects = subjectStats.map((s) => {
    const classAvg = classAverages[s.subject] ?? null;
    return {
      subject: s.subject,
      percentage: s.percentage,
      level: levelOf(s.percentage),
      classAverage: classAvg === null ? null : round1(classAvg),
      gap: classAvg === null ? null : round1(s.percentage - classAvg),
    };
  });

  const totalMax = subjectStats.reduce((a, s) => a + s.max, 0);
  const totalObtained = subjectStats.reduce((a, s) => a + s.obtained, 0);
  const overallPct = totalMax > 0 ? round1((totalObtained / totalMax) * 100) : 0;

  return {
    studentId: student._id,
    examIds: examIds.length ? examIds : undefined,
    overall: { percentage: overallPct, level: levelOf(overallPct) },
    subjects,
  };
};

// ── AI summary (OpenAI-compatible, same pattern as ai.service.js) ───────────

const aiPromptFor = (stats) => [
  "You write short parent-friendly learning reports for a Pakistani school.",
  'Reply with STRICT JSON only: {"summary":{"en":"1-2 short English sentences","ur":"same meaning in simple Urdu script"},"recommendations":["3-4 short practical revision tips"]}',
  "Mention the weakest subjects by name. Keep the Urdu simple, respectful and encouraging.",
  `Student overall: ${stats.overall.percentage}% (${stats.overall.level}).`,
  `Subjects:\n${stats.subjects
    .map((s) => `${s.subject}: ${s.percentage}% (class average ${s.classAverage ?? "n/a"}%)`)
    .join("\n")}`,
].join("\n");

const askAiForSummary = async (stats) => {
  if (!env.aiApiKey) return null;

  // Some providers (Google Gemini) expose the OpenAI-compatible endpoint at
  // {base}/openai/chat/completions instead of {base}/chat/completions — try
  // both so any OpenAI-compatible AI_BASE_URL works out of the box.
  const endpoints = [
    `${env.aiBaseUrl}/chat/completions`,
    `${env.aiBaseUrl}/openai/chat/completions`,
  ];

  for (let attempt = 0; attempt < endpoints.length; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    let res;
    try {
      res = await fetch(endpoints[attempt], {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.aiApiKey}`,
        },
        body: JSON.stringify({
          model: env.aiModel,
          messages: [{ role: "user", content: aiPromptFor(stats) }],
          temperature: 0.3,
          max_tokens: 600,
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (!res.ok) {
      logger.warn(`[AI] weak-topic summary endpoint ${attempt + 1} failed: ${res.status} ${res.statusText}`);
      continue;
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content || "";
    const cleaned = String(text).replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    try {
      const parsed = JSON.parse(cleaned);
      if (parsed?.summary?.en && parsed?.summary?.ur) {
        return {
          summary: { en: String(parsed.summary.en), ur: String(parsed.summary.ur) },
          recommendations: Array.isArray(parsed.recommendations)
            ? parsed.recommendations.slice(0, 5).map((r) => String(r))
            : [],
        };
      }
    } catch (parseErr) {
      logger.warn(`[AI] weak-topic summary JSON parse failed: ${parseErr.message}`);
    }
  }

  logger.warn("[AI] weak-topic summary unavailable — using deterministic fallback");
  return null;
};

// ── Deterministic fallback (no AI / AI failure) ─────────────────────────────

const fallbackSummary = (stats, studentName) => {
  const weak = stats.subjects
    .filter((s) => s.level === "weak" || s.level === "critical")
    .sort((a, b) => a.percentage - b.percentage);
  const strong = stats.subjects.filter((s) => s.level === "strong");

  const weakNames = weak.map((s) => s.subject);
  const name = studentName || "The student";

  let en;
  if (!weak.length) {
    en = `${name}'s overall score is ${stats.overall.percentage}%. No weak areas detected — keep up the good work and maintain the current revision routine.`;
  } else {
    en = `${name}'s overall score is ${stats.overall.percentage}%. Weak areas: ${weakNames.join(", ")}. ${
      strong.length ? `Strong areas: ${strong.map((s) => s.subject).join(", ")}. ` : ""
    }Focus on ${weakNames[0]} before the next exam.`;
  }

  const urduWeak = {
    Mathematics: "ریاضی",
    Math: "ریاضی",
    Science: "سائنس",
    Physics: "فزکس",
    Chemistry: "کیمسٹری",
    Biology: "بیالوجی",
    English: "انگریزی",
    Urdu: "اردو",
    Islamiat: "اسلامیات",
    "Islamic Studies": "اسلامیات",
    Arabic: "عربی",
    Nazra: "ناظرہ",
    Hifz: "حفظ",
    Computer: "کمپیوٹر",
  };
  const toUrdu = (s) => urduWeak[s] || s;

  let ur;
  if (!weak.length) {
    ur = `${name} کا مجموعی اسکور ${stats.overall.percentage} فیصد ہے۔ کوئی کمزوری نہیں ملی — اسی طرح محنت جاری رکھیں۔`;
  } else {
    ur = `${name} کا مجموعی اسکور ${stats.overall.percentage} فیصد ہے۔ کمزور مضامین: ${weak
      .map((s) => `${toUrdu(s.subject)} (${s.percentage}%)`)
      .join("، ")}۔ اگلے امتحان سے پہلے ${toUrdu(weak[0].subject)} پر خصوصی توجہ دیں۔`;
  }

  return { en, ur };
};

const fallbackRecommendations = (stats) => {
  const weak = stats.subjects
    .filter((s) => s.level === "weak" || s.level === "critical")
    .sort((a, b) => a.percentage - b.percentage);

  if (!weak.length) {
    return ["Keep up the good work — maintain the current revision routine."];
  }
  const recs = weak.map((s) => `Revise ${s.subject} daily for 30 minutes.`);
  recs.push(`Practice past papers for ${weak[0].subject} before the next exam.`);
  recs.push(`Ask the teacher for extra worksheets on ${weak[0].subject}.`);
  return recs.slice(0, 4);
};

// ── Report generation + persistence ─────────────────────────────────────────

/**
 * Generates (and persists) a WeakTopicReport for one student.
 * @returns {Promise<{report: object, student: object}>}
 */
const generateReport = async ({ studentId, examIds = [], generatedBy, schoolId, campusId }) => {
  const student = await User.findById(studentId);
  if (!student || student.role !== "student") {
    throw new ApiError(404, "Student not found");
  }

  const stats = await analyzeStudent(student, examIds);
  if (!stats) {
    throw new ApiError(404, "No exam results found for this student yet");
  }

  const ai = await askAiForSummary(stats);

  const report = await WeakTopicReport.create({
    schoolId: schoolId || student.schoolId,
    campusId: campusId || student.campusId || null,
    studentId: student._id,
    examIds: stats.examIds || [],
    overall: stats.overall,
    subjects: stats.subjects,
    summary: ai ? ai.summary : fallbackSummary(stats, student.name),
    recommendations: ai ? ai.recommendations : fallbackRecommendations(stats),
    generatedBy,
    notifiedVia: [],
  });

  return { report, student };
};

// ── Parent notification ─────────────────────────────────────────────────────

const findParent = async (student) => {
  if (student.parentId) {
    const parent = await User.findById(student.parentId);
    if (parent) return parent;
  }
  return User.findOne({ schoolId: student.schoolId, role: "parent", childrenIds: student._id });
};

/** Builds a WhatsApp/email-friendly message (Urdu first, mirroring how
 *  Pakistani parents actually read notifications). */
const buildMessage = (report, studentName) => {
  const ordered = [...report.subjects].sort((a, b) => a.percentage - b.percentage);
  const weak = ordered.filter((s) => s.level === "weak" || s.level === "critical");
  const lines = [
    `Assalam-o-Alaikum! ${studentName} ki taaleemi report:`,
    ...ordered.map((s) => `${s.subject}: ${s.percentage}% ${s.level === "weak" || s.level === "critical" ? "⚠️" : "✅"}`),
    "",
    report.summary.ur || report.summary.en,
  ];
  if (weak.length) {
    lines.push(`Sab se zyada tawajjo: ${weak[0].subject} par dein.`);
  }
  return lines.join("\n");
};

/**
 * Notifies the parent of a report — email always, WhatsApp when configured.
 * Records the outcome on the report for the audit trail.
 * @returns {Promise<Array<{channel, to, status, sentAt?}>>}
 */
const notifyParent = async (report, student) => {
  const parent = await findParent(student);
  const notifications = [];

  if (parent?.email) {
    try {
      const text = `${buildMessage(report, student.name)}\n\nFull report: log in to the parent portal.`;
      await sendNotification(parent.email, `Weak Topic Report — ${student.name}`, text);
      notifications.push({ channel: "email", to: parent.email, status: "sent", sentAt: new Date() });
    } catch (err) {
      logger.error("Weak-topic email failed", err);
      notifications.push({ channel: "email", to: parent.email, status: "failed" });
    }
  } else {
    notifications.push({ channel: "email", to: "", status: "skipped" });
  }

  if (parent?.phone) {
    const result = await whatsapp.sendText(parent.phone, buildMessage(report, student.name));
    notifications.push({
      channel: "whatsapp",
      to: parent.phone,
      status: result.sent ? "sent" : result.reason,
      sentAt: result.sent ? new Date() : undefined,
    });
  } else {
    notifications.push({ channel: "whatsapp", to: "", status: "skipped" });
  }

  report.notifiedVia = notifications;
  await report.save();
  return notifications;
};

// ── Class-level overview (teacher view) ─────────────────────────────────────

/**
 * Aggregates weakness across an entire class: per-student overall percentage
 * and weak subjects, plus per-subject class averages and weak counts.
 */
const analyzeClass = async (classId, tenantFilter) => {
  const classDoc = await Class.findOne({ _id: classId, ...tenantFilter });
  if (!classDoc) return null;

  const [students, results] = await Promise.all([
    User.find({ classId, role: "student", ...tenantFilter }).select("name grNumber isActive"),
    ExamResult.find({ classId, ...tenantFilter }),
  ]);

  const byStudent = {};
  for (const r of results) {
    const sId = String(r.studentId?._id || r.studentId);
    if (!byStudent[sId]) byStudent[sId] = [];
    byStudent[sId].push(r);
  }

  const studentRows = students
    .map((st) => {
      const subj = groupBySubject(byStudent[String(st._id)] || []);
      const totalMax = subj.reduce((a, s) => a + s.max, 0);
      const totalGot = subj.reduce((a, s) => a + s.obtained, 0);
      const overall = totalMax > 0 ? round1((totalGot / totalMax) * 100) : null;
      const weak = subj
        .filter((s) => levelOf(s.percentage) === "weak" || levelOf(s.percentage) === "critical")
        .sort((a, b) => a.percentage - b.percentage);
      return {
        id: String(st._id),
        name: st.name,
        grNumber: st.grNumber || "",
        overallPercentage: overall,
        overallLevel: overall === null ? null : levelOf(overall),
        weakSubjects: weak.map((s) => ({ subject: s.subject, percentage: s.percentage })),
      };
    })
    .sort((a, b) => (a.overallPercentage ?? 0) - (b.overallPercentage ?? 0));

  const classSubjects = groupBySubject(results)
    .map((s) => ({
      subject: s.subject,
      average: s.percentage,
      weakCount: studentRows.filter((row) => row.weakSubjects.some((w) => w.subject === s.subject)).length,
    }))
    .sort((a, b) => a.average - b.average);

  return { class: classDoc, students: studentRows, subjects: classSubjects };
};

module.exports = {
  analyzeStudent,
  generateReport,
  notifyParent,
  analyzeClass,
  groupBySubject,
  levelOf,
};
