const express = require("express");
const router = express.Router();
const feeController = require("../controllers/fee.controller");
const feeChallanController = require("../controllers/feeChallan.controller");
const { allowRoles } = require("../middlewares/role.middleware");
const { requirePermission, PERMISSIONS } = require("../middlewares/permission.middleware");
const validate = require("../middlewares/validate.middleware");
const { assignConcessionSchema } = require("../validators/commercial.validator");

// Fee Structures
router.get("/structure", feeController.getFeeStructures);
router.post("/structure", allowRoles("superadmin", "admin", "principal"), feeController.createFeeStructure);
router.put("/structure/:id", allowRoles("superadmin", "admin", "principal"), feeController.updateFeeStructure);
router.delete("/structure/:id", allowRoles("superadmin", "admin", "principal"), feeController.deleteFeeStructure);

// Fee Collections (Manual counter & receipt history)
router.get("/collection", feeController.getFeeCollections);
router.post("/collection", allowRoles("superadmin", "admin", "principal"), feeController.collectFee);

// Due Reports
router.get("/due-reports", allowRoles("superadmin", "admin", "principal"), feeController.getDueReports);
router.get("/my-status", feeController.getMyFeeStatus);
router.get("/child-status/:studentId", feeController.getChildFeeStatus);

// Analytics & Defaulters
router.get("/analytics", allowRoles("superadmin", "admin", "principal", "accountant"), feeChallanController.getFeeAnalytics);
router.get("/defaulters", allowRoles("superadmin", "admin", "principal", "accountant"), feeChallanController.getDefaulters);

// Monthly Fee Challan Engine (Pakistani 3-Part Bank Challan & In-App Payments)
router.post("/challans/generate-bulk", allowRoles("superadmin", "admin", "principal", "accountant"), feeChallanController.generateBulkChallans);
router.get("/challans", feeChallanController.getChallans);
router.get("/challans/:id", feeChallanController.getChallanById);
router.post("/challans/:id/pay", allowRoles("superadmin", "admin", "principal", "accountant"), feeChallanController.payChallan);
router.post("/challans/:id/pay-online", feeChallanController.submitOnlinePayment);
router.post("/challans/:id/approve-proof", allowRoles("superadmin", "admin", "principal", "accountant"), feeChallanController.approvePaymentProof);
router.post("/challans/:id/reject-proof", allowRoles("superadmin", "admin", "principal", "accountant"), feeChallanController.rejectPaymentProof);
router.get("/challans/:id/pdf", feeChallanController.downloadChallanPdf);

// WhatsApp Fee Reminders (Automated Messages with Due Amounts)
router.post("/challans/send-reminders", allowRoles("superadmin", "admin", "principal"), feeChallanController.sendFeeReminders);
router.post("/challans/:id/remind", allowRoles("superadmin", "admin", "principal"), feeChallanController.sendSingleFeeReminder);

// Module 3 — Fee Concession Engine (sibling / staff-child / scholarship)
router.post("/concessions/assign", allowRoles("superadmin", "admin", "principal"), requirePermission(PERMISSIONS.fees_manage_concessions), validate(assignConcessionSchema), feeController.assignStudentConcession);
router.get("/concessions/student/:studentId", allowRoles("superadmin", "admin", "principal", "student", "parent"), feeController.getStudentConcessions);

module.exports = router;
