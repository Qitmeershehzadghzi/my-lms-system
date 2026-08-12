const Message = require("../models/Message");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { publicUser } = require("../services/user.service");
const { resolveTenantTarget } = require("../services/tenant.service");
const { emitToUser } = require("../services/socket.service");

/**
 * Thread helpers — a "thread" is a 1:1 conversation between two users
 * (parent ↔ teacher). The thread id is the OTHER user's id, which keeps the
 * Message model untouched while giving the UI a stable conversation handle.
 */

/** Groups messages by the other party; returns thread summaries. */
const buildThreads = (messages, userId) => {
  const byOther = new Map();
  for (const m of messages) {
    const other =
      m.senderId?._id?.toString() === userId ? m.receiverId : m.senderId;
    if (!other?._id) continue;
    const otherId = other._id.toString();
    if (!byOther.has(otherId)) {
      byOther.set(otherId, {
        threadId: otherId,
        other: publicUser(other),
        lastMessage: m,
        unreadCount: 0,
      });
    }
    if (m.receiverId?._id?.toString() === userId && !m.read) {
      byOther.get(otherId).unreadCount += 1;
    }
  }
  return [...byOther.values()];
};

/**
 * GET /api/messages/threads — conversation list for the CURRENT user
 * (works for any role; used by the teacher portal).
 */
const getThreads = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const messages = await Message.find({
    ...req.tenantFilter,
    $or: [{ senderId: userId }, { receiverId: userId }],
  })
    .populate("senderId", "name role grNumber email")
    .populate("receiverId", "name role grNumber email")
    .sort({ createdAt: -1 });

  const threads = buildThreads(messages, userId);
  return success(res, threads, "Threads fetched");
});

/**
 * GET /api/messages/threads/for-parent/:parentId — thread list for a parent
 * (parents may only view their own threads; admins/principals may view any).
 */
const getThreadsForParent = asyncHandler(async (req, res) => {
  const parentId = req.params.parentId;
  // Parents may only view their OWN threads. Teachers use the generic
  // /threads endpoint; staff (admin/principal/superadmin) may inspect any
  // parent within their tenant scope.
  const isStaff = ["admin", "principal", "superadmin"].includes(req.user.role);
  const isOwner = req.user.role === "parent" && parentId === req.user.id;
  if (!isOwner && !isStaff) {
    throw new ApiError(403, "You are not allowed to view these threads");
  }

  const messages = await Message.find({
    ...req.tenantFilter,
    $or: [{ senderId: parentId }, { receiverId: parentId }],
  })
    .populate("senderId", "name role grNumber email")
    .populate("receiverId", "name role grNumber email")
    .sort({ createdAt: -1 });

  return success(res, buildThreads(messages, parentId), "Parent threads fetched");
});

/**
 * GET /api/messages/thread/:otherUserId — full history between the current
 * user and another user, oldest first.
 */
const getThreadMessages = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const otherId = req.params.otherUserId;

  const messages = await Message.find({
    ...req.tenantFilter,
    $or: [
      { senderId: userId, receiverId: otherId },
      { senderId: otherId, receiverId: userId },
    ],
  })
    .populate("senderId", "name role grNumber email")
    .populate("receiverId", "name role grNumber email")
    .sort({ createdAt: 1 });

  return success(res, messages, "Thread messages fetched");
});

/**
 * PUT /api/messages/thread/:otherUserId/read — mark every message from the
 * other user as read (on thread open).
 */
const markThreadRead = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const otherId = req.params.otherUserId;

  const updated = await Message.updateMany(
    { ...req.tenantFilter, senderId: otherId, receiverId: userId, read: false },
    { $set: { read: true } }
  );

  // Real-time read receipt: tell the OTHER party their messages were read.
  // (From their perspective this thread is identified by OUR user id.)
  if (updated.modifiedCount > 0) {
    emitToUser(otherId, "thread:read", {
      threadId: userId,
      count: updated.modifiedCount,
      readBy: userId,
    });
  }

  return success(res, { modified: updated.modifiedCount }, "Thread marked as read");
});

