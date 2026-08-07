const express = require("express");
const router = express.Router();
const sr = require("../controllers/schoolRequest.controller");
const { allowRoles } = require("../middlewares/role.middleware");
const validate = require("../middlewares/validate.middleware");
const {
  createSchoolRequestSchema,
  rejectSchoolRequestSchema,
} = require("../validators/schoolRequest.validator");

// Admin — submit + read own request.
router.post("/", allowRoles("admin"), validate(createSchoolRequestSchema), sr.createSchoolRequest);
router.get("/mine", allowRoles("admin"), sr.getMySchoolRequest);

// SuperAdmin — review + decide on requests.
router.get("/", allowRoles("superadmin"), sr.getSchoolRequests);
router.post("/:id/approve", allowRoles("superadmin"), sr.approveSchoolRequest);
router.post("/:id/reject", allowRoles("superadmin"), validate(rejectSchoolRequestSchema), sr.rejectSchoolRequest);

module.exports = router;
