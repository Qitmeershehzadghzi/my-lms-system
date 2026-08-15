// Re-export the canonical LessonPlan model — registering the same model name
// twice crashes the process ("Cannot overwrite `LessonPlan` model once
// compiled"), so this file must NOT define its own schema.
module.exports = require("./LessonPlan");
