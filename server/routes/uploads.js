import { Router } from 'express'
import multer from 'multer'
import cloudinary from '../config/cloudinary.js'
import { protect } from '../middleware/auth.js'

const router = Router()

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB — generous for a compressed screenshot
  fileFilter: (req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
    cb(ok ? null : new Error('Only JPEG, PNG or WebP images are allowed'), ok)
  },
})

function uploadBufferToCloudinary(buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) =>
      err ? reject(err) : resolve(result))
    stream.end(buffer)
  })
}

/* admin: upload an image file, return its Cloudinary URL. Not project-specific
 * on purpose — blog cover images could reuse this exact endpoint later. */
router.post('/image', protect, (req, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message })
    if (!req.file) return res.status(400).json({ message: 'No file provided' })

    try {
      const result = await uploadBufferToCloudinary(req.file.buffer, { folder: 'portfolio/projects' })
      res.json({ url: result.secure_url })
    } catch {
      res.status(502).json({ message: 'Upload failed' })
    }
  })
})

export default router
