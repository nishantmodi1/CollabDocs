import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import type { Doc } from '../types/auth'
import { useAuthStore } from '../store/authStore'

const HomePage = () => {
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const [docs, setDocs] = useState<Doc[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(false)

  // ── Fetch Documents on Mount ─────────────────────────
  useEffect(() => {
    fetchDocuments()
  }, [])

  const fetchDocuments = async () => {
    try {
      setIsLoading(true)
      const res = await api.get('/docs')
      setDocs(res.data.documents)
    } catch {
      setError('Failed to load documents')
    } finally {
      setIsLoading(false)
    }
  }

  // ── Upload Handler ────────────────────────────────────
  const handleUpload = async (file: File) => {
    // only allow .doc and .docx
    if (!file.name.match(/\.(doc|docx)$/)) {
      setError('Only .doc and .docx files are allowed')
      return
    }

    const formData = new FormData()
    formData.append('file', file)   // 'file' must match multer field name

    try {
      setIsUploading(true)
      setError('')
      const res = await api.post('/docs/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      // add new doc to top of list
      const newDoc = res.data.document
      setDocs(prev => [newDoc, ...prev])

      // navigate to editor immediately after upload
      navigate(`/editor/${newDoc.id}`)

    } catch (err: any) {
      setError(err.response?.data?.message || 'Upload failed')
    } finally {
      setIsUploading(false)
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleUpload(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleUpload(file)
  }

  const handleDelete = async (docId: string, e: React.MouseEvent) => {
    e.stopPropagation()   // prevent card click
    if (!confirm('Delete this document?')) return

    try {
      await api.delete(`/docs/${docId}`)
      setDocs(prev => prev.filter(d => d._id !== docId))
    } catch {
      setError('Failed to delete document')
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric'
    })

  // ── Loading State ─────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <p className="text-gray-400">Loading documents...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-950">

      {/* ── Navbar ── */}
      <nav className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <h1 className="text-white font-bold text-xl">CollabDocs</h1>
        <div className="flex items-center gap-4">
          <span className="text-gray-400 text-sm">
            👋 {user?.name}
          </span>
          <button
            onClick={() => navigate('/profile')}
            className="text-sm text-blue-400 hover:text-blue-300"
          >
            Profile
          </button>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">

        {/* ── Header ── */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white">My Documents</h2>
            <p className="text-gray-400 text-sm mt-1">
              {docs.length} document{docs.length !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Upload button — always visible when docs exist */}
          {docs.length > 0 && (
            <label className="cursor-pointer px-4 py-2 bg-blue-600 hover:bg-blue-500
                              text-white text-sm font-medium rounded-lg transition-colors">
              {isUploading ? 'Uploading...' : '+ Upload Doc'}
              <input
                type="file"
                accept=".doc,.docx"
                className="hidden"
                onChange={handleFileInput}
                disabled={isUploading}
              />
            </label>
          )}
        </div>

        {/* ── Error ── */}
        {error && (
          <div className="mb-6 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* ── Empty State — no documents ── */}
        {docs.length === 0 ? (
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`
              flex flex-col items-center justify-center
              border-2 border-dashed rounded-2xl
              py-24 px-8 text-center transition-colors
              ${dragOver
                ? 'border-blue-500 bg-blue-500/5'
                : 'border-gray-700 hover:border-gray-600'
              }
            `}
          >
            {/* Icon */}
            <div className="w-16 h-16 bg-gray-800 rounded-2xl flex items-center
                            justify-center text-3xl mb-4">
              📄
            </div>

            <h3 className="text-white text-xl font-semibold mb-2">
              No documents yet
            </h3>
            <p className="text-gray-400 text-sm mb-6 max-w-sm">
              Upload a .doc or .docx file to start collaborating
              with your team in real-time
            </p>

            {/* Upload button */}
            <label className="cursor-pointer px-6 py-3 bg-blue-600 hover:bg-blue-500
                              text-white font-medium rounded-lg transition-colors">
              {isUploading ? 'Uploading...' : 'Upload Document'}
              <input
                type="file"
                accept=".doc,.docx"
                className="hidden"
                onChange={handleFileInput}
                disabled={isUploading}
              />
            </label>

            <p className="text-gray-600 text-xs mt-4">
              or drag and drop a file here
            </p>
          </div>

        ) : (

          /* ── Document Cards Grid ── */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

            {docs.map((doc) => (
              <div
                key={doc._id}
                onClick={() => navigate(`/editor/${doc._id}`)}
                className="bg-gray-900 border border-gray-800 hover:border-gray-600
                           rounded-xl p-5 cursor-pointer transition-all
                           hover:bg-gray-800/50 group"
              >
                {/* Doc icon + title */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600/20 rounded-lg flex
                                    items-center justify-center text-lg">
                      📝
                    </div>
                    <div>
                      <h3 className="text-white font-medium text-sm leading-tight
                                     line-clamp-1">
                        {doc.title}
                      </h3>
                      <p className="text-gray-500 text-xs mt-0.5">
                        {formatSize(doc.fileSize)}
                      </p>
                    </div>
                  </div>

                  {/* Delete button — visible on hover */}
                  <button
                    onClick={(e) => handleDelete(doc._id, e)}
                    className="opacity-0 group-hover:opacity-100 text-gray-600
                               hover:text-red-400 transition-all text-lg"
                  >
                    🗑️
                  </button>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 text-xs">
                    {formatDate(doc.updatedAt)}
                  </span>
                  <span className="text-blue-400 text-xs font-medium opacity-0
                                   group-hover:opacity-100 transition-opacity">
                    Open →
                  </span>
                </div>
              </div>
            ))}

            {/* ── Add New Card ── */}
            <label className="cursor-pointer border-2 border-dashed border-gray-700
                               hover:border-gray-500 rounded-xl p-5 flex flex-col
                               items-center justify-center gap-2 transition-colors
                               min-h-[120px] group">
              <span className="text-2xl group-hover:scale-110 transition-transform">
                ➕
              </span>
              <span className="text-gray-500 text-sm group-hover:text-gray-400">
                Upload New
              </span>
              <input
                type="file"
                accept=".doc,.docx"
                className="hidden"
                onChange={handleFileInput}
                disabled={isUploading}
              />
            </label>

          </div>
        )}
      </div>
    </div>
  )
}

export default HomePage