// Re-export the canonical Attendance model — registering the same model name
// twice crashes the process ("Cannot overwrite `Attendance` model once
// compiled"), so this file must NOT define its own schema.
module.exports = require("./Attendance");
