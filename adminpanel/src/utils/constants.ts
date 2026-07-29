/**
 * App-wide constants: institute identity, enums and option lists.
 * Keep all magic strings here so labels/options change in one place.
 */

export const INSTITUTE = {
  name: "Jamia-tul-Madinah",
  tagline: "Dawat-e-Islami",
  address: "Faizan-e-Madina Campus, Block 4, Gulshan-e-Iqbal, Karachi",
  email: "admin@jamiatulmadinah.edu",
  phone: "+92 300 1234567",
};

export const ATTENDANCE_STATUS = ["present", "late", "absent"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUS)[number];

export const STUDENT_STATUS = ["active", "inactive"] as const;
export type PersonStatus = (typeof STUDENT_STATUS)[number];

export const CONTENT_TYPES = ["notes", "paper", "book", "audio"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const CONTENT_APPROVAL = ["pending", "approved", "rejected"] as const;
export type ApprovalStatus = (typeof CONTENT_APPROVAL)[number];

export const SUBJECTS = [
  "Hifz-ul-Quran",
  "Tajweed",
  "Hadith",
  "Fiqh",
  "Arabic Grammar",
  "Seerah",
  "Islamic History",
];
