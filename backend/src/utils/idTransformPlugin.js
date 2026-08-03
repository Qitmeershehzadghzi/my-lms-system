// Applied to every schema so JSON output uses `id` (string) instead of `_id`,
// matching the exact shape the frontend/admin-panel mock API layer expects.
const idTransformPlugin = (schema) => {
  schema.set("toJSON", {
    virtuals: true,
    versionKey: false,
    transform: (doc, ret) => {
      ret.id = ret._id.toString();
      delete ret._id;
      return ret;
    },
  });
  schema.set("toObject", { virtuals: true });
};

module.exports = idTransformPlugin;
