const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");

// Matches classApi.js contract: id, name, section, room, teacherId, studentIds
const classSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    name: { type: String, required: true, trim: true },
    section: { type: String, trim: true },
    level: { type: String, trim: true }, // admin-panel ClassFormDialog + ManageClasses
    room: { type: String, trim: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }, // primary teacher
    teacherIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // all teachers assigned
    studentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

classSchema.plugin(idTransformPlugin);

module.exports = mongoose.model("Class", classSchema);
