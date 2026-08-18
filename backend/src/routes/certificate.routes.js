const express = require("express");
const router = express.Router();
const certificate = require("../controllers/certificate.controller");
const { allowRoles } = require("../middlewares/role.middleware");
const { requirePermission, PERMISSIONS } = require("../middlewares/permission.middleware");
const validate = require("../middlewares/validate.middleware");
const { issueCertificateSchema } = require("../validators/commercial.validator");

const MANAGER = allowRoles("superadmin", "admin", "principal");

// Tenant-scoped certificate list.
router.get("/", MANAGER, certificate.getCertificates);

// Clearance check before SLC issuance.
router.get("/clearance/:studentId", MANAGER, requirePermission(PERMISSIONS.certificates_clearance), certificate.getClearance);

// Issue a certificate (clearance-gated; forceIssue is audit-logged).
router.post("/issue", MANAGER, requirePermission(PERMISSIONS.certificates_issue), validate(issueCertificateSchema), certificate.issueCertificate);

// Download the generated PDF (owner roles can view/download).
router.get("/:id/pdf", allowRoles("superadmin", "admin", "principal", "student", "parent"), certificate.getCertificatePdf);

module.exports = router;
