import mongoose from 'mongoose'

const highlightSchema = new mongoose.Schema(
  {
    value: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
  },
  { _id: false }
)

const sectionSchema = new mongoose.Schema(
  {
    heading: { type: String, required: true, trim: true },
    body:    [{ type: String, trim: true }],
  },
  { _id: false }
)

const projectSchema = new mongoose.Schema(
  {
    slug:          { type: String, required: true, unique: true, lowercase: true, trim: true },
    name:          { type: String, required: true, trim: true },
    tagline:       { type: String, required: true, trim: true },
    summary:       { type: String, required: true, trim: true },
    description:   { type: String, required: true, trim: true },
    screenshot:    { type: String, required: true },
    screenshotAlt: { type: String, required: true, trim: true },
    year:          { type: String, trim: true },
    role:          { type: String, trim: true },
    tech:          [{ type: String, trim: true }],
    liveUrl:       { type: String, trim: true },
    githubUrl:     { type: String, trim: true },
    highlights:    [highlightSchema],
    sections:      [sectionSchema],

    // Deployment-status label (cosmetic only today — nothing renders it yet).
    // Kept separate from `publishStatus` so the two can never collide: this
    // describes the live project itself, that describes admin visibility.
    deployStatus:  { type: String, enum: ['live', 'inactive', 'archived'], default: 'live' },

    // Mirrors Post.status — gates public visibility, same as the blog.
    publishStatus: { type: String, enum: ['draft', 'published'], default: 'draft' },

    // Manual display order. Not unique: the reorder swap briefly needs two
    // documents to hold values they're about to exchange.
    order: { type: Number, required: true, default: 0 },

    schemaType:  { type: String, enum: ['WebApplication', 'SoftwareSourceCode'], default: 'WebApplication' },
    appCategory: { type: String, trim: true },
  },
  { timestamps: true }
)

projectSchema.index({ order: 1 })

export default mongoose.model('Project', projectSchema)
