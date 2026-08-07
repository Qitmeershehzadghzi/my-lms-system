const mongoose = require("mongoose");

/**
 * Shared schema options: expose virtuals (including `id`) in JSON output.
 * Apply to every model so responses consistently use `id` instead of `_id`.
 */
const schemaOptions = {
  timestamps: true,
  toJSON: { virtuals: true, versionKey: false },
  toObject: { virtuals: true, versionKey: false },
};

/** Adds an `id` virtual aliasing `_id` when it isn't already provided. */
const withIdVirtual = (schema) => {
  schema.virtual("id").get(function () {
    return this._id ? this._id.toString() : undefined;
  });
  return schema;
};

/**
 * Creates a new mongoose schema with the standard options + id virtual.
 */
const createSchema = (definition, options = {}) => {
  const schema = new mongoose.Schema(definition, { ...schemaOptions, ...options });
  return withIdVirtual(schema);
};

module.exports = { createSchema, schemaOptions };
