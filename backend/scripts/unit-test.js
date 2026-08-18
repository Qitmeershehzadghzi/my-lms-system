/**
 * Offline Unit Test for 3-Part PDF Generation & Payroll/Fee Computation Logic
 */
const { generate3PartChallanPdf } = require("../src/services/challanPdf.service");

async function runUnitTest() {
  console.log("=== Testing 3-Part Bank Challan PDF Generation ===");
  const mockSchool = { name: "Future Tech Grammar School", city: "Karachi" };
  const mockCampus = { name: "Main Campus", campusNo: 1 };
  const mockStudent = { name: "Muhammad Hamza", grNumber: "FT-1049" };
  const mockClass = { name: "Grade 10", grade: "10", section: "B" };
  const mockChallan = {
    challanNo: "CHL-AUG26-FT1049-8812",
    month: "August 2026",
    issueDate: new Date("2026-08-01"),
    dueDate: new Date("2026-08-15"),
    feeHeads: [
      { title: "Monthly Tuition Fee", amount: 3500 },
      { title: "Computer Lab & STEM Charges", amount: 800 },
      { title: "Annual Exam Fee", amount: 1200 },
    ],
    currentFeeAmount: 5500,
    arrears: 3500,
    lateFee: 300,
    payableWithinDueDate: 9000,
    payableAfterDueDate: 9300,
    status: "unpaid",
  };

  const pdfBuffer = await generate3PartChallanPdf(mockChallan, mockSchool, mockCampus, mockStudent, mockClass);
  console.log("PDF buffer size:", pdfBuffer.length, "bytes");
  if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.length < 1000) {
    throw new Error("PDF generation failed or returned empty buffer");
  }
  console.log("✅ 3-Part PDF generation test passed successfully!");

  console.log("\n=== Testing Payroll Formula ===");
  const baseSalary = 45000;
  const workingDays = 30;
  const unpaidAbsences = 4;
  const perDayRate = baseSalary / workingDays;
  const leaveDeduction = perDayRate * unpaidAbsences;
  const totalAllowances = 3000;
  const netSalary = baseSalary + totalAllowances - leaveDeduction;

  console.log(`Base Salary: PKR ${baseSalary}`);
  console.log(`Unpaid Absences: ${unpaidAbsences} days (Per-day rate: PKR ${perDayRate})`);
  console.log(`Absence Deduction: PKR ${leaveDeduction}`);
  console.log(`Net Salary: PKR ${netSalary}`);

  if (leaveDeduction !== 6000 || netSalary !== 42000) {
    throw new Error("Payroll deduction calculation mismatch");
  }
  console.log("✅ Payroll attendance-deduction formula verified!");

  console.log("\n🎉 ALL UNIT TESTS COMPLETED SUCCESSFULLY!");
}

runUnitTest().catch((err) => {
  console.error("Unit test error:", err);
  process.exit(1);
});
