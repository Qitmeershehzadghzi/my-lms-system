// Re-export the canonical Homework model — registering the same model name
// twice crashes the process ("Cannot overwrite `Homework` model once
// compiled"), so this file must NOT define its own schema.
module.exports = require("./Homework");
