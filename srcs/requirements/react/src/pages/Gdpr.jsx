import React, { useState } from 'react'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'

// ─── Status Banner ────────────────────────────────────────────────────────────

function Banner({ status }) {
	if (!status) return null
	const ok = status.type === 'success'
	return (
		<div style={{
			marginTop:    '1rem',
			padding:      '0.9rem 1rem',
			borderRadius:  8,
			background:   ok ? 'rgba(52,211,153,0.08)' : 'rgba(248,113,113,0.08)',
			border:       `1px solid ${ok ? 'rgba(52,211,153,0.25)' : 'rgba(248,113,113,0.3)'}`,
			color:        ok ? '#6ee7b7' : '#fca5a5',
			fontSize:     '0.87rem',
			lineHeight:   1.6
		}}>
			{ok ? (
				<>
					<p>✅ {status.message}</p>
					{status.email && (
						<p style={{ marginTop: '0.3rem', opacity: 0.85 }}>
							📧 {status.emailLabel}: <strong>{status.email}</strong>
						</p>
					)}
					{status.expires_at && (
						<p style={{ marginTop: '0.15rem', opacity: 0.6, fontSize: '0.8rem' }}>
							⏰ {status.expiresLabel}: {new Date(status.expires_at).toLocaleString()}
						</p>
					)}
				</>
			) : (
				<p>⚠ {status.message}</p>
			)}
		</div>
	)
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function Gdpr() {
	const { t } = useI18n()
	const { isAuthenticated, authFetch } = useAuth()

	// Export state
	const [exportFormat,  setExportFormat]  = useState('json')
	const [exportStatus,  setExportStatus]  = useState(null)
	const [exportLoading, setExportLoading] = useState(false)

	// Deletion state
	const [deletePassword, setDeletePassword] = useState('')
	const [deleteStatus,   setDeleteStatus]   = useState(null)
	const [deleteLoading,  setDeleteLoading]  = useState(false)
	const [showDeleteForm, setShowDeleteForm] = useState(false)
	const [showPassword,   setShowPassword]   = useState(false)

	// ── Handlers ──────────────────────────────────────────────────────────────

	async function requestExport() {
		setExportLoading(true)
		setExportStatus(null)
		try {
			const res = await authFetch(`/api/gdpr/export/${exportFormat}`, { noAutoLogout: true })
			if (!res) return
			const json = await res.json()
			if (!res.ok) throw new Error(json.detail || `HTTP ${res.status}`)
			setExportStatus({
				type:         'success',
				message:      json.message_key ? t('gdpr', json.message_key) : json.message,
				email:         json.email,
				expires_at:    json.expires_at,
				emailLabel:    t('gdpr', 'emailSentTo'),
				expiresLabel:  t('gdpr', 'expires')
			})
		} catch (e) {
			setExportStatus({ type: 'error', message: e.message })
		} finally {
			setExportLoading(false)
		}
	}

	async function requestDeletion() {
		setDeleteLoading(true)
		setDeleteStatus(null)
		try {
			const res = await authFetch('/api/gdpr/request-deletion', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ password: deletePassword }),
				noAutoLogout: true
			})
			if (!res) return
			const json = await res.json()
			if (!res.ok) throw new Error(json.detail || `HTTP ${res.status}`)
			setDeleteStatus({
				type:         'success',
				message:      json.message_key ? t('gdpr', json.message_key) : json.message,
				email:         json.email,
				expires_at:    json.expires_at,
				emailLabel:    t('gdpr', 'emailSentTo'),
				expiresLabel:  t('gdpr', 'expires')
			})
			setShowDeleteForm(false)
			setDeletePassword('')
		} catch (e) {
			const rawMsg = e.message
			const translatedMsg = rawMsg === 'Incorrect password'
				? t('gdpr', 'incorrectPassword')
				: rawMsg
			setDeleteStatus({ type: 'error', message: translatedMsg })
		} finally {
			setDeleteLoading(false)
		}
	}

	function cancelDelete() {
		setShowDeleteForm(false)
		setDeletePassword('')
		setDeleteStatus(null)
	}

	// ── Guard ──────────────────────────────────────────────────────────────────

	if (!isAuthenticated) {
		return (
			<div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
				<p>{t('gdpr', 'loginRequired')}</p>
			</div>
		)
	}

	// ── Render ─────────────────────────────────────────────────────────────────

	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: 640, margin: '0 auto' }}>
			<h2 style={{ marginBottom: 0 }}>{t('gdpr', 'title')}</h2>
			<p style={{ color: 'var(--muted)', fontSize: '0.88rem', marginTop: 0 }}>
				{t('gdpr', 'subtitle')}
			</p>

			{/* ── EXPORT SECTION ────────────────────────────────────────────────── */}
			<div className="card">
				<h3 style={{ marginBottom: '0.5rem' }}>{t('gdpr', 'exportTitle')}</h3>
				<p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: '1.1rem' }}>
					{t('gdpr', 'exportDesc')}
				</p>

				<div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
					<div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
						<label style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
							{t('gdpr', 'format')}
						</label>
						<select
							value={exportFormat}
							onChange={e => setExportFormat(e.target.value)}
							style={{ width: 'auto', minWidth: 100 }}
						>
							<option value="json">JSON</option>
							<option value="csv">CSV</option>
						</select>
					</div>

					<button
						className="btn-primary"
						style={{ alignSelf: 'flex-end' }}
						onClick={requestExport}
						disabled={exportLoading}
					>
						{exportLoading ? t('gdpr', 'sending') : t('gdpr', 'exportBtn')}
					</button>
				</div>

				<Banner status={exportStatus} />
			</div>

			{/* ── DELETE SECTION ────────────────────────────────────────────────── */}
			<div className="card" style={{ border: '1px solid rgba(248,113,113,0.15)' }}>
				<h3 style={{ marginBottom: '0.5rem', color: '#f87171' }}>
					{t('gdpr', 'deleteTitle')}
				</h3>
				<p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: '1.1rem' }}>
					{t('gdpr', 'deleteDesc')}
				</p>

				{/* Initial trigger button */}
				{!showDeleteForm && (
					<button
						onClick={() => setShowDeleteForm(true)}
						style={{
							padding:      '0.55rem 1.1rem',
							borderRadius:  8,
							background:   'rgba(248,113,113,0.08)',
							border:       '1px solid rgba(248,113,113,0.3)',
							color:        '#f87171',
							cursor:       'pointer',
							fontWeight:    500,
							fontSize:     '0.88rem',
							transition:   'background 0.15s'
						}}
					>
						{t('gdpr', 'deleteRequestBtn')}
					</button>
				)}

				{/* Confirmation form */}
				{showDeleteForm && (
					<div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
						{/* Warning banner */}
						<div style={{
							padding:      '0.8rem 1rem',
							borderRadius:  8,
							background:   'rgba(248,113,113,0.06)',
							border:       '1px solid rgba(248,113,113,0.2)',
							fontSize:     '0.85rem',
							color:        '#fca5a5',
							lineHeight:    1.5
						}}>
							⚠️ {t('gdpr', 'deleteWarning')}
						</div>

						{/* Password field */}
						<div>
							<label style={{ fontSize: '0.8rem', color: 'var(--muted)', display: 'block', marginBottom: '0.35rem' }}>
								{t('gdpr', 'confirmPassword')}
							</label>
							<div style={{ position: 'relative' }}>
								<input
									type={showPassword ? 'text' : 'password'}
									value={deletePassword}
									onChange={e => setDeletePassword(e.target.value)}
									onKeyDown={e => e.key === 'Enter' && deletePassword && requestDeletion()}
									placeholder={t('gdpr', 'passwordPlaceholder')}
									style={{ paddingRight: '2.8rem' }}
								/>
								<button
									type="button"
									onClick={() => setShowPassword(s => !s)}
									style={{
										position:   'absolute',
										right:      '0.6rem',
										top:        '50%',
										transform:  'translateY(-50%)',
										background: 'transparent',
										border:     'none',
										cursor:     'pointer',
										color:      'var(--muted)',
										fontSize:   '0.8rem',
										padding:    '0.2rem 0.3rem'
									}}
									tabIndex={-1}
								>
									{showPassword ? '🙈' : '👁'}
								</button>
							</div>
						</div>

						{/* Action buttons */}
						<div style={{ display: 'flex', gap: '0.75rem' }}>
							<button
								className="btn-primary"
								onClick={requestDeletion}
								disabled={deleteLoading || !deletePassword}
								style={{ background: 'linear-gradient(90deg,#ef4444,#b91c1c)', flex: 1 }}
							>
								{deleteLoading ? t('gdpr', 'sending') : t('gdpr', 'confirmDeleteBtn')}
							</button>

							<button
								onClick={cancelDelete}
								style={{
									flex:        1,
									padding:     '0.6rem',
									borderRadius: 8,
									background:  'rgba(255,255,255,0.04)',
									border:      '1px solid rgba(255,255,255,0.08)',
									color:       'var(--muted)',
									cursor:      'pointer',
									fontSize:    '0.88rem'
								}}
							>
								{t('gdpr', 'cancel')}
							</button>
						</div>
					</div>
				)}

				<Banner status={deleteStatus} />
			</div>
		</div>
	)
}
