const express = require("express");
const router = express.Router();
const feeController = require("../controllers/fee.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/structure", feeController.getFeeStructures);
router.post("/structure", allowRoles("superadmin", "admin", "principal"), feeController.createFeeStructure);
router.put("/structure/:id", allowRoles("superadmin", "admin", "principal"), feeController.updateFeeStructure);
router.delete("/structure/:id", allowRoles("superadmin", "admin", "principal"), feeController.deleteFeeStructure);

router.get("/collection", feeController.getFeeCollections);
router.post("/collection", allowRoles("superadmin", "admin", "principal"), feeController.collectFee);

router.get("/due-reports", allowRoles("superadmin", "admin", "principal"), feeController.getDueReports);
router.get("/my-status", feeController.getMyFeeStatus);
router.get("/child-status/:studentId", feeController.getChildFeeStatus);

module.exports = router;
