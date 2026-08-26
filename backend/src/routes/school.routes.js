const express = require("express");
const router = express.Router();
const school = require("../controllers/school.controller");
const principal = require("../controllers/principal.controller");
const { allowRoles } = require("../middlewares/role.middleware");
const validate = require("../middlewares/validate.middleware");
const {
  createSchoolSchema,
  updateSchoolSchema,
  createCampusSchema,
  updateCampusSchema,
  createPrincipalSchema,
} = require("../validators/school.validator");

// Schools
// NOTE: only SUPERADMIN creates a school directly (approved immediately).
// Admins submit a school-creation REQUEST (POST /api/school-requests) which
// the superadmin approves — the school is then created automatically.
router.post("/", allowRoles("superadmin"), validate(createSchoolSchema), school.createSchool);
router.get("/", allowRoles("admin", "superadmin"), school.getSchools);
// Bank & Payment Settlement Settings (Configured by School Admin)
router.get("/bank-details", allowRoles("admin", "principal", "superadmin", "parent", "student"), school.getBankDetails);
router.put("/bank-details", allowRoles("admin", "principal", "superadmin"), school.updateBankDetails);

// Must be registered BEFORE /:schoolId (suggest-code would otherwise be parsed as an ObjectId param).
router.get("/suggest-code", allowRoles("admin", "superadmin"), school.suggestCode);

router.get("/:schoolId", allowRoles("admin", "superadmin"), school.getSchoolById);
router.put("/:schoolId", allowRoles("admin", "superadmin"), validate(updateSchoolSchema), school.updateSchool);

// Campuses
router.post("/:schoolId/campuses", allowRoles("admin", "superadmin"), validate(createCampusSchema), school.createCampus);
router.get("/:schoolId/campuses", allowRoles("admin", "principal", "superadmin"), school.getCampuses);
router.put("/:schoolId/campuses/:campusId", allowRoles("admin", "superadmin"), validate(updateCampusSchema), school.updateCampus);

// Principals (full module lives at /api/principals; school-scoped alias kept)
router.post("/:schoolId/principals", allowRoles("admin", "superadmin"), validate(createPrincipalSchema), principal.createPrincipal);

module.exports = router;
