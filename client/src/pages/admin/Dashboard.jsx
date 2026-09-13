import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  PenSquare, Trash2, Eye, EyeOff, LogOut, Plus, X, CheckCircle, XCircle,
  MessageSquare, FileText, Briefcase, ChevronUp, ChevronDown, ImagePlus,
} from 'lucide-react'
import api from '@/lib/api'
import { formatDate } from '@/lib/utils'
import toast from 'react-hot-toast'

/*
 * Native <option> elements ignore the page's dark theme and fall back to the
 * browser's default white popup with inherited white text — unreadable.
 * `color-scheme: dark` on the <select> fixes the popup chrome in some
 * browsers but not the per-option background reliably, so every option also
 * gets an explicit dark background/light text pair directly.
 */
const optionStyle = { backgroundColor: '#171717', color: '#fff' }

/* ── tiny markdown editor ── */
function PostEditor({ post, onSave, onCancel }) {
  const [form, setForm] = useState(
    post || { title: '', slug: '', excerpt: '', body: '', tags: '', status: 'draft', coverImage: '' }
  )
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        ...form,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        slug: form.slug || form.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
      }
      if (post?._id) {
        await api.put(`/posts/${post._id}`, payload)
        toast.success('Post updated.')
      } else {
        await api.post('/posts', payload)
        toast.success('Post created.')
      }
      onSave()
    } catch {
      toast.error('Save failed.')
    } finally {
      setLoading(false)
    }
  }

  const fieldCls = 'w-full bg-white/05 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-white/40 transition-colors'

  return (
    <motion.form
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      onSubmit={save}
      className="glass rounded-2xl p-7 space-y-4 mb-8"
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-white font-semibold">{post?._id ? 'Edit Post' : 'New Post'}</h3>
        <button type="button" onClick={onCancel} className="text-white/40 hover:text-white">
          <X size={16} />
        </button>
      </div>

      <input required placeholder="Title" value={form.title} onChange={set('title')} className={fieldCls} />
      <input placeholder="Slug (auto-generated if empty)" value={form.slug} onChange={set('slug')} className={fieldCls} />
      <input placeholder="Excerpt (short summary)" value={form.excerpt} onChange={set('excerpt')} className={fieldCls} />
      <input placeholder="Cover image URL" value={form.coverImage} onChange={set('coverImage')} className={fieldCls} />
      <input placeholder="Tags (comma-separated)" value={form.tags} onChange={set('tags')} className={fieldCls} />

      <textarea
        required rows={14} placeholder="Post body (Markdown supported)"
        value={form.body} onChange={set('body')}
        className={`${fieldCls} resize-y font-mono text-xs`}
      />

      <div className="flex items-center gap-3">
        <select value={form.status} onChange={set('status')} style={{ colorScheme: 'dark' }}
          className="bg-white/05 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-white/40 transition-colors">
          <option value="draft" style={optionStyle}>Draft</option>
          <option value="published" style={optionStyle}>Published</option>
        </select>
        <button type="submit" disabled={loading}
          className="px-5 py-2.5 bg-white text-black text-sm font-semibold rounded-xl hover:bg-white/90 disabled:opacity-50 transition-colors">
          {loading ? 'Saving…' : 'Save'}
        </button>
      </div>
    </motion.form>
  )
}

