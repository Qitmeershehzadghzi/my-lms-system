const express = require("express");
const router = express.Router();
const biometric = require("../controllers/biometric.controller");
const { allowRoles } = require("../middlewares/role.middleware");
const { requirePermission, PERMISSIONS } = require("../middlewares/permission.middleware");
const validate = require("../middlewares/validate.middleware");
const { biometricDeviceSchema, processAbsencesSchema } = require("../validators/commercial.validator");

const MANAGER = allowRoles("superadmin", "admin", "principal");
const CAN_MANAGE = requirePermission(PERMISSIONS.biometric_manage);
const CAN_ATTENDANCE = requirePermission(PERMISSIONS.attendance_manage);

// Device configuration CRUD.
router.get("/devices", MANAGER, CAN_MANAGE, biometric.listDevices);
router.post("/devices", MANAGER, CAN_MANAGE, validate(biometricDeviceSchema), biometric.createDevice);
router.put("/devices/:id", MANAGER, CAN_MANAGE, validate(biometricDeviceSchema), biometric.updateDevice);
router.delete("/devices/:id", MANAGER, CAN_MANAGE, biometric.deleteDevice);

// Administrative absence pass (marks no-punch students absent + WhatsApp alert).
router.post("/process-absences", MANAGER, CAN_ATTENDANCE, validate(processAbsencesSchema), biometric.processAbsences);

module.exports = router;
