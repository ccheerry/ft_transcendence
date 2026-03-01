import React, { useState, useRef, useEffect } from 'react'
import { useI18n } from '../i18n'
import { useAuth } from '../auth'

const BOT_AVATAR = '/game/assistant.png'

export default function Assistant(){
	const [open, setOpen] = useState(false)
	const [text, setText] = useState('')
	const [messages, setMessages] = useState([])
	const [sending, setSending] = useState(false)
	const { t } = useI18n()
	const { user } = useAuth()
	const bodyRef = useRef(null)

	useEffect(()=>{
		if(bodyRef.current){
			bodyRef.current.scrollTop = bodyRef.current.scrollHeight
		}
	},[messages, open])

async function send(){
		const trimmed = text.trim()
		if(!trimmed || sending) return
		setMessages(m=>[...m, {from:'user', text:trimmed}])
		setText('')
		setOpen(true)
		setSending(true)

		setMessages(m=>[...m, {from:'bot', text:''}])

		try {
			const response = await fetch("/api/ai_agent", {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ message: trimmed }),
			})

			if(!response.ok){
				setMessages(m=>{
					const copy = [...m]
					copy[copy.length - 1] = {from:'bot', text:'Error del servidor'}
					return copy
				})
				return
			}

			const reader = response.body.getReader()
			const decoder = new TextDecoder()

			while(true){
				const { done, value } = await reader.read()
				if(done) break
				const chunk = decoder.decode(value, { stream: true })
				setMessages(m=>{
					const copy = [...m]
					copy[copy.length - 1] = {
						from:'bot',
						text: copy[copy.length - 1].text + chunk
					}
					return copy
				})
			}
		} catch {
			setMessages(m=>{
				const copy = [...m]
				copy[copy.length - 1] = {from:'bot', text:'Error de conexión'}
				return copy
			})
		} finally {
			setSending(false)
		}
	}

	return (
		<div>
			<div className={`assistant-panel ${open ? 'open' : ''}`} aria-hidden={!open} id="assistant">
				<div className="assistant-header">
					<div className="assistant-title">
						{BOT_AVATAR
							? <img className="assistant-avatar" src={BOT_AVATAR} alt="" style={{ objectFit: 'cover' }} />
							: <div className="assistant-avatar" aria-hidden />
						}
						<div>
							<div className="name">{t('assistant','title')}</div>
						</div>
					</div>
					<button aria-label="cerrar" title={t('assistant','title')} className="assistant-close" onClick={()=>setOpen(false)}>
						<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
							<path d="M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
							<path d="M6 18L18 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
						</svg>
					</button>
				</div>
				<div className="assistant-body" ref={bodyRef}>
					{messages.length === 0 ? (
						<div className="assistant-empty">{t('assistant',)}</div>
					) : (
						<div className="assistant-messages">
							{messages.map((m, idx)=> {
								const isUser = m.from === 'user'
								const userPic = user?.picture && user.picture !== 'default_photo' ? user.picture : null
								const avatarSrc = isUser ? userPic : BOT_AVATAR
								const initial = user?.username ? user.username.charAt(0).toUpperCase() : '?'
								const avatar = avatarSrc
									? <img className="msg-avatar" src={avatarSrc} alt="" />
									: isUser
										? <div className="msg-avatar-initial">{initial}</div>
										: <div className="msg-avatar-fallback" />
								return (
									<div key={idx} className={`assistant-message ${isUser ? 'user' : 'bot'}`}>
										{!isUser && avatar}
										<div className="bubble">{m.text}</div>
										{isUser && avatar}
									</div>
								)
							})}
						</div>
					)}
				</div>
				<div className="assistant-input">
					<input placeholder={t('assistant','placeholder')} value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter') send() }} disabled={sending} />
					<button onClick={send} className="btn-primary" disabled={sending}>{t('assistant','send')}</button>
				</div>
			</div>

			{user ? (
				<button className={`assistant-toggle ${open ? 'open' : ''}`} aria-expanded={open} aria-controls="assistant" onClick={()=>setOpen(s=>!s)}>
					💬
				</button>
			) : null}
		</div>
	)
}
