const { MessageThread, Message } = require("../models/Message.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// messageApi.threadsForParent(parentId)
const threadsForParent = asyncHandler(async (req, res) => {
  const threads = await MessageThread.find({ parentId: req.params.parentId, schoolId: req.user.schoolId })
    .populate("teacherId", "name")
    .populate("studentId", "name")
    .sort({ lastMessageAt: -1 });
  return success(res, threads, "Threads fetched");
});

// messageApi.messagesForThread(threadId)
const messagesForThread = asyncHandler(async (req, res) => {
  const messages = await Message.find({ threadId: req.params.threadId }).sort({ createdAt: 1 });
  return success(res, messages, "Messages fetched");
});

// messageApi.sendMessage(payload)
const sendMessage = asyncHandler(async (req, res) => {
  const { threadId, parentId, teacherId, studentId, sender, from, to, body } = req.body;

  let thread = threadId ? await MessageThread.findById(threadId) : null;
  if (!thread) {
    thread = await MessageThread.create({ schoolId: req.user.schoolId, parentId, teacherId, studentId });
  }

  const message = await Message.create({
    threadId: thread._id,
    parentId,
    teacherId,
    studentId,
    sender,
    from,
    to,
    body,
  });

  thread.lastMessageAt = new Date();
  await thread.save();

  return success(res, message, "Message sent", 201);
});

// messageApi.markThreadRead(threadId)
const markThreadRead = asyncHandler(async (req, res) => {
  const thread = await MessageThread.findByIdAndUpdate(req.params.threadId, { read: true }, { new: true });
  if (!thread) throw new ApiError(404, "Thread not found");
  await Message.updateMany({ threadId: req.params.threadId }, { read: true });
  return success(res, thread, "Thread marked as read");
});

module.exports = { threadsForParent, messagesForThread, sendMessage, markThreadRead };
