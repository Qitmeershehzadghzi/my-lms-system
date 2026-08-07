const mongoose = require("mongoose");

const SchoolCodeCounterSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  seq: { type: Number, default: 0 }
});

module.exports = mongoose.model("SchoolCodeCounter", SchoolCodeCounterSchema);
