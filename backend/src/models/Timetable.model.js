const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");

// Matches timetableApi.js: { id, classId, teacherId, day, start, end, subject, room }
const timetableSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    day: {
      type: String,
      enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      required: true,
    },
    period: { type: Number, default: null }, // admin-panel period grid (1-7)
    start: { type: String, default: "" }, // "09:00" — derived from period for admin-created slots
    end: { type: String, default: "" }, // "09:45"
    subject: { type: String, required: true, trim: true },
    room: { type: String, trim: true },
  },
  { timestamps: true }
);

timetableSchema.plugin(idTransformPlugin);

module.exports = mongoose.model("Timetable", timetableSchema);
