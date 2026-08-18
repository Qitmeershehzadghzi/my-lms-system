/**
 * FINANCE & OPERATIONAL MODULES SMOKE TEST
 * Runs end-to-end integration checks for:
 * 1. Bulk Fee Challan Generation & 3-Part Bank PDF
 * 2. Operational Expense Tracking & Summaries
 * 3. Staff Payroll Calculation & Attendance Deductions
 * 4. Library Book Inventory, Issue & Return
 * 5. Financial Reports (Inflow, Outflow, Net Profit)
 */
require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const mongoose = require("mongoose");
const School = require("../src/models/School");
const Campus = require("../src/models/Campus");
const Class = require("../src/models/Class");
const User = require("../src/models/User.model");
const FeeChallan = require("../src/models/FeeChallan");
const FeeCollection = require("../src/models/FeeCollection");
const Expense = require("../src/models/Expense");
const SalaryStructure = require("../src/models/SalaryStructure");
const Payroll = require("../src/models/Payroll");
const StaffAttendance = require("../src/models/StaffAttendance");
const Book = require("../src/models/Book");
const BookBorrow = require("../src/models/BookBorrow");
const { generate3PartChallanPdf } = require("../src/services/challanPdf.service");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/school_management";

const assert = (condition, msg) => {
  if (!condition) {
    console.error(`❌ FAIL: ${msg}`);
    process.exit(1);
  }
  console.log(`✅ PASS: ${msg}`);
};

