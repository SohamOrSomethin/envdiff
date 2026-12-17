import mongoose from 'mongoose';

/**
 * Convert a project name into a lowercase kebab-case slug.
 * @param {string} value
 * @returns {string}
 */
export function toSlug(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [60, 'Project name cannot exceed 60 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Project slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
    },
  },
  {
    timestamps: true,
  }
);

projectSchema.pre('validate', function generateSlug(next) {
  if (!this.slug && this.name) {
    this.slug = toSlug(this.name);
  }
  next();
});

export const Project = mongoose.model('Project', projectSchema);
