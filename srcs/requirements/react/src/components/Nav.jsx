import React, { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'

const FLAGS = {
	es: { src: 'https://flagcdn.com/w20/es.png', label: 'ES' },
	en: { src: 'https://flagcdn.com/w20/gb.png', label: 'EN' },
	fr: { src: 'https://flagcdn.com/w20/fr.png', label: 'FR' }
}

export default function Nav() {
	const { isAuthenticated, user, logout } = useAuth()
	const navigate = useNavigate()
	const { lang, setLang, t } = useI18n()
	const [open, setOpen] = useState(false)
	const [menuOpen, setMenuOpen] = useState(false)
	const langRef = useRef()
	const navRef = useRef()

	useEffect(() => {
		function onDoc(e) {
			if (langRef.current && !langRef.current.contains(e.target)) setOpen(false)
			if (navRef.current && !navRef.current.contains(e.target)) setMenuOpen(false)
		}
		document.addEventListener('click', onDoc)
		return () => document.removeEventListener('click', onDoc)
	}, [])

	function choose(l) { setLang(l); localStorage.setItem('lang', l); setOpen(false); setMenuOpen(false) }

	return (
		<header className="nav" ref={navRef}>
			<div className="nav-left">
				{isAuthenticated && (
					<Link to="/profile" className="nav-user-avatar" style={{ display: 'flex', alignItems: 'center' }}>
						{user && user.picture && user.picture !== 'default_photo' ? (
							<img src={user.picture} alt={user.username} style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', boxShadow: '0 2px 12px rgba(0,0,0,0.18)' }} />
						) : (
							<div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--primary,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 18, boxShadow: '0 2px 12px rgba(0,0,0,0.18)', flexShrink: 0 }}>
								{user ? (user.username || '?')[0].toUpperCase() : '?'}
							</div>
						)}
					</Link>
				)}
			</div>
			<nav className={`links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation" onClick={() => setMenuOpen(false)}>
				{isAuthenticated ? (
					<>
						<Link to="/play">{t('common', 'play')}</Link>
						<Link to="/friends">{t('friends', 'title') || 'Amigos'}</Link>
						<Link to="/stats">{t('common', 'stats')}</Link>
						<Link to="/achievements">{t('gamification', 'achievements')}</Link>
					<Link to="/analytics">{t('common', 'analytics')}</Link>
					<Link to="/settings">{t('common', 'settings')}</Link>
						<button className="auth-btn" onClick={() => { logout(); navigate('/login') }}>{t('common', 'logout')}</button>
					</>
				) : (
					<>
						<Link to="/login">{t('common', 'login')}</Link>
						<Link to="/register">{t('common', 'register')}</Link>
					<button className="auth-btn google-login-btn" onClick={() => window.location.href = '/api/login_google'}>
							<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '8px' }}>
								<path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
								<path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
								<path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
								<path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
							</svg>
							Google
						</button>
					</>
				)}
			</nav>

				<div className="nav-controls">
					<div className="lang-select" ref={langRef}>
						<button aria-haspopup="true" aria-expanded={open} className={`lang-current ${open ? 'open' : ''}`} onClick={() => setOpen(s => !s)}>
							<img src={FLAGS[lang].src} alt={lang} width="20" height="14" />
						</button>
						<div className={`lang-menu ${open ? 'open' : ''}`} role="menu" aria-hidden={!open}>
							{Object.keys(FLAGS).map(k => (
								<button key={k} role="menuitem" className="lang-item" onClick={() => choose(k)}>
									<img src={FLAGS[k].src} alt={k} width="20" height="14" style={{ marginRight: 8 }} /> {FLAGS[k].label}
								</button>
							))}
						</div>
					</div>
					<button className={`menu-toggle ${menuOpen ? 'open' : ''}`} aria-expanded={menuOpen} aria-label="Toggle menu" onClick={() => setMenuOpen(s => !s)}>
						{menuOpen ? (
							<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
						) : (
							<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
						)}
					</button>
				</div>
		</header>
	)
}