/* ── tab: posts ── */
function PostsTab() {
  const [posts, setPosts]   = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false)

  const fetchPosts = () =>
    api.get('/posts').then((r) => setPosts(r.data.posts || [])).finally(() => setLoading(false))

  // `load` is the manual refresh used after a mutation; it shows the spinner
  // again. The mount effect skips that, since loading already starts true and
  // setting it synchronously in an effect body just forces an extra render.
  const load = () => {
    setLoading(true)
    fetchPosts()
  }
  useEffect(() => { fetchPosts() }, [])

  const del = async (id) => {
    if (!confirm('Delete this post?')) return
    await api.delete(`/posts/${id}`)
    toast.success('Deleted.')
    load()
  }

  const toggleStatus = async (post) => {
    await api.put(`/posts/${post._id}`, { status: post.status === 'published' ? 'draft' : 'published' })
    load()
  }

  const saved = () => { setEditing(null); setCreating(false); load() }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-white font-semibold">Posts</h2>
        <button onClick={() => { setCreating(true); setEditing(null) }}
          className="flex items-center gap-2 px-4 py-2 bg-white text-black text-xs font-medium rounded-xl hover:bg-white/90 transition-colors">
          <Plus size={14} /> New Post
        </button>
      </div>

      {creating && <PostEditor onSave={saved} onCancel={() => setCreating(false)} />}
      {editing  && <PostEditor post={editing} onSave={saved} onCancel={() => setEditing(null)} />}

      {loading ? (
        <div className="space-y-3">
          {[0,1,2].map((i) => <div key={i} className="glass rounded-2xl h-16 animate-pulse" />)}
        </div>
      ) : posts.length === 0 ? (
        <p className="text-white/30 text-sm text-center py-12">No posts yet.</p>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <div key={post._id} className="glass rounded-2xl px-5 py-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-white text-sm font-medium truncate">{post.title}</p>
                <p className="text-white/35 text-xs mt-0.5">{formatDate(post.publishedAt || post.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${post.status === 'published' ? 'bg-white/15 text-white/80' : 'bg-white/06 text-white/35'}`}>
                  {post.status}
                </span>
                <button onClick={() => toggleStatus(post)} title="Toggle publish" className="text-white/40 hover:text-white p-1 transition-colors">
                  {post.status === 'published' ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
                <button onClick={() => { setEditing(post); setCreating(false) }} className="text-white/40 hover:text-white p-1 transition-colors">
                  <PenSquare size={14} />
                </button>
                <button onClick={() => del(post._id)} className="text-white/40 hover:text-red-400 p-1 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── tab: comments ── */
function CommentsTab() {
  const [comments, setComments] = useState([])
  const [loading, setLoading]   = useState(true)

  const load = () => {
    api.get('/comments').then((r) => setComments(r.data.comments || [])).finally(() => setLoading(false))
  }
  useEffect(load, [])

  const moderate = async (id, approved) => {
    await api.put(`/comments/${id}`, { approved })
    load()
  }
  const del = async (id) => {
    await api.delete(`/comments/${id}`)
    toast.success('Comment deleted.')
    load()
  }

  return (
    <div>
      <h2 className="text-white font-semibold mb-6">Comments</h2>
      {loading ? (
        <div className="space-y-3">{[0,1].map((i) => <div key={i} className="glass rounded-2xl h-20 animate-pulse" />)}</div>
      ) : comments.length === 0 ? (
        <p className="text-white/30 text-sm text-center py-12">No comments yet.</p>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <div key={c._id} className="glass rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4 mb-2">
                <div>
                  <p className="text-white text-sm font-medium">{c.name}</p>
                  <p className="text-white/35 text-xs">{c.email} · {formatDate(c.createdAt)}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!c.approved && (
                    <button onClick={() => moderate(c._id, true)} title="Approve"
                      className="text-white/40 hover:text-white p-1 transition-colors">
                      <CheckCircle size={14} />
                    </button>
                  )}
                  {c.approved && (
                    <button onClick={() => moderate(c._id, false)} title="Un-approve"
                      className="text-white/40 hover:text-white p-1 transition-colors">
                      <XCircle size={14} />
                    </button>
                  )}
                  <button onClick={() => del(c._id)} className="text-white/40 hover:text-red-400 p-1 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <p className="text-white/55 text-sm">{c.body}</p>
              <span className={`mt-2 inline-block text-[10px] px-2 py-0.5 rounded-full ${c.approved ? 'bg-white/12 text-white/70' : 'bg-white/04 text-white/30'}`}>
                {c.approved ? 'Approved' : 'Pending'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── project editor ── */
const emptyProject = () => ({
  name: '', slug: '', tagline: '', summary: '', description: '',
  screenshot: '', screenshotAlt: '', year: '', role: '',
  tech: '', liveUrl: '', githubUrl: '',
  deployStatus: 'live', publishStatus: 'draft', schemaType: 'WebApplication', appCategory: '',
  highlights: [{ value: '', label: '' }],
  sections: [{ heading: '', body: [''] }],
})

function ProjectEditor({ project, onSave, onCancel }) {
  const [form, setForm] = useState(() =>
    project
      ? {
          ...emptyProject(),
          ...project,
          tech: (project.tech || []).join(', '),
          highlights: project.highlights?.length ? project.highlights : [{ value: '', label: '' }],
          sections: project.sections?.length ? project.sections : [{ heading: '', body: [''] }],
        }
      : emptyProject()
  )
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const handleFileSelect = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    const body = new FormData()
    body.append('image', file)
    try {
      // api.js sets a global JSON Content-Type — override it here so the
      // browser sets the correct multipart boundary instead.
      const { data } = await api.post('/uploads/image', body, { headers: { 'Content-Type': 'multipart/form-data' } })
      setForm((f) => ({ ...f, screenshot: data.url }))
      toast.success('Image uploaded.')
    } catch {
      toast.error('Upload failed.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const updateHighlight = (i, key) => (e) =>
    setForm((f) => ({ ...f, highlights: f.highlights.map((h, idx) => (idx === i ? { ...h, [key]: e.target.value } : h)) }))
  const addHighlight = () => setForm((f) => ({ ...f, highlights: [...f.highlights, { value: '', label: '' }] }))
  const removeHighlight = (i) => setForm((f) => ({ ...f, highlights: f.highlights.filter((_, idx) => idx !== i) }))

  const updateSectionHeading = (si) => (e) =>
    setForm((f) => ({ ...f, sections: f.sections.map((s, idx) => (idx === si ? { ...s, heading: e.target.value } : s)) }))
  const updateParagraph = (si, pi) => (e) =>
    setForm((f) => ({
      ...f,
      sections: f.sections.map((s, idx) =>
        idx === si ? { ...s, body: s.body.map((p, pidx) => (pidx === pi ? e.target.value : p)) } : s
      ),
    }))
  const addParagraph = (si) =>
    setForm((f) => ({ ...f, sections: f.sections.map((s, idx) => (idx === si ? { ...s, body: [...s.body, ''] } : s)) }))
  const removeParagraph = (si, pi) =>
    setForm((f) => ({
      ...f,
      sections: f.sections.map((s, idx) => (idx === si ? { ...s, body: s.body.filter((_, pidx) => pidx !== pi) } : s)),
    }))
  const addSection = () => setForm((f) => ({ ...f, sections: [...f.sections, { heading: '', body: [''] }] }))
  const removeSection = (si) => setForm((f) => ({ ...f, sections: f.sections.filter((_, idx) => idx !== si) }))

  const save = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        ...form,
        tech: form.tech ? form.tech.split(',').map((t) => t.trim()).filter(Boolean) : [],
        slug: form.slug || form.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
        highlights: form.highlights.filter((h) => h.value || h.label),
        sections: form.sections
          .filter((s) => s.heading || s.body.some(Boolean))
          .map((s) => ({ ...s, body: s.body.filter(Boolean) })),
      }
      if (project?._id) {
        await api.put(`/projects/${project._id}`, payload)
        toast.success('Project updated.')
      } else {
        await api.post('/projects', payload)
        toast.success('Project created.')
      }
      onSave()
    } catch {
      toast.error('Save failed.')
    } finally {
      setLoading(false)
    }
  }

  const fieldCls = 'w-full bg-white/05 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-white/40 transition-colors'
  const selectCls = 'bg-white/05 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-white/40 transition-colors'
  const smallBtnCls = 'text-white/40 hover:text-white p-1 transition-colors'

  return (
    <motion.form
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      onSubmit={save}
      className="glass rounded-2xl p-7 space-y-5 mb-8"
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-white font-semibold">{project?._id ? 'Edit Project' : 'New Project'}</h3>
        <button type="button" onClick={onCancel} className="text-white/40 hover:text-white">
          <X size={16} />
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <input required placeholder="Name" value={form.name} onChange={set('name')} className={fieldCls} />
        <input placeholder="Slug (auto-generated if empty)" value={form.slug} onChange={set('slug')} className={fieldCls} />
      </div>
      <input required placeholder="Tagline" value={form.tagline} onChange={set('tagline')} className={fieldCls} />
      <textarea required rows={2} placeholder="Summary (shown on the project card)" value={form.summary} onChange={set('summary')} className={`${fieldCls} resize-y`} />
      <textarea required rows={2} placeholder="Description (meta description, ~155 chars)" value={form.description} onChange={set('description')} className={`${fieldCls} resize-y`} />

      {/* Screenshot */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileSelect} ref={fileInputRef} className="hidden" />
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}
            className="flex items-center gap-2 px-4 py-2 glass text-white text-xs font-medium rounded-xl hover:bg-white/10 disabled:opacity-50 transition-colors">
            <ImagePlus size={13} /> {uploading ? 'Uploading…' : 'Upload screenshot'}
          </button>
          {form.screenshot && (
            <img src={form.screenshot} alt="" className="h-12 aspect-video object-cover rounded-lg border border-white/10" />
          )}
        </div>
        <input placeholder="Or paste an image URL directly" value={form.screenshot} onChange={set('screenshot')} className={fieldCls} />
        <input required placeholder="Screenshot alt text" value={form.screenshotAlt} onChange={set('screenshotAlt')} className={fieldCls} />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <input placeholder="Year (e.g. 2026)" value={form.year} onChange={set('year')} className={fieldCls} />
        <input placeholder="Role" value={form.role} onChange={set('role')} className={fieldCls} />
      </div>
      <input placeholder="Tech stack (comma-separated)" value={form.tech} onChange={set('tech')} className={fieldCls} />
      <div className="grid sm:grid-cols-2 gap-4">
        <input placeholder="Live URL" value={form.liveUrl} onChange={set('liveUrl')} className={fieldCls} />
        <input placeholder="GitHub URL" value={form.githubUrl} onChange={set('githubUrl')} className={fieldCls} />
      </div>

      {/* Highlights */}
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-white/30">Highlights</p>
        {form.highlights.map((h, i) => (
          <div key={i} className="flex gap-2">
            <input placeholder="Value (e.g. 91.7%)" value={h.value} onChange={updateHighlight(i, 'value')} className={fieldCls} />
            <input placeholder="Label" value={h.label} onChange={updateHighlight(i, 'label')} className={fieldCls} />
            <button type="button" onClick={() => removeHighlight(i)} className={smallBtnCls}><X size={14} /></button>
          </div>
        ))}
        <button type="button" onClick={addHighlight} className="flex items-center gap-1.5 text-xs text-white/50 hover:text-white transition-colors">
          <Plus size={12} /> Add highlight
        </button>
      </div>

      {/* Sections (write-up body) */}
      <div className="space-y-3">
        <p className="text-xs uppercase tracking-widest text-white/30">Write-up sections</p>
        {form.sections.map((s, si) => (
          <div key={si} className="glass rounded-xl p-4 space-y-2">
            <div className="flex gap-2">
              <input placeholder="Section heading" value={s.heading} onChange={updateSectionHeading(si)} className={fieldCls} />
              <button type="button" onClick={() => removeSection(si)} className={`${smallBtnCls} hover:text-red-400`}><Trash2 size={14} /></button>
            </div>
            {s.body.map((para, pi) => (
              <div key={pi} className="flex gap-2">
                <textarea rows={3} placeholder="Paragraph" value={para} onChange={updateParagraph(si, pi)} className={`${fieldCls} resize-y`} />
                <button type="button" onClick={() => removeParagraph(si, pi)} className={smallBtnCls}><X size={14} /></button>
              </div>
            ))}
            <button type="button" onClick={() => addParagraph(si)} className="flex items-center gap-1.5 text-xs text-white/50 hover:text-white transition-colors">
              <Plus size={12} /> Add paragraph
            </button>
          </div>
        ))}
        <button type="button" onClick={addSection} className="flex items-center gap-1.5 text-xs text-white/50 hover:text-white transition-colors">
          <Plus size={12} /> Add section
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <select value={form.schemaType} onChange={set('schemaType')} className={selectCls} style={{ colorScheme: 'dark' }}>
          <option value="WebApplication" style={optionStyle}>WebApplication (has a live URL)</option>
          <option value="SoftwareSourceCode" style={optionStyle}>SoftwareSourceCode (no live URL)</option>
        </select>
        {form.schemaType === 'WebApplication' && (
          <input placeholder="App category (e.g. DeveloperApplication)" value={form.appCategory} onChange={set('appCategory')} className={fieldCls} />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select value={form.deployStatus} onChange={set('deployStatus')} className={selectCls} style={{ colorScheme: 'dark' }}>
          <option value="live" style={optionStyle}>Live</option>
          <option value="inactive" style={optionStyle}>Inactive</option>
          <option value="archived" style={optionStyle}>Archived</option>
        </select>
        <select value={form.publishStatus} onChange={set('publishStatus')} className={selectCls} style={{ colorScheme: 'dark' }}>
          <option value="draft" style={optionStyle}>Draft</option>
          <option value="published" style={optionStyle}>Published</option>
        </select>
        <button type="submit" disabled={loading}
          className="px-5 py-2.5 bg-white text-black text-sm font-semibold rounded-xl hover:bg-white/90 disabled:opacity-50 transition-colors">
          {loading ? 'Saving…' : 'Save'}
        </button>
      </div>
    </motion.form>
  )
}

/* ── tab: projects ── */
function ProjectsTab() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading]   = useState(true)
  const [editing, setEditing]   = useState(null)
  const [creating, setCreating] = useState(false)

  const fetchProjects = () =>
    api.get('/projects').then((r) => setProjects(r.data.projects || [])).finally(() => setLoading(false))

  const load = () => {
    setLoading(true)
    fetchProjects()
  }
  useEffect(() => { fetchProjects() }, [])

  const del = async (id) => {
    if (!confirm('Delete this project?')) return
    await api.delete(`/projects/${id}`)
    toast.success('Deleted.')
    load()
  }

  const toggleStatus = async (project) => {
    await api.put(`/projects/${project._id}`, { publishStatus: project.publishStatus === 'published' ? 'draft' : 'published' })
    load()
  }

  const reorder = async (project, direction) => {
    const { data } = await api.put(`/projects/${project._id}/reorder`, { direction })
    setProjects(data.projects || [])
  }

  const saved = () => { setEditing(null); setCreating(false); load() }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-white font-semibold">Projects</h2>
        <button onClick={() => { setCreating(true); setEditing(null) }}
          className="flex items-center gap-2 px-4 py-2 bg-white text-black text-xs font-medium rounded-xl hover:bg-white/90 transition-colors">
          <Plus size={14} /> New Project
        </button>
      </div>

      {creating && <ProjectEditor onSave={saved} onCancel={() => setCreating(false)} />}
      {editing  && <ProjectEditor project={editing} onSave={saved} onCancel={() => setEditing(null)} />}

      {loading ? (
        <div className="space-y-3">
          {[0,1,2].map((i) => <div key={i} className="glass rounded-2xl h-16 animate-pulse" />)}
        </div>
      ) : projects.length === 0 ? (
        <p className="text-white/30 text-sm text-center py-12">No projects yet.</p>
      ) : (
        <div className="space-y-3">
          {projects.map((project, i) => (
            <div key={project._id} className="glass rounded-2xl px-5 py-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-white text-sm font-medium truncate">{project.name}</p>
                <p className="text-white/35 text-xs mt-0.5 truncate">{project.tagline}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`text-[10px] px-2 py-0.5 rounded-full mr-1 ${project.publishStatus === 'published' ? 'bg-white/15 text-white/80' : 'bg-white/06 text-white/35'}`}>
                  {project.publishStatus}
                </span>
                <button onClick={() => reorder(project, 'up')} disabled={i === 0}
                  className="text-white/40 hover:text-white disabled:opacity-20 disabled:hover:text-white/40 p-1 transition-colors">
                  <ChevronUp size={14} />
                </button>
                <button onClick={() => reorder(project, 'down')} disabled={i === projects.length - 1}
                  className="text-white/40 hover:text-white disabled:opacity-20 disabled:hover:text-white/40 p-1 transition-colors">
                  <ChevronDown size={14} />
                </button>
                <button onClick={() => toggleStatus(project)} title="Toggle publish" className="text-white/40 hover:text-white p-1 transition-colors">
                  {project.publishStatus === 'published' ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
                <button onClick={() => { setEditing(project); setCreating(false) }} className="text-white/40 hover:text-white p-1 transition-colors">
                  <PenSquare size={14} />
                </button>
                <button onClick={() => del(project._id)} className="text-white/40 hover:text-red-400 p-1 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── main dashboard ── */
export default function AdminDashboard() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('posts')

  useEffect(() => {
    if (!localStorage.getItem('admin_token')) navigate('/admin/login')
  }, [navigate])

  const logout = () => {
    localStorage.removeItem('admin_token')
    navigate('/admin/login')
  }

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-white font-bold text-xl">Admin Dashboard</h1>
            <p className="text-white/35 text-xs mt-0.5">Portfolio backend</p>
          </div>
          <button onClick={logout}
            className="flex items-center gap-2 text-xs text-white/40 hover:text-white glass px-3 py-2 rounded-xl transition-colors">
            <LogOut size={13} /> Log out
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8">
          {[
            { id: 'posts',    label: 'Posts',    icon: FileText },
            { id: 'projects', label: 'Projects', icon: Briefcase },
            { id: 'comments', label: 'Comments', icon: MessageSquare },
          ].map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm transition-colors ${tab === id ? 'bg-white text-black font-medium' : 'glass text-white/50 hover:text-white'}`}>
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {tab === 'posts'    && <PostsTab />}
        {tab === 'projects' && <ProjectsTab />}
        {tab === 'comments' && <CommentsTab />}
      </div>
    </div>
  )
}
