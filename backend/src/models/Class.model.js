// Re-export the canonical Class model — registering the same model name twice
// crashes the process ("Cannot overwrite `Class` model once compiled"), so
// this file must NOT define its own schema.
module.exports = require("./Class");
