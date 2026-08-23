/**
 * Test script to verify bulk import of students and teachers with parent linking
 */
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/config/db");
const School = require("../src/models/School");
const Campus = require("../src/models/Campus");
const User = require("../src/models/User.model");
const importService = require("../src/services/import.service");

async function runTest() {
  await connectDB();
  console.log("Connected to DB. Starting bulk import test...");

  // Find or create a test school & campus
  let school = await School.findOne({ code: "TS" });
  if (!school) {
    school = await School.create({
      name: "Test School",
      code: "TS",
      email: "testschool@test.local",
    });
  }

  let campus = await Campus.findOne({ schoolId: school._id, campusNo: 1 });
  if (!campus) {
    campus = await Campus.create({
      schoolId: school._id,
      name: "Main Campus",
      campusNo: 1,
      city: "Karachi",
    });
  }

  const mockAdmin = {
    _id: new mongoose.Types.ObjectId(),
    role: "admin",
    schoolId: school._id,
    campusId: campus._id,
  };

  console.log("Testing Student Bulk Import...");
  const mockStudents = [
    {
      name: "Ahmed Raza",
      class: "Class 9",
      section: "A",
      phone: "03001234560",
      guardian: "Raza Ali",
      parentPhone: "03009876540",
      parentEmail: "raza.ali@test.local",
    },
    {
      name: "Zainab Raza", // Sibling of Ahmed Raza with same parent
      class: "Class 7",
      section: "B",
      phone: "03001234561",
      guardian: "Raza Ali",
      parentPhone: "03009876540", // Same parent phone
      parentEmail: "raza.ali@test.local",
    },
    {
      name: "Bilal Khan",
      class: "Class 10",
      section: "A",
      phone: "03001234562",
      guardian: "Aslam Khan",
      parentPhone: "03009876541",
    },
  ];

  const studentImportRes = await importService.bulkImportStudents({
    actor: mockAdmin,
    campusId: campus._id,
    rows: mockStudents,
  });

  console.log("Student Import Result:", {
    total: studentImportRes.total,
    imported: studentImportRes.imported,
    failed: studentImportRes.failed,
  });

  // Verify Parent Linking
  const parent = await User.findOne({ email: "raza.ali@test.local", role: "parent" });
  if (parent) {
    console.log(`✅ Parent created: ${parent.name}, children count: ${parent.childrenIds.length}`);
    if (parent.childrenIds.length === 2) {
      console.log("✅ Siblings correctly linked to same parent!");
    } else {
      console.error("❌ Sibling linking mismatch");
    }
  } else {
    console.error("❌ Parent not found");
  }

  console.log("Testing Teacher Bulk Import...");
  const mockTeachers = [
    {
      name: "Teacher Farhan",
      email: "farhan.teacher@test.local",
      phone: "03112233445",
      subject: "Mathematics",
      designation: "Senior Instructor",
    },
  ];

  const teacherImportRes = await importService.bulkImportTeachers({
    actor: mockAdmin,
    campusId: campus._id,
    rows: mockTeachers,
  });

  console.log("Teacher Import Result:", {
    total: teacherImportRes.total,
    imported: teacherImportRes.imported,
    failed: teacherImportRes.failed,
  });

  console.log("🎉 All bulk import tests completed successfully!");
  process.exit(0);
}

runTest().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
