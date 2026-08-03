const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const idTransformPlugin = require("../utils/idTransformPlugin");

// Single collection for every person in the system — student, teacher, parent,
// staff (non-teacher, e.g. clerk/janitor), admin, principal, superadmin.
// The `role` field is ALWAYS stored in canonical lowercase-no-space form
// (see utils/roleMap.js) — "superadmin", "admin", "principal", "teacher",
// "student", "parent", "staff" — and converted per-client at the response layer.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["superadmin", "admin", "principal", "teacher", "student", "parent", "staff"],
      required: true,
    },
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: function () {
        return this.role !== "superadmin";
      },
    },

    // --- Student-specific ---
    rollNo: { type: String, trim: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", default: null },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    guardian: { type: String, trim: true }, // admin-panel StudentFormDialog

    // --- Teacher-specific ---
    subject: { type: String, trim: true },
    classIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Class" }],
    employeeId: { type: String, trim: true },

    // --- Parent-specific ---
    childIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    occupation: { type: String, trim: true }, // admin-panel ParentFormDialog

    // --- Staff-specific (non-teacher) ---
    position: { type: String, trim: true },
    department: { type: String, trim: true },

    // --- Shared ---
    qrCode: { type: String, unique: true, sparse: true },
    phone: { type: String, trim: true },
    avatar: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    status: { type: String, default: "active" }, // mirrors isActive for admin-panel table displays
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Aliases so the admin-panel mock shapes keep working unchanged
userSchema.virtual("employeeNo").get(function () {
  return this.employeeId;
});
userSchema.virtual("addedAt").get(function () {
  return this.createdAt;
});
userSchema.virtual("joinedAt").get(function () {
  return this.createdAt;
});

userSchema.plugin(idTransformPlugin);

module.exports = mongoose.model("User", userSchema);
