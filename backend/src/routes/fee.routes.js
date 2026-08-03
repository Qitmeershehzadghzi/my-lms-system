const express = require("express");
const router = express.Router();
const {
  forStudent,
  payFee,
  getStructure,
  updateStructure,
  createStructure,
  getRecords,
  getDueList,
  recordPayment,
  getCollectionTrend,
} = require("../controllers/fee.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

// frontend contract
router.get("/for-student/:studentId", protect, forStudent);
router.post("/:feeId/pay", protect, restrictTo("parent", "admin", "principal"), payFee);

// admin-panel contract
router.get("/structure", protect, restrictTo("admin", "principal", "superadmin"), getStructure);
router.post("/structure", protect, restrictTo("admin", "principal", "superadmin"), createStructure);
router.put("/structure/:id", protect, restrictTo("admin", "principal", "superadmin"), updateStructure);
router.get("/records", protect, restrictTo("admin", "principal", "superadmin"), getRecords);
router.get("/due", protect, restrictTo("admin", "principal", "superadmin"), getDueList);
router.post("/:recordId/record-payment", protect, restrictTo("admin", "principal", "superadmin"), recordPayment);
router.get("/collection-trend", protect, restrictTo("admin", "principal", "superadmin"), getCollectionTrend);

module.exports = router;
