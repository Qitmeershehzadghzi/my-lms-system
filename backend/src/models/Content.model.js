// Re-export the canonical Content model — registering the same model name
// twice crashes the process ("Cannot overwrite `Content` model once
// compiled"), so this file must NOT define its own schema.
module.exports = require("./Content");
