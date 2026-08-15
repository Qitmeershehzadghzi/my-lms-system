// Re-export the canonical Timetable model — registering the same model name
// twice crashes the process ("Cannot overwrite `Timetable` model once
// compiled"), so this file must NOT define its own schema.
module.exports = require("./Timetable");
