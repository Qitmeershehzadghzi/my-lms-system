/**
 * Test script to verify Google Form Live Webhook Admission
 */
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/config/db");
const School = require("../src/models/School");
const Campus = require("../src/models/Campus");
const User = require("../src/models/User.model");
const webhookController = require("../src/controllers/webhook.controller");

async function testWebhook() {
  await connectDB();
  console.log("Connected to DB. Testing Webhook Admission...");

  let school = await School.findOne({ code: "TS" });
  if (!school) {
    school = await School.create({ name: "Test School", code: "TS" });
  }

  let campus = await Campus.findOne({ schoolId: school._id });
  if (!campus) {
    campus = await Campus.create({ schoolId: school._id, name: "Campus 1", campusNo: 1 });
  }

  // Simulated Google Apps Script payload with Question Headers
  const mockGoogleFormReq = {
    params: { campusId: campus._id.toString() },
    body: {
      namedValues: {
        "Full Name": ["Hassan Raza Webhook"],
        "Class": ["Class 10"],
        "Section": ["B"],
        "Father Name": ["Raza Webhook"],
        "Parent Phone": ["03009988776"],
        "Parent Email": ["parent.webhook@test.local"],
        "Student Phone": ["03129988776"],
      },
    },
  };

  let capturedRes = null;
  const mockRes = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      capturedRes = data;
      return this;
    },
  };

  await webhookController.googleFormAdmission(mockGoogleFormReq, mockRes);

  console.log("Webhook Response:", capturedRes);

  const student = await User.findOne({ name: "Hassan Raza Webhook" });
  if (student && student.grNumber) {
    console.log(`✅ Webhook student created! Name: ${student.name}, GR: ${student.grNumber}, ParentId: ${student.parentId}`);
  } else {
    console.error("❌ Failed to verify webhook created student");
  }

  process.exit(0);
}

testWebhook().catch((err) => {
  console.error("Webhook test failed:", err);
  process.exit(1);
});
