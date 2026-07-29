// Seed data for the Jamia-tul-Madinah portal (Dars-e-Nizami · 8 Darjat).
// All values are static/mock and mirror shapes we'd expect from a real API.

export type Role = "student" | "teacher";

export interface User {
  id: string;
  name: string;
  role: Role;
  email: string;
  phone: string;
  avatar?: string;
  classId?: string; // student's darja
  classIds?: string[]; // teacher's darjat
  rollNo?: string;
  subject?: string;
  joinedAt: string;
}

export interface ClassInfo {
  id: string;
  name: string;   // Darja name
  level: string;  // English label
  teacherId: string;
  studentIds: string[];
  schedule: string;
  books: string[]; // Kitaben taught in this darja
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  classId?: string;
  date: string; // ISO
  status: "present" | "absent" | "late";
}

export interface ContentFile {
  id: string;
  classId: string;
  title: string;
  type: "notes" | "book" | "paper";
  fileType: "pdf" | "docx" | "image";
  uploadedBy: string;
  uploadedAt: string;
  description: string;
  sizeKb: number;
}

// ---- 8 Darjat of Aalim Course (Dars-e-Nizami) ----
export const classes: ClassInfo[] = [
  {
    id: "c1", name: "Darja Awwal", level: "Year 1 · Ula", teacherId: "t1",
    studentIds: [], schedule: "Mon–Sat · 7:30–11:00 AM",
    books: ["Nahw Meer", "Sarf Meer", "Ilm-us-Seegha", "Aisa-un-Nahw", "Panj Ganj (Farsi)"],
  },
  {
    id: "c2", name: "Darja Doim", level: "Year 2 · Saniya", teacherId: "t2",
    studentIds: [], schedule: "Mon–Sat · 7:30–11:00 AM",
    books: ["Hidayat-un-Nahw", "Ilm-us-Sarf", "Munyat-ul-Musalli", "Qasas-un-Nabiyyeen", "Karima (Farsi)"],
  },
  {
    id: "c3", name: "Darja Soim", level: "Year 3 · Salisa", teacherId: "t3",
    studentIds: [], schedule: "Mon–Sat · 7:30–11:30 AM",
    books: ["Nur-ul-Anwar", "Al-Qudoori", "Kafiya", "Sharh Mi'ata Amil", "Khulasa-tun-Nahw"],
  },
  {
    id: "c4", name: "Darja Chaharam", level: "Year 4 · Rabia", teacherId: "t4",
    studentIds: [], schedule: "Mon–Sat · 7:30–12:00 PM",
    books: ["Sharh Jami", "Hidaya Awwalain", "Usool-ush-Shashi", "Mukhtasar-ul-Ma'ani", "Nisab-us-Sarf"],
  },
  {
    id: "c5", name: "Darja Panjum", level: "Year 5 · Khamisa", teacherId: "t5",
    studentIds: [], schedule: "Mon–Sat · 8:00–12:30 PM",
    books: ["Hidaya Akhirain", "Tafsir Jalalain", "Al-Fauz-ul-Kabeer", "Maqamat-e-Hariri"],
  },
  {
    id: "c6", name: "Darja Shashum", level: "Year 6 · Sadisa", teacherId: "t6",
    studentIds: [], schedule: "Mon–Sat · 8:00–1:00 PM",
    books: ["Sharh Aqaid Nasafi", "Hussami", "Tawzih Talwih", "Sirajee (Fara'idh)"],
  },
  {
    id: "c7", name: "Darja Haftum", level: "Year 7 · Sabia", teacherId: "t7",
    studentIds: [], schedule: "Mon–Sat · 8:00–1:30 PM",
    books: ["Tafsir Baidhawi", "Mishkat-ul-Masabih", "Hujjatullah al-Baligha", "Muqaddima Ibn as-Salah"],
  },
  {
    id: "c8", name: "Darja Hashtum · Daura Hadith", level: "Year 8 · Thamina", teacherId: "t8",
    studentIds: [], schedule: "Mon–Sat · 7:00 AM–2:00 PM",
    books: [
      "Sahih al-Bukhari",
      "Sahih Muslim",
      "Jami' at-Tirmidhi",
      "Sunan Abu Dawood",
      "Sunan an-Nasa'i",
      "Sunan Ibn Majah",
      "Muwatta Imam Malik",
      "Sharh Ma'ani al-Athar",
    ],
  },
];

// ---- Teachers (one Ustaz per Darja) ----
export const teachers: User[] = [
  { id: "t1", name: "Mufti Ahmad Raza",     role: "teacher", email: "ahmad.raza@jamia.edu",  phone: "+92 300 1234567", classIds: ["c1"], subject: "Nahw & Sarf",     joinedAt: "2019-03-11" },
  { id: "t2", name: "Qari Bilal Hussain",   role: "teacher", email: "bilal.hussain@jamia.edu", phone: "+92 301 2345678", classIds: ["c2"], subject: "Sarf & Fiqh",   joinedAt: "2018-06-01" },
  { id: "t3", name: "Maulana Usman Ghani",  role: "teacher", email: "usman@jamia.edu",       phone: "+92 302 3456789", classIds: ["c3"], subject: "Usool-e-Fiqh",    joinedAt: "2020-01-20" },
  { id: "t4", name: "Ustaz Hamza Tariq",    role: "teacher", email: "hamza@jamia.edu",       phone: "+92 303 4567890", classIds: ["c4"], subject: "Fiqh & Balagha",  joinedAt: "2021-09-05" },
  { id: "t5", name: "Mufti Saad Anwar",     role: "teacher", email: "saad@jamia.edu",        phone: "+92 304 5678901", classIds: ["c5"], subject: "Tafseer & Fiqh",  joinedAt: "2017-11-15" },
  { id: "t6", name: "Mufti Ibrahim Khan",   role: "teacher", email: "ibrahim@jamia.edu",     phone: "+92 305 6789012", classIds: ["c6"], subject: "Aqaid & Mantiq",  joinedAt: "2016-08-10" },
  { id: "t7", name: "Allama Zubair Rashidi",role: "teacher", email: "zubair@jamia.edu",      phone: "+92 306 7890123", classIds: ["c7"], subject: "Hadith & Usool",  joinedAt: "2015-04-22" },
  { id: "t8", name: "Shaykh-ul-Hadith Faizan Attari", role: "teacher", email: "faizan@jamia.edu", phone: "+92 307 8901234", classIds: ["c8"], subject: "Daura Hadith", joinedAt: "2012-02-18" },
];