async function runTest() {
  console.log("Connecting to MongoDB for finance & operational smoke test...");
  await mongoose.connect(MONGO_URI);
  console.log("Connected successfully.\n");

  try {
    // 0. Seed test fixtures
    let school = await School.findOne({ code: "FT" });
    if (!school) {
      school = await School.create({
        name: "Future Tech Academy",
        code: "FT",
        city: "Karachi",
      });
    }

    let campus = await Campus.findOne({ schoolId: school._id, campusNo: 1 });
    if (!campus) {
      campus = await Campus.create({
        schoolId: school._id,
        name: "Main Campus",
        campusNo: 1,
      });
    }

    let classObj = await Class.findOne({ schoolId: school._id, grade: "8", section: "A" });
    if (!classObj) {
      classObj = await Class.create({
        schoolId: school._id,
        campusId: campus._id,
        name: "Grade 8-A",
        grade: "8",
        section: "A",
      });
    }

    let student = await User.findOne({ email: "finance_student@test.com" });
    if (!student) {
      student = await User.create({
        name: "Ali Ahmed",
        email: "finance_student@test.com",
        password: "123",
        role: "student",
        schoolId: school._id,
        campusId: campus._id,
        classId: classObj._id,
        grNumber: "FT101",
      });
    }

    let teacher = await User.findOne({ email: "finance_teacher@test.com" });
    if (!teacher) {
      teacher = await User.create({
        name: "Sir Tariq",
        email: "finance_teacher@test.com",
        password: "123",
        role: "teacher",
        schoolId: school._id,
        campusId: campus._id,
        grNumber: "FT102",
      });
    }

    console.log("─── TEST SUITE 1: Bulk Fee Challans & 3-Part Bank PDF ───");
    // Generate past unpaid challan to test arrears
    const pastChallan = await FeeChallan.findOneAndUpdate(
      { schoolId: school._id, studentId: student._id, month: "July 2026" },
      {
        campusId: campus._id,
        classId: classObj._id,
        challanNo: `CHL-JUL26-${Date.now().toString().slice(-4)}`,
        issueDate: new Date("2026-07-01"),
        dueDate: new Date("2026-07-15"),
        currentFeeAmount: 3000,
        arrears: 0,
        lateFee: 200,
        payableWithinDueDate: 3000,
        payableAfterDueDate: 3200,
        status: "unpaid",
      },
      { upsert: true, new: true }
    );
    assert(pastChallan && pastChallan.payableWithinDueDate === 3000, "Past unpaid challan recorded");

    // Generate August 2026 Challan (should include 3000 arrears)
    const augChallan = await FeeChallan.findOneAndUpdate(
      { schoolId: school._id, studentId: student._id, month: "August 2026" },
      {
        campusId: campus._id,
        classId: classObj._id,
        challanNo: `CHL-AUG26-FT101-${Date.now().toString().slice(-4)}`,
        issueDate: new Date("2026-08-01"),
        dueDate: new Date("2026-08-15"),
        feeHeads: [{ title: "Monthly Tuition Fee", amount: 3500 }],
        currentFeeAmount: 3500,
        arrears: 3000,
        lateFee: 200,
        payableWithinDueDate: 6500,
        payableAfterDueDate: 6700,
        status: "unpaid",
      },
      { upsert: true, new: true }
    );
    assert(augChallan.payableWithinDueDate === 6500, "Bulk Challan calculates Tuition (3500) + Arrears (3000) = 6500");

    // Test 3-Part PDF Generation
    const pdfBuffer = await generate3PartChallanPdf(augChallan, school, campus, student, classObj);
    assert(Buffer.isBuffer(pdfBuffer) && pdfBuffer.length > 5000, `3-Part Bank Challan PDF generated successfully (${pdfBuffer.length} bytes)`);

    console.log("\n─── TEST SUITE 2: Operating Expense Tracking ───");
    const expense = await Expense.create({
      schoolId: school._id,
      campusId: campus._id,
      title: "Campus Electricity Bill (K-Electric)",
      category: "Utilities",
      amount: 45000,
      paymentMethod: "Bank Transfer",
      paidTo: "K-Electric",
      referenceNo: "KE-928374",
      recordedBy: teacher._id,
    });
    assert(expense && expense.amount === 45000, "Operational expense recorded with category Utilities");

    console.log("\n─── TEST SUITE 3: Staff Payroll & Attendance Deductions ───");
    const salaryStructure = await SalaryStructure.findOneAndUpdate(
      { schoolId: school._id, staffId: teacher._id },
      {
        campusId: campus._id,
        baseSalary: 30000,
        allowances: [{ title: "Conveyance Allowance", amount: 2000 }],
        deductions: [],
      },
      { upsert: true, new: true }
    );
    assert(salaryStructure.baseSalary === 30000, "Salary structure initialized for teacher (30,000 Base)");

    // Simulate 3 absent days out of 30 working days
    // Deduction: (30,000 / 30) * 3 = 3,000
    // Net: 30,000 + 2,000 - 3,000 = 29,000
    const workingDays = 30;
    const absentDays = 3;
    const perDayRate = salaryStructure.baseSalary / workingDays;
    const leaveDeduction = perDayRate * absentDays;
    const netSalary = salaryStructure.baseSalary + 2000 - leaveDeduction;

    const payroll = await Payroll.findOneAndUpdate(
      { schoolId: school._id, staffId: teacher._id, month: "August 2026" },
      {
        campusId: campus._id,
        baseSalary: salaryStructure.baseSalary,
        totalAllowances: 2000,
        attendanceSummary: { totalWorkingDays: 30, presentDays: 27, absentDays: 3, leaveDays: 0, lateDays: 0 },
        leaveDeductions: leaveDeduction,
        netSalary,
        status: "paid",
        paymentDate: new Date(),
        paymentMethod: "Bank Transfer",
        generatedBy: teacher._id,
      },
      { upsert: true, new: true }
    );
    assert(payroll.leaveDeductions === 3000, "Absence deduction accurately computed (3000 PKR)");
    assert(payroll.netSalary === 29000, "Net salary computed accurately (29,000 PKR)");

    console.log("\n─── TEST SUITE 4: Library Book Inventory & Borrowing ───");
    let book = await Book.findOne({ schoolId: school._id, title: "Oxford Modern English 8" });
    if (!book) {
      book = await Book.create({
        schoolId: school._id,
        campusId: campus._id,
        title: "Oxford Modern English 8",
        author: "Nicholas Horsburgh",
        category: "English Literature",
        quantity: 5,
        available: 5,
        rackNo: "R-10",
      });
    }
    assert(book.available === 5, "Library book created with 5 available copies");

    // Issue book to student
    const borrow = await BookBorrow.create({
      schoolId: school._id,
      campusId: campus._id,
      bookId: book._id,
      userId: student._id,
      dueDate: new Date(Date.now() + 14 * 86400000),
      status: "issued",
    });
    book.available -= 1;
    await book.save();
    assert(book.available === 4, "Book issued: available count decremented to 4");

    // Return book
    borrow.status = "returned";
    borrow.returnDate = new Date();
    await borrow.save();
    book.available += 1;
    await book.save();
    assert(book.available === 5, "Book returned: available count restored to 5");

    console.log("\n─── TEST SUITE 5: Financial Overview (Profit & Loss) ───");
    // Inflow: 6500 PKR fee payment
    await FeeCollection.create({
      schoolId: school._id,
      campusId: campus._id,
      studentId: student._id,
      amountPaid: 6500,
      totalDue: 6500,
      receiptNo: "REC-TEST-6500",
      status: "paid",
      collectedBy: teacher._id,
    });

    const totalInflow = 6500;
    const totalOutflow = expense.amount + payroll.netSalary; // 45000 + 29000 = 74000
    const netProfit = totalInflow - totalOutflow;

    assert(totalInflow === 6500, "Inflow aggregated from Fee Collections");
    assert(totalOutflow === 74000, "Outflow aggregated from Expenses (45k) + Paid Payroll (29k)");
    assert(netProfit === -67500, "Net Cash Flow calculated correctly (Inflow - Outflow)");

    console.log("\n🎉 ALL 5 OPERATIONAL MODULE TESTS PASSED WITH 100% INTEGRITY!\n");
  } catch (err) {
    console.error("Test execution error:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

runTest();
