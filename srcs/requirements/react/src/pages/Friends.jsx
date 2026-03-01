import React, { useEffect, useRef, useState, useCallback } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'

// ─── helpers ──────────────────────────────────────────────────────────────────

// ─── sub-components ───────────────────────────────────────────────────────────

function Avatar({ user, size = 40 }) {
  const [err, setErr] = useState(false)
  const src = (!err && user?.picture && user.picture !== 'default_photo') ? user.picture : null
  const letter = (user?.username || '?')[0].toUpperCase()
  return src ? (
    <img src={src} alt={user.username} onError={() => setErr(true)}
      style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
  ) : (
    <div className="friend-avatar-letter" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {letter}
    </div>
  )
}

function OnlineDot({ online }) {
  return <span className={`friend-online-dot ${online ? 'fn-online' : 'fn-offline'}`} title={online ? 'Online' : 'Offline'} />
}

function FriendCard({ friend, onRemove, tr }) {
  const [removing, setRemoving] = useState(false)
  async function handleRemove() {
    if (removing) return
    setRemoving(true)
    await onRemove(friend.username)
    setRemoving(false)
  }
  return (
    <li className="friend-card">
      <div className="friend-card-left">
        <div className="friend-avatar-wrap">
          <Avatar user={friend} size={44} />
          <OnlineDot online={friend.online} />
        </div>
        <div className="friend-card-info">
          <span className="friend-card-name">{friend.username}</span>
          <span className="friend-card-score">🏆 {tr('best_score')}: <strong>{friend.best_score ?? 0}</strong></span>
        </div>
      </div>
      <button className="friend-remove-btn" onClick={handleRemove} disabled={removing} title={tr('remove')}>
        {removing ? '…' : '×'}
      </button>
    </li>
  )
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function Friends() {
  const { isAuthenticated, authLoading, authFetch } = useAuth()
  const { t, lang } = useI18n()

  const [friends, setFriends]     = useState([])
  const [query, setQuery]         = useState('')
  const [suggestions, setSuggs]   = useState([])
  const [loadingFriends, setLoadingFriends] = useState(false)
  const [addingUser, setAddingUser]         = useState(null)
  const [error, setError]         = useState(null)
  const [success, setSuccess]     = useState(null)
  const [suggOpen, setSuggOpen]   = useState(false)

  const searchRef   = useRef()
  const suggTimeout = useRef()
  const tr = useCallback((key) => t('friends', key), [t, lang])

  useEffect(() => { if (isAuthenticated) fetchFriends() }, [isAuthenticated])

  async function fetchFriends() {
    setLoadingFriends(true)
    try {
      const res = await authFetch('/api/friends')
      if (!res) return
      if (!res.ok) throw new Error(await res.text())
      const data = await res.json()
      setFriends(data.friends || [])
    } catch (e) { setError(e.message) }
    finally { setLoadingFriends(false) }
  }

  function handleQueryChange(e) {
    const val = e.target.value
    setQuery(val)
    clearTimeout(suggTimeout.current)
    if (!val.trim()) { setSuggs([]); setSuggOpen(false); return }
    suggTimeout.current = setTimeout(() => doSearch(val.trim()), 150)
  }

  async function doSearch(q) {
    try {
      const res = await authFetch(`/api/users/search?q=${encodeURIComponent(q)}`)
      if (!res.ok) return
      const data = await res.json()
      // Filtrar en frontend por si el backend no lo hace
      let users = data.users || []
      // No mostrarme ni amigos
      const myUsername = (typeof window !== 'undefined' && localStorage.getItem('auth_user')) ? JSON.parse(localStorage.getItem('auth_user')).username : null
      const friendUsernames = friends.map(f => f.username)
      users = users.filter(u => u.username !== myUsername && !friendUsernames.includes(u.username))
      setSuggs(users)
      setSuggOpen(true)
    } catch {}
  }

  useEffect(() => {
    function handler(e) { if (searchRef.current && !searchRef.current.contains(e.target)) setSuggOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  async function addFriend(username) {
    setAddingUser(username); setError(null); setSuccess(null)
    setSuggOpen(false); setQuery(''); setSuggs([])
    try {
      const res = await authFetch('/api/friends', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username })
      })
      if (!res) return
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || data.msg || tr('add_error'))
      if (data.friend) {
        setFriends(s => s.some(f => f.id === data.friend.id) ? s : [data.friend, ...s])
      } else fetchFriends()
      setSuccess(`${tr('added_ok')} ${username}`)
      setTimeout(() => setSuccess(null), 3000)
    } catch (e) { setError(e.message) }
    finally { setAddingUser(null) }
  }

  async function removeFriend(username) {
    try {
      const res = await authFetch(`/api/friends/${encodeURIComponent(username)}`, { method: 'DELETE' })
      if (!res) return
      if (res.ok) {
        setFriends(s => s.filter(f => f.username !== username))
      } else {
        // Si falla la eliminación, refrescar la lista desde el servidor
        await fetchFriends()
      }
    } catch {
      await fetchFriends()
    }
  }

  if (authLoading) return null
  if (!isAuthenticated) return <Navigate to="/login" replace />

  const online  = friends.filter(f => f.online)
  const offline = friends.filter(f => !f.online)

  return (
    <div className="friends-page">

      {/* header */}
      <div className="friends-header">
        <h2 className="friends-title">{tr('title')}</h2>
        <span className="friends-count-badge">
          {friends.length} {friends.length === 1 ? tr('friend_singular') : tr('friend_plural')}
        </span>
      </div>

      {/* search */}
      <div className="friends-search-wrap" ref={searchRef}>
        <form onSubmit={e => { e.preventDefault(); if (query.trim()) addFriend(query.trim()) }} className="friends-search-form">
          <div className="friends-search-inner">
            <svg className="friends-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              className="friends-search-input"
              placeholder={tr('search_placeholder')}
              value={query}
              onChange={handleQueryChange}
              autoComplete="off"
            />
            <button type="submit" className="btn-primary friends-add-btn" disabled={!query.trim() || !!addingUser}>
              {addingUser ? '…' : tr('add')}
            </button>
          </div>

          {suggOpen && suggestions.length > 0 && (
            <ul className="friends-suggestions">
              {suggestions.map(u => (
                <li key={u.id} className="friends-suggestion-item" onMouseDown={() => addFriend(u.username)}>
                  <Avatar user={u} size={28} />
                  <span className="sugg-name">{u.username}</span>
                  <span className="sugg-hint">{tr('add')}</span>
                </li>
              ))}
            </ul>
          )}
        </form>
      </div>

      {/* feedback */}
      {error   && <div className="friends-feedback friends-feedback-error">{error}</div>}
      {success && <div className="friends-feedback friends-feedback-success">{success}</div>}

      {/* list */}
      {loadingFriends ? (
        <div className="friends-loading"><div className="friends-spinner"/></div>
      ) : friends.length === 0 ? (
        <div className="friends-empty">
          <div className="friends-empty-icon">👥</div>
          <p>{tr('no_friends')}</p>
        </div>
      ) : (
        <>
          {online.length > 0 && (
            <section className="friends-section">
              <h3 className="friends-section-title">
                <span className="friends-section-dot fn-online"/> {tr('online')} — {online.length}
              </h3>
              <ul className="friends-list">
                {online.map(f => <FriendCard key={f.id ?? f.username} friend={f} onRemove={removeFriend} tr={tr}/>)}
              </ul>
            </section>
          )}
          {offline.length > 0 && (
            <section className="friends-section">
              <h3 className="friends-section-title">
                <span className="friends-section-dot fn-offline"/> {tr('offline')} — {offline.length}
              </h3>
              <ul className="friends-list">
                {offline.map(f => <FriendCard key={f.id ?? f.username} friend={f} onRemove={removeFriend} tr={tr}/>)}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
