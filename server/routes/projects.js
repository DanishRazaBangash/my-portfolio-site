import { Router } from 'express'
import Project from '../models/Project.js'
import { protect } from '../middleware/auth.js'

const router = Router()

/* public: list projects, ordered for display */
router.get('/', async (req, res) => {
  try {
    const { status } = req.query
    const isAdmin = req.headers.authorization?.startsWith('Bearer ')

    const filter = {}
    if (!isAdmin) filter.publishStatus = 'published'
    else if (status) filter.publishStatus = status

    // Public cards don't need the full write-up — keep that payload light
    // since it's fetched on every homepage load. The admin list stays full so
    // opening a project straight into ProjectEditor pre-fills correctly.
    let query = Project.find(filter).sort({ order: 1 })
    if (!isAdmin) query = query.select('-sections -highlights')
    const projects = await query
    res.json({ projects })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

/* public: single project + server-computed prev/next (no-wrap, by `order`) */
router.get('/:slug', async (req, res) => {
  try {
    const isAdmin = req.headers.authorization?.startsWith('Bearer ')
    const filter = { slug: req.params.slug }
    if (!isAdmin) filter.publishStatus = 'published'

    const project = await Project.findOne(filter)
    if (!project) return res.status(404).json({ message: 'Not found' })

    const adjFilter = isAdmin ? {} : { publishStatus: 'published' }
    const [prev, next] = await Promise.all([
      Project.findOne({ ...adjFilter, order: { $lt: project.order } }).sort({ order: -1 }).select('slug name tagline'),
      Project.findOne({ ...adjFilter, order: { $gt: project.order } }).sort({ order: 1 }).select('slug name tagline'),
    ])

    res.json({ project, prev, next })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

/* admin: create project — appends to the end of the order unless specified */
router.post('/', protect, async (req, res) => {
  try {
    const body = { ...req.body }
    if (body.order == null) {
      const last = await Project.findOne().sort({ order: -1 }).select('order')
      body.order = (last?.order ?? -1) + 1
    }
    const project = await Project.create(body)
    res.status(201).json({ project })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

/* admin: update project */
router.put('/:id', protect, async (req, res) => {
  try {
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!project) return res.status(404).json({ message: 'Not found' })
    res.json({ project })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

/* admin: delete project */
router.delete('/:id', protect, async (req, res) => {
  try {
    await Project.findByIdAndDelete(req.params.id)
    res.json({ message: 'Deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

/* admin: swap with the neighbor in `direction` — matches an up/down button UI.
 * `timestamps: false` on the writes means a pure position swap never fakes a
 * "content modified" signal into dateModified/sitemap lastmod. */
router.put('/:id/reorder', protect, async (req, res) => {
  try {
    const { direction } = req.body
    if (direction !== 'up' && direction !== 'down') {
      return res.status(400).json({ message: 'direction must be "up" or "down"' })
    }

    const current = await Project.findById(req.params.id)
    if (!current) return res.status(404).json({ message: 'Not found' })

    const neighbor = direction === 'up'
      ? await Project.findOne({ order: { $lt: current.order } }).sort({ order: -1 })
      : await Project.findOne({ order: { $gt: current.order } }).sort({ order: 1 })

    if (neighbor) {
      const a = current.order
      const b = neighbor.order
      await Project.updateOne({ _id: current._id },  { $set: { order: b } }, { timestamps: false })
      await Project.updateOne({ _id: neighbor._id }, { $set: { order: a } }, { timestamps: false })
    }

    // Route is admin-only, so the full doc goes back — same reason as the
    // list route's admin branch: ProjectsTab replaces its state straight from
    // this response, and editing right after a reorder must still pre-fill.
    const projects = await Project.find().sort({ order: 1 })
    res.json({ projects })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

export default router
