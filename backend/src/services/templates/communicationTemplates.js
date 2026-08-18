/**
 * COMMUNICATION TEMPLATES & PAKISTANI CURRICULUM LOCALIZATION DICTIONARIES
 * Standardized bilingual (Urdu + Roman Urdu + English) templates for WhatsApp
 * notifications, parent alerts, and academic report cards.
 */

/**
 * Standard Pakistani Curriculum Bilingual Subject Translations
 */
const URDU_SUBJECTS_MAP = {
  mathematics: { en: "Mathematics", ur: "ریاضی", combined: "Mathematics / ریاضی" },
  maths: { en: "Mathematics", ur: "ریاضی", combined: "Mathematics / ریاضی" },
  math: { en: "Mathematics", ur: "ریاضی", combined: "Mathematics / ریاضی" },
  english: { en: "English Language & Lit.", ur: "انگریزی", combined: "English / انگریزی" },
  urdu: { en: "Urdu Language & Lit.", ur: "اردو", combined: "Urdu / اردو" },
  islamiyat: { en: "Islamiyat / Islamic Studies", ur: "اسلامیات", combined: "Islamiyat / اسلامیات" },
  islamiat: { en: "Islamiyat / Islamic Studies", ur: "اسلامیات", combined: "Islamiyat / اسلامیات" },
  "islamic studies": { en: "Islamic Studies", ur: "اسلامیات", combined: "Islamiyat / اسلامیات" },
  "pakistan studies": { en: "Pakistan Studies", ur: "مطالعہ پاکستان", combined: "Pak Studies / مطالعہ پاکستان" },
  "pak studies": { en: "Pakistan Studies", ur: "مطالعہ پاکستان", combined: "Pak Studies / مطالعہ پاکستان" },
  pakstudies: { en: "Pakistan Studies", ur: "مطالعہ پاکستان", combined: "Pak Studies / مطالعہ پاکستان" },
  science: { en: "General Science", ur: "جنرل سائنس", combined: "Science / سائنس" },
  "general science": { en: "General Science", ur: "جنرل سائنس", combined: "Gen Science / جنرل سائنس" },
  physics: { en: "Physics", ur: "طبیعیات (فزکس)", combined: "Physics / طبیعیات" },
  chemistry: { en: "Chemistry", ur: "کیمیا (کیمسٹری)", combined: "Chemistry / کیمیا" },
  biology: { en: "Biology", ur: "حیاتیات (بائیولوجی)", combined: "Biology / حیاتیات" },
  "computer science": { en: "Computer Science", ur: "کمپیوٹر سائنس", combined: "Computer Science / کمپیوٹر" },
  computer: { en: "Computer Science", ur: "کمپیوٹر سائنس", combined: "Computer Science / کمپیوٹر" },
  history: { en: "History & Civics", ur: "تاریخ و شہریت", combined: "History / تاریخ" },
  geography: { en: "Geography", ur: "جغرافیہ", combined: "Geography / جغرافیہ" },
  "social studies": { en: "Social Studies", ur: "معاشرتی علوم", combined: "Social Studies / معاشرتی علوم" },
  sindhi: { en: "Sindhi Language", ur: "سندھی", combined: "Sindhi / سندھی" },
  arabic: { en: "Arabic Language", ur: "عربی", combined: "Arabic / عربی" },
  quran: { en: "Nazra & Tarjuma Quran", ur: "ناظرہ و ترجمۃ القرآن", combined: "Quran / قرآن مجید" },
  "general knowledge": { en: "General Knowledge", ur: "معلومات عامہ", combined: "GK / معلومات عامہ" },
  arts: { en: "Arts & Drawing", ur: "ڈرائنگ / آرٹس", combined: "Arts / آرٹس" },
};

/**
 * Resolves bilingual subject labels from any input string.
 */
const getBilingualSubject = (rawSubject = "") => {
  const clean = String(rawSubject || "").trim().toLowerCase();
  if (URDU_SUBJECTS_MAP[clean]) {
    return URDU_SUBJECTS_MAP[clean];
  }
  // Try partial match
  for (const [key, val] of Object.entries(URDU_SUBJECTS_MAP)) {
    if (clean.includes(key) || key.includes(clean)) {
      return val;
    }
  }
  return { en: rawSubject, ur: rawSubject, combined: rawSubject };
};

/**
 * Grade-wise Teacher Remarks in Urdu and English
 */
