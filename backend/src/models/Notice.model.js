// Re-export the canonical Notice model — registering the same model name
// twice crashes the process ("Cannot overwrite `Notice` model once
// compiled"), so this file must NOT define its own schema.
module.exports = require("./Notice");