// ---- Students (40) distributed across the 8 darjat ----
const studentNames = [
  "Abdullah Rahim","Muhammad Yusuf","Ali Hasan","Bilal Ahmad","Hamza Iqbal","Ibrahim Malik","Ismail Farooq","Omar Siddiq",
  "Uthman Nadeem","Zaid Karim","Talha Javed","Salman Aziz","Anas Rehman","Suhaib Zafar","Musa Naveed","Idris Waqar",
  "Yahya Sohail","Ayyub Ashraf","Ishaq Nazir","Yousaf Amir","Dawood Riaz","Sulaiman Kamran","Harun Junaid","Ilyas Danish",
  "Hashim Faraz","Saad Imran","Faisal Nawaz","Rizwan Shafiq","Adnan Bashir","Kashif Latif","Junaid Aslam","Waseem Tanveer",
  "Nabeel Hafeez","Owais Manzoor","Fahad Ilyas","Umair Yasin","Rehan Mateen","Kamran Tahir","Zubair Qadeer","Nadir Sami",
];

export const students: User[] = studentNames.map((name, i) => ({
  id: `s${i + 1}`,
  name,
  role: "student",
  email: `${name.toLowerCase().replace(/\s+/g, ".")}@student.jamia.edu`,
  phone: `+92 3${(10 + i).toString().padStart(2, "0")} ${(1000000 + i * 3721).toString().slice(0, 7)}`,
  classId: classes[i % classes.length].id,
  rollNo: `JTM-${(2024).toString()}-${(i + 1).toString().padStart(3, "0")}`,
  joinedAt: "2024-04-01",
}));

classes.forEach((c) => {
  c.studentIds = students.filter((s) => s.classId === c.id).map((s) => s.id);
});

// ---- Attendance: 30 days of history ----
function seedAttendance(): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];
  const today = new Date();
  const users = [...students, ...teachers];
  users.forEach((u) => {
    for (let d = 0; d < 30; d++) {
      const date = new Date(today);
      date.setDate(today.getDate() - d);
      if (date.getDay() === 5) continue; // Friday off
      const seed = (parseInt(u.id.replace(/\D/g, "")) * 31 + d) % 10;
      let status: AttendanceRecord["status"] = "present";
      if (seed === 0) status = "absent";
      else if (seed === 1 || seed === 2) status = "late";
      records.push({
        id: `${u.id}-${d}`,
        userId: u.id,
        classId: u.role === "student" ? u.classId : u.classIds?.[0],
        date: date.toISOString().slice(0, 10),
        status,
      });
    }
  });
  return records;
}

export const attendance: AttendanceRecord[] = seedAttendance();

// ---- Content: books + notes + past papers per Darja ----
function seedContent(): ContentFile[] {
  const files: ContentFile[] = [];
  let id = 1;
  const baseDate = new Date();
  classes.forEach((c) => {
    // one entry per kitab
    c.books.forEach((book, bi) => {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() - (bi * 6 + 4));
      files.push({
        id: `f${id++}`,
        classId: c.id,
        title: book,
        type: "book",
        fileType: "pdf",
        uploadedBy: c.teacherId,
        uploadedAt: d.toISOString().slice(0, 10),
        description: `Nisab kitab for ${c.name}.`,
        sizeKb: 800 + bi * 620,
      });
    });
    // notes
    const nd = new Date(baseDate); nd.setDate(baseDate.getDate() - 3);
    files.push({
      id: `f${id++}`, classId: c.id,
      title: `${c.name} — Class Notes`,
      type: "notes", fileType: "pdf",
      uploadedBy: c.teacherId,
      uploadedAt: nd.toISOString().slice(0, 10),
      description: `Ustaz ke likhwa'e hue notes for ${c.books[0]}.`,
      sizeKb: 420,
    });
    // past paper
    const pd = new Date(baseDate); pd.setDate(baseDate.getDate() - 40);
    files.push({
      id: `f${id++}`, classId: c.id,
      title: `${c.name} — Past Paper (Sabaqi Imtihan)`,
      type: "paper", fileType: "pdf",
      uploadedBy: c.teacherId,
      uploadedAt: pd.toISOString().slice(0, 10),
      description: `Guzishta saal ka assessment paper.`,
      sizeKb: 380,
    });
  });
  return files;
}

export const contentFiles: ContentFile[] = seedContent();

// Demo credentials
export const demoAccounts = {
  student: { id: "s1", email: "abdullah.rahim@student.jamia.edu", password: "student123" },
  teacher: { id: "t1", email: "ahmad.raza@jamia.edu", password: "teacher123" },
};
