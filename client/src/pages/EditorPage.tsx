import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { io, Socket } from 'socket.io-client'
import api from '../services/api'
import { useAuthStore } from '../store/authStore'
import type { Collaborator, DocDetail } from '../types/auth'

// ── Types ─────────────────────────────────────────────────
interface ActiveUser {
  userId: string
  userName: string
}

const EditorPage = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()

  console.log('Document ID from URL:', id)

  // ── State ──────────────────────────────────────────────
  const [doc, setDoc] = useState<DocDetail | null>(null)
  const [content, setContent] = useState('')
  const [role, setRole] = useState<'owner' | 'collaborator'>('collaborator')
  const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  // ── Invite panel state ────────────────────────────────
  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteStatus, setInviteStatus] = useState('')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [collaborators, setCollaborators] = useState<Collaborator[]>([])

  // ── Refs ───────────────────────────────────────────────
  const socketRef = useRef<Socket | null>(null)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // prevent echo: don't re-emit changes that came FROM the server
  const isRemoteChange = useRef(false)

  // ── Load Document ──────────────────────────────────────
  useEffect(() => {
    const loadDoc = async () => {
      try {
        const res = await api.get(`/docs/${id}`)
        const fetchedDoc = res.data.document
        setDoc(fetchedDoc)
        setContent(fetchedDoc.content)
        setRole(res.data.role) // 'owner' or 'collaborator'
        setCollaborators(fetchedDoc.collaborators) // who has access
      } catch(err: any) {
        if (err.response?.status === 403) {
          setError('You do not have access to this document')
        } else {
          setError('Failed to load document')
        }
      } finally {
        setIsLoading(false)
      }
    }

    loadDoc()
  }, [id])

  // ── Setup Socket.io ────────────────────────────────────
  useEffect(() => {
    if (!doc || !user) return

    // Connect to socket server
    const socket = io('http://localhost:7551', {
      withCredentials: true,
    })
    socketRef.current = socket

    // Join this document's unique room
    socket.emit('join-room', {
      roomId: doc.roomId,
      userId: user.id,
      userName: user.name,
    })

    // ── Listen: someone else made a text change ──────────
    socket.on('text-update', ({ content: newContent }) => {
      // mark as remote so we don't emit it back
      isRemoteChange.current = true
      setContent(newContent)
    })

    // ── Listen: active users in this room ────────────────
    socket.on('active-users', (users: ActiveUser[]) => {
      // filter out current user from the list
      setActiveUsers(users.filter(u => u.userId !== user.id))
    })

    // ── Listen: document was saved ───────────────────────
    socket.on('document-saved', () => {
      setIsSaving(false)
      setLastSaved(new Date().toLocaleTimeString())
    })

    // Cleanup on unmount — leave room and disconnect
    return () => {
      socket.disconnect()
    }
  }, [doc, user])

  // ── Handle Text Changes ────────────────────────────────
  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value
    setContent(newContent)

    // If this change came from the server (another user), don't emit it back
    if (isRemoteChange.current) {
      isRemoteChange.current = false
      return
    }

    // Emit change to all other users in the room
    socketRef.current?.emit('text-change', {
      roomId: doc?.roomId,
      content: newContent,
      userId: user?.id,
    })

    // ── Auto-save (debounced) ─────────────────────────────
    // Wait 2 seconds after user stops typing before saving
    // This prevents saving on every single keystroke
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    setIsSaving(true)

    saveTimerRef.current = setTimeout(() => {
      socketRef.current?.emit('save-document', {
        roomId: doc?.roomId,
        content: newContent,
      })
    }, 2000)   // save 2s after last keystroke

  }, [doc, user])

  // ── Manual Save (Ctrl+S) ───────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()   // prevent browser save dialog
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
        setIsSaving(true)
        socketRef.current?.emit('save-document', {
          roomId: doc?.roomId,
          content,
        })
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [content, doc])

  // ── Invite Collaborator ────────────────────────────────
  const handleInvite =async() => {
    if(!inviteEmail.trim()) return
    setInviteLoading(true)
    setInviteStatus('')

    try {
      const res = await api.post(`/docs/${id}/invite`, {email: inviteEmail})
      // Update local collaborators list immediately
      setCollaborators(res.data.document.collaborators)
      setInviteEmail('')
      setInviteStatus(`✅ ${res.data.message}`)
    } catch (error: any) {
      setInviteStatus(`❌ ${error.response?.data?.message || 'Invite failed'}`)
    } finally{
      setInviteLoading(false)
    }
  }

  // ── Remove Collaborator ────────────────────────────────
  const handleRemove = async(collaboratorId: string) => {
    try {
      const res = await api.delete(`/docs/${id}/collaborator/${collaboratorId}`)
      setCollaborators(res.data.document.collaborators)
    } catch (error: any) {
      setInviteStatus(`❌ ${error.response?.data?.message || 'Remove failed'}`)
    }
  }

  // ── Loading / Error States ─────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <p className="text-gray-400">Loading document...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="text-blue-400 hover:text-blue-300"
          >
            ← Back to Home
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">

      {/* ── Toolbar ── */}
      <div className="border-b border-gray-800 px-6 py-3 flex items-center
                      justify-between bg-gray-900">

        {/* Left — back + title + role badge */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="text-gray-400 hover:text-white transition-colors"
          >
            ←
          </button>
          <h1 className="text-white font-medium">{doc?.title}</h1>

          {/* Role badge — shows if you're owner or collaborator */}
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium
            ${role === 'owner'
              ? 'bg-blue-600/20 text-blue-400'
              : 'bg-gray-700 text-gray-400'
            }`}>
            {role === 'owner' ? '👑 Owner' : '✏️ Collaborator'}
          </span>
        </div>

        {/* Middle — active users (who is editing RIGHT NOW) */}
        <div className="flex items-center gap-2">
          <div
            title={`${user?.name} (you)`}
            className="w-8 h-8 rounded-full bg-blue-600 flex items-center
                       justify-center text-white text-xs font-bold"
          >
            {user?.name?.[0]?.toUpperCase()}
          </div>

          {activeUsers.map((u, i) => (
            <div
              key={i}
              title={u.userName}
              className="w-8 h-8 rounded-full bg-green-600 flex items-center
                         justify-center text-white text-xs font-bold"
            >
              {u.userName?.[0]?.toUpperCase()}
            </div>
          ))}

          {activeUsers.length > 0 && (
            <span className="text-gray-400 text-xs ml-1">
              +{activeUsers.length} editing
            </span>
          )}
        </div>

        {/* Right — invite button + save status */}
        <div className="flex items-center gap-4">

          {/* Only owner sees invite button */}
          {role === 'owner' && (
            <button
              onClick={() => setShowInvite(!showInvite)}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white
                         text-xs font-medium rounded-lg transition-colors"
            >
              👥 Invite
            </button>
          )}

          <div className="text-xs text-gray-400">
            {isSaving
              ? '💾 Saving...'
              : lastSaved
              ? `✅ Saved at ${lastSaved}`
              : 'Ctrl+S to save'
            }
          </div>
        </div>
      </div>

      {/* ── Main Layout ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Editor ── */}
        <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full px-6 py-8">
          <div className="text-gray-600 text-xs mb-3">
            {content.split(/\s+/).filter(Boolean).length} words ·{' '}
            {content.length} characters
          </div>

          <textarea
            value={content}
            onChange={handleChange}
            placeholder="Start typing... changes sync to all collaborators in real-time"
            className="flex-1 w-full bg-gray-900 border border-gray-800
                       rounded-xl p-6 text-gray-100 text-base leading-relaxed
                       resize-none focus:outline-none focus:border-blue-500/50
                       placeholder-gray-700 font-mono min-h-[600px]"
            spellCheck
          />
        </div>

        {/* ── Invite Panel — slides in from right ── */}
        {showInvite && role === 'owner' && (
          <div className="w-80 border-l border-gray-800 bg-gray-900 p-6 flex flex-col gap-5">

            <div className="flex items-center justify-between">
              <h2 className="text-white font-semibold">Manage Access</h2>
              <button
                onClick={() => setShowInvite(false)}
                className="text-gray-500 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            {/* ── Invite by Email ── */}
            <div>
              <label className="block text-gray-400 text-xs mb-2">
                Invite by email
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => {
                    setInviteEmail(e.target.value)
                    setInviteStatus('')
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleInvite()}
                  placeholder="user@example.com"
                  className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700
                             rounded-lg text-white text-sm placeholder-gray-500
                             focus:outline-none focus:border-blue-500"
                />
                <button
                  onClick={handleInvite}
                  disabled={inviteLoading || !inviteEmail.trim()}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-500
                             disabled:bg-blue-600/40 text-white text-sm
                             rounded-lg transition-colors"
                >
                  {inviteLoading ? '...' : 'Add'}
                </button>
              </div>

              {/* Status message */}
              {inviteStatus && (
                <p className="text-xs mt-2 text-gray-400">{inviteStatus}</p>
              )}
            </div>

            {/* ── Owner ── */}
            <div>
              <p className="text-gray-500 text-xs mb-2 uppercase tracking-wider">
                Owner
              </p>
              <div className="flex items-center gap-3 px-3 py-2 bg-gray-800 rounded-lg">
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center
                                justify-center text-white text-xs font-bold">
                  {doc?.owner?.name?.[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="text-white text-sm font-medium">{doc?.owner?.name}</p>
                  <p className="text-gray-500 text-xs">{doc?.owner?.email}</p>
                </div>
                <span className="ml-auto text-blue-400 text-xs">👑</span>
              </div>
            </div>

            {/* ── Collaborators list ── */}
            <div className="flex-1">
              <p className="text-gray-500 text-xs mb-2 uppercase tracking-wider">
                Collaborators ({collaborators.length})
              </p>

              {collaborators.length === 0 ? (
                <p className="text-gray-600 text-sm">
                  No collaborators yet. Invite someone above.
                </p>
              ) : (
                <div className="space-y-2">
                  {collaborators.map((c) => (
                    <div
                      key={c._id}
                      className="flex items-center gap-3 px-3 py-2
                                 bg-gray-800 rounded-lg group"
                    >
                      <div className="w-8 h-8 rounded-full bg-green-600 flex items-center
                                      justify-center text-white text-xs font-bold">
                        {c.name?.[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">
                          {c.name}
                        </p>
                        <p className="text-gray-500 text-xs truncate">{c.email}</p>
                      </div>

                      {/* Remove button — only owner sees it */}
                      <button
                        onClick={() => handleRemove(c._id)}
                        className="opacity-0 group-hover:opacity-100 text-gray-500
                                   hover:text-red-400 text-xs transition-all"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default EditorPage