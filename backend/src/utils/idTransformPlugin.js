/** Adds a stable `id` field and hides MongoDB internals from API responses. */
module.exports = function idTransformPlugin(schema) {
  schema.set("toJSON", { virtuals: true, versionKey: false, transform: (_, value) => { value.id = String(value._id); delete value._id; return value; } });
};