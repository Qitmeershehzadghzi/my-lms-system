const mongoose = require("mongoose");
const { createSchema } = require("./base");

const messageSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  subject: { type: String, trim: true, default: "No Subject" },
  body: { type: String, required: true, trim: true },
  read: { type: Boolean, default: false },
});

module.exports = mongoose.model("Message", messageSchema);