/**
 * GET /api/messages/contacts — who the current user can start a conversation
 * with:
 *   - parent   → teachers of their children's classes (fallback: all teachers)
 *   - teacher  → parents of students in their classes (fallback: all parents)
 *   - principal/admin → teachers + parents in scope
 */
const getContacts = asyncHandler(async (req, res) => {
  const { role, id } = req.user;
  const scope = { ...req.tenantFilter, isActive: true };

  let contacts = [];

  if (role === "parent") {
    const parent = await User.findById(id).select("childrenIds");
    const children = (parent?.childrenIds || []).filter(Boolean);
    const childDocs = children.length
      ? await User.find({ _id: { $in: children }, role: "student" }).select("classId")
      : [];
    const classIds = [
      ...new Set(childDocs.map((c) => c.classId?.toString()).filter(Boolean)),
    ];
    contacts = classIds.length
      ? await User.find({ ...scope, role: "teacher", classIds: { $in: classIds } })
      : [];
    if (!contacts.length) {
      contacts = await User.find({ ...scope, role: "teacher" });
    }
  } else if (role === "teacher") {
    const teacher = await User.findById(id).select("classIds");
    const classIds = (teacher?.classIds || []).filter(Boolean);
    const students = classIds.length
      ? await User.find({ ...scope, role: "student", classId: { $in: classIds } }).select("parentId")
      : [];
    const parentIds = [
      ...new Set(students.map((s) => s.parentId?.toString()).filter(Boolean)),
    ];
    contacts = parentIds.length
      ? await User.find({ _id: { $in: parentIds }, role: "parent" })
      : [];
    if (!contacts.length) {
      contacts = await User.find({ ...scope, role: "parent" });
    }
  } else {
    contacts = await User.find({ ...scope, role: { $in: ["teacher", "parent"] } });
  }

  return success(res, contacts.map(publicUser), "Contacts fetched");
});

const getMessages = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const messages = await Message.find({
    ...req.tenantFilter,
    $or: [{ receiverId: userId }, { senderId: userId }],
  })
    .populate("senderId", "name role grNumber email")
    .populate("receiverId", "name role grNumber email")
    .sort({ createdAt: -1 });

  return success(res, messages, "Messages fetched");
});

const sendMessage = asyncHandler(async (req, res) => {
  const { receiverId, subject, body, campusId } = req.body;
  if (!receiverId || !body) {
    throw new ApiError(400, "receiverId and body are required");
  }

  // Tenant isolation: the receiver MUST belong to the sender's scope
  // (school; campus too for teachers/principals via req.tenantFilter).
  const receiver = await User.findOne({ _id: receiverId, ...req.tenantFilter });
  if (!receiver) throw new ApiError(404, "Receiver user not found");

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const msg = await Message.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    senderId: req.user.id,
    receiverId,
    subject: subject || "No Subject",
    body,
  });

  // Populate sender/receiver so clients can render the bubble directly.
  const populated = await Message.findById(msg._id)
    .populate("senderId", "name role grNumber email")
    .populate("receiverId", "name role grNumber email");

  // Real-time push to the receiver (they are joined to user:{id}).
  emitToUser(receiverId, "message:new", populated);

  return success(res, populated, "Message sent successfully", 201);
});

const markAsRead = asyncHandler(async (req, res) => {
  const msg = await Message.findOne({ _id: req.params.id, receiverId: req.user.id });
  if (!msg) throw new ApiError(404, "Message not found");

  msg.read = true;
  await msg.save();

  // Let the sender see the read receipt in real time.
  emitToUser(msg.senderId, "message:read", {
    messageId: msg._id.toString(),
    threadId: msg.senderId.toString(),
    readBy: req.user.id,
  });

  return success(res, msg, "Message marked as read");
});

module.exports = {
  getThreads,
  getThreadsForParent,
  getThreadMessages,
  markThreadRead,
  getContacts,
  getMessages,
  sendMessage,
  markAsRead,
};