const GRADE_EVALUATIONS = {
  "A+": {
    grade: "A+",
    range: "90% - 100%",
    en: "Outstanding performance! Exemplary dedication and academic excellence.",
    ur: "شاندار اور مثالی کارکردگی! ماشاءاللہ اسی محنت اور لگن کو برقرار رکھیں۔",
  },
  A: {
    grade: "A",
    range: "80% - 89%",
    en: "Excellent performance. Has great potential to achieve the top rank.",
    ur: "بہت عمدہ کارکردگی۔ طالب علم میں پہلی پوزیشن حاصل کرنے کی بھرپور صلاحیت موجود ہے۔",
  },
  B: {
    grade: "B",
    range: "70% - 79%",
    en: "Good effort. Regular revision in specific weak subjects is advised.",
    ur: "اچھی کارکردگی۔ مخصوص مضامین پر روزانہ اضافی توجہ اور دہرائی کی ضرورت ہے۔",
  },
  C: {
    grade: "C",
    range: "60% - 69%",
    en: "Satisfactory progress. Needs to increase daily study hours and class focus.",
    ur: "اطمینان بخش نتیجہ۔ پڑھائی کے روزانہ اوقات اور کلاس میں توجہ بڑھانے کی ضرورت ہے۔",
  },
  D: {
    grade: "D",
    range: "50% - 59%",
    en: "Below average. Immediate parent supervision and teacher consultation required.",
    ur: "کمزور کارکردگی۔ والدین کی فوری ذاتی توجہ اور اساتذہ سے رہنمائی انتہائی ضروری ہے۔",
  },
  F: {
    grade: "F",
    range: "Below 50%",
    en: "Unsatisfactory / Needs Urgent Improvement. Please meet the school administration.",
    ur: "ناقص نتیجہ۔ برائے مہربانی فوری طور پر سکول انتظامیہ اور کلاس ٹیچر سے ملاقات فرمائیں۔",
  },
};

const getGradeEvaluation = (grade = "B") => {
  const g = String(grade || "B").toUpperCase();
  return GRADE_EVALUATIONS[g] || GRADE_EVALUATIONS["B"];
};

/**
 * Generates dynamic WhatsApp Fee Reminder message body (Urdu + English).
 */
const buildWhatsAppFeeReminder = ({
  schoolName = "Digitalize School",
  studentName = "Student",
  grNumber = "N/A",
  className = "Class",
  month = "Current Month",
  currentFee = 0,
  arrears = 0,
  totalDue = 0,
  dueDate = "",
  lateFee = 200,
}) => {
  const fmtCurrency = (amt) => `PKR ${Number(amt || 0).toLocaleString()}`;
  const formattedDueDate = dueDate ? new Date(dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Due Date";

  return `🔔 *FEE REMINDER / فیس یاددہانی*
━━━━━━━━━━━━━━━━━━━━
🏫 *${schoolName}*

محترم والدین، السلام علیکم!
Dear Parent / Guardian,

آپ کے بچے کی ماہانہ سکول فیس واجب الادا ہے۔
This is a gentle reminder regarding the pending school fee voucher for:

👤 *Student:* ${studentName}
🔢 *GR No:* ${grNumber}
📚 *Class:* ${className}
🗓️ *Billing Month:* ${month}

💳 *Fee Breakdown:*
• Current Month Fee: ${fmtCurrency(currentFee)}
${arrears > 0 ? `• Previous Arrears: ${fmtCurrency(arrears)}\n` : ""}• *Total Payable:* ${fmtCurrency(totalDue)}
📅 *Due Date:* ${formattedDueDate}
⚠️ *Late Fee Surcharge:* ${fmtCurrency(lateFee)} (after due date)

برائے مہربانی آخری تاریخ سے پہلے فیس سکول اکاؤنٹ یا کیش کاؤنٹر پر جمع کروا کر رسید حاصل کریں۔
Please deposit the fee before the due date to avoid late surcharges. If already paid, please ignore this message.

شکریہ / Regards,
*Accounts Department — ${schoolName}*`;
};

/**
 * Generates dynamic WhatsApp Attendance Absence Alert message body (Urdu + English).
 */
const buildWhatsAppAbsenceAlert = ({
  schoolName = "Digitalize School",
  studentName = "Student",
  grNumber = "N/A",
  className = "Class",
  date = new Date(),
  phone = "",
}) => {
  const formattedDate = new Date(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric" });

  return `⚠️ *ATTENDANCE ALERT / غیر حاضری کی اطلاع*
━━━━━━━━━━━━━━━━━━━━
🏫 *${schoolName}*

محترم والدین، السلام علیکم!
Dear Parent,

آپ کا بچہ آج سکول سے غیر حاضر ہے۔
Your child has been marked *ABSENT* today:

👤 *Student:* ${studentName}
🔢 *GR No:* ${grNumber}
📚 *Class:* ${className}
🗓️ *Date:* ${formattedDate}

اگر غیر حاضری بغیر پیشگی اطلاع کے ہے تو برائے مہربانی فوری طور پر سکول انتظامیہ کو مطلع فرمائیں۔
If this absence is unexcused or unexpected, please contact the school administration immediately.

شکریہ / Regards,
*Administration Office — ${schoolName}*`;
};

module.exports = {
  URDU_SUBJECTS_MAP,
  getBilingualSubject,
  GRADE_EVALUATIONS,
  getGradeEvaluation,
  buildWhatsAppFeeReminder,
  buildWhatsAppAbsenceAlert,
};
