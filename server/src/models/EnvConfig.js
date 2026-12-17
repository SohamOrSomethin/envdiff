import mongoose from 'mongoose';

export const ENVIRONMENTS = ['dev', 'staging', 'prod'];

const variableSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: [true, 'Variable key is required'],
      trim: true,
      match: [/^[A-Z_][A-Z0-9_]*$/, 'Variable key must be uppercase SNAKE_CASE'],
    },
    value: {
      type: String,
      default: '',
      validate: {
        validator: (v) => typeof v === 'string',
        message: 'Variable value must be a string',
      },
    },
    isSecret: {
      type: Boolean,
      default: false,
    },
    note: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { _id: false }
);

const envConfigSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'projectId is required'],
      index: true,
    },
    environment: {
      type: String,
      enum: {
        values: ENVIRONMENTS,
        message: 'Environment must be one of dev, staging, prod',
      },
      required: [true, 'Environment is required'],
    },
    version: {
      type: Number,
      required: [true, 'Version is required'],
      min: [1, 'Version must be >= 1'],
      validate: {
        validator: Number.isInteger,
        message: 'Version must be an integer',
      },
    },
    variables: {
      type: [variableSchema],
      default: [],
      validate: {
        validator(vars) {
          const keys = vars.map((v) => v.key);
          return new Set(keys).size === keys.length;
        },
        message: 'Duplicate variable keys are not allowed in the same snapshot',
      },
    },
    changeSummary: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Change summary cannot exceed 200 characters'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

envConfigSchema.index({ projectId: 1, environment: 1, version: -1 }, { unique: true });

export const EnvConfig = mongoose.model('EnvConfig', envConfigSchema);
