const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");
const Message = require("./Message");

// `MessageThread` is NOT registered anywhere else, so it may live here.
// `Message` MUST come from ./Message — registering it twice crashes the
// process ("Cannot overwrite `Message` model once compiled").

// Matches messageApi.js threadsForParent() summaries
const threadSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    read: { type: Boolean, default: false },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
threadSchema.plugin(idTransformPlugin);

module.exports = {
  MessageThread: mongoose.model("MessageThread", threadSchema),
  Message,
};
