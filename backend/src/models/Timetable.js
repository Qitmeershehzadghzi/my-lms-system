const mongoose = require("mongoose");
const { createSchema } = require("./base");

const timetableSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true, index: true },
  day: { 
    type: String, 
    required: true, 
    enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    trim: true 
  },
  timeSlot: { type: String, required: true, trim: true }, // e.g. "08:00 AM - 08:45 AM"
  subject: { type: String, required: true, trim: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  room: { type: String, trim: true, default: "" },
  isActive: { type: Boolean, default: true },
});

timetableSchema.index({ schoolId: 1, campusId: 1, classId: 1, day: 1, timeSlot: 1 }, { unique: true });

module.exports = mongoose.model("Timetable", timetableSchema);
