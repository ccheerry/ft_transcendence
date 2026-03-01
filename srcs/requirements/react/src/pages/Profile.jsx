import React, { useState, useRef, useEffect } from 'react'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'

export default function Profile(){
	const { user, login, authFetch } = useAuth()
	const { t } = useI18n()
	const fileInputRef = useRef(null)

	// Datos por defecto
	const [profileData, setProfileData] = useState({
		username: 'usuario_ejemplo',
		email: 'usuario@ejemplo.com',
		currentPassword: '',
		newPassword: '',
		confirmPassword: '',
		profileImage: ''
	})

	useEffect(() => {
		authFetch('/api/profile/')
		.then(res => {
			if (!res) return
			return res.json()
		})
		.then(data => {
			if (!data) return
			if (data.status && data.msg) {
				setProfileData(prev => ({
					...prev,
					username: data.msg.username || prev.username,
					email: data.msg.email || prev.email,
					profileImage: data.msg.picture && data.msg.picture !== 'default_photo'
						? data.msg.picture
						: prev.profileImage
				}))
			}
		})
		.catch(() => {})
	}, [authFetch])

	const [passwordError, setPasswordError] = useState('')
	const [successMessage, setSuccessMessage] = useState('')
  const [loading, setLoading] = useState(true)

  // Cargar datos del perfil al montar el componente
  React.useEffect(() => {
	async function loadProfile() {
	  try {
		const response = await authFetch('/api/profile/')
		if (!response) {
		  setLoading(false)
		  return
		}

		if (response.ok) {
		  const data = await response.json()
		  if (data.status && data.msg) {
			setProfileData(prev => ({
			  ...prev,
			  username: data.msg.username || prev.username,
			  email: data.msg.email || prev.email,
			  profileImage: data.msg.picture !== 'default_photo' ? data.msg.picture : prev.profileImage
			}))
		  }
		}
	  } catch (error) {
	  } finally {
		setLoading(false)
	  }
	}

	loadProfile()
  }, [authFetch])

	const handleImageUpload = (e) => {
		const file = e.target.files[0]
		if (file && file.type.startsWith('image/')) {
			const reader = new FileReader()
			reader.onloadend = async () => {
				// Enviar imagen al backend como base64
				const base64 = reader.result
				try {
					// Convert data URL to raw base64 to avoid WAF blocking
					const base64Only = base64.includes(',') ? base64.split(',')[1] : base64
					const res = await authFetch('/api/profile/modify', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ picture: base64Only })
					})
					if (!res) return
					let data = null
					try { data = await res.json() } catch(e) { }
										if (res.ok && data && data.status && data.msg && data.msg.access_token) {
												localStorage.setItem('access_token', data.msg.access_token)
												setProfileData(prev => ({ ...prev, profileImage: base64 }))
												// actualizar contexto auth para que la navbar muestre nueva foto
												try {
													const updatedUser = { ...(user || {}), picture: `data:image/png;base64,${base64.includes(',') ? base64.split(',')[1] : base64}` }
													login(updatedUser)
													localStorage.setItem('auth_user', JSON.stringify(updatedUser))
												} catch (e) { }
												setTimeout(() => window.location.reload(), 500)
					} else {
						alert((data && data.msg) || `Error al actualizar imagen (${res.status})`)
					}
				} catch (err) {
					alert(`Error de conexión al cambiar imagen: ${err.message || err}`)
				}
			}
			reader.readAsDataURL(file)
		}
	}

	const triggerFileInput = () => {
		fileInputRef.current?.click()
	}

	const handleChange = (field, value) => {
		setProfileData({ ...profileData, [field]: value })
		if (passwordError) setPasswordError('')
	}

	const handleEditUsername = async () => {
try {
	const res = await authFetch('/api/profile/modify', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ username: profileData.username }),
	})
	if (!res) return
	const data = await res.json()
	if (res.ok && data.status === true && data.msg && data.msg.access_token) {
		localStorage.setItem('access_token', data.msg.access_token)
		setPasswordError('')
		setSuccessMessage('usernameUpdated')
		setTimeout(() => setSuccessMessage(''), 3000)
	} else {
		const msg = typeof data.message === 'string' ? data.message : typeof data.msg === 'string' ? data.msg : 'updateError'
		setPasswordError(msg)
	}
} catch (error) {
	setPasswordError('connectionError')
}
}

	const handleEditEmail = async () => {
const emailRegex = /^[a-zA-Z0-9.%-]+@[a-zA-Z0-9.]+\.[a-zA-Z]{2,}$/
if (!emailRegex.test(profileData.email)) {
	setPasswordError('invalidEmail')
	return
}
try {
	const res = await authFetch('/api/profile/modify', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ email: profileData.email }),
	})
	if (!res) return
	const data = await res.json()
	if (res.ok && data.status === true && data.msg && data.msg.access_token) {
		localStorage.setItem('access_token', data.msg.access_token)
		setPasswordError('')
		setSuccessMessage('emailUpdated')
		setTimeout(() => setSuccessMessage(''), 3000)
	} else {
		const msg = typeof data.message === 'string' ? data.message : typeof data.msg === 'string' ? data.msg : 'updateError'
		setPasswordError(msg)
	}
} catch (error) {
	setPasswordError('connectionError')
}
}

	const handleEditPassword = async () => {
setPasswordError('')

// Validar que todos los campos de contraseña estén rellenos
if (!profileData.currentPassword.trim() || !profileData.newPassword.trim() || !profileData.confirmPassword.trim()) {
	setPasswordError('allPasswordFieldsRequired')
	return
}

// Validar que la contraseña nueva tenga al menos 8 caracteres
if (profileData.newPassword.length < 8) {
	setPasswordError('passwordTooShort')
	return
}

// Validar que la contraseña solo contenga letras y numeros
if (!/^[a-zA-Z0-9]+$/.test(profileData.newPassword)) {
	setPasswordError('InvalidPassword')
	return
}

// Validar que las contraseñas nuevas coincidan
if (profileData.newPassword !== profileData.confirmPassword) {
	setPasswordError('passwordMismatch')
	return
}

try {
	const response = await authFetch('/api/profile/modify', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ password: profileData.newPassword, current_password: profileData.currentPassword }),
	})
	if (!response) return

	const data = await response.json()
	if (response.ok && data.status && data.msg && data.msg.access_token) {
		localStorage.setItem('access_token', data.msg.access_token)
		setPasswordError('')
		setSuccessMessage('passwordUpdated')
		setTimeout(() => setSuccessMessage(''), 3000)
		setProfileData(prev => ({
			...prev,
			currentPassword: '',
			newPassword: '',
			confirmPassword: ''
		}))
	} else {
		const errMsg = typeof data.msg === 'string' ? data.msg : typeof data.message === 'string' ? data.message : 'updateError'
		if (errMsg === 'Incorrect current password') {
			setPasswordError('incorrectCurrentPassword')
		} else if (errMsg === 'Current password is required') {
			setPasswordError('allPasswordFieldsRequired')
		} else {
			setPasswordError(errMsg)
		}
	}
} catch (error) {
	setPasswordError('connectionError')
}
}

	return (
		<div className="card">
			<h2>{t('profile','title')}</h2>
			
			<div className="profile-container">
				{/* Foto de perfil */}
				<div className="profile-image-section">
					{profileData.profileImage ? (
						<img src={profileData.profileImage} alt="Profile" className="profile-image" onError={(e) => e.target.style.display = 'none'} />
					) : (
						<div style={{ width: 96, height: 96, borderRadius: '50%', background: 'var(--primary,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 36, boxShadow: '0 2px 12px rgba(0,0,0,0.18)' }}>
							{(profileData.username || '?')[0].toUpperCase()}
						</div>
					)}
					<input
						ref={fileInputRef}
						type="file"
						accept="image/*"
						style={{ display: 'none' }}
						onChange={handleImageUpload}
					/>
					<button className="btn-primary" style={{marginTop: '1rem'}} onClick={triggerFileInput}>
						{t('profile', 'changePhoto')}
					</button>
				</div>

				{/* Formulario de datos */}
				<div className="profile-form">
					<div className="form-group">
						<label htmlFor="username">{t('profile', 'username')}</label>
						<div className="input-with-button">
							<input
								type="text"
								id="username"
								value={profileData.username}
								onChange={(e) => handleChange('username', e.target.value)}
							/>
							<button className="btn-edit" onClick={handleEditUsername}>{t('profile', 'edit')}</button>
						</div>
					</div>

					<div className="form-group">
						<label htmlFor="email">{t('profile', 'email')}</label>
						<div className="input-with-button">
							<input
								type="email"
								id="email"
								value={profileData.email}
								onChange={(e) => handleChange('email', e.target.value)}
							/>
							<button className="btn-edit" onClick={handleEditEmail}>{t('profile', 'edit')}</button>
						</div>
					</div>

					<div className="form-group">
						<label htmlFor="currentPassword">{t('profile', 'currentPassword')}</label>
						<div className="input-with-button">
							<input
								type="password"
								id="currentPassword"
								value={profileData.currentPassword}
								placeholder="••••••••"
								onChange={(e) => handleChange('currentPassword', e.target.value)}
							/>
							<button className="btn-edit" style={{visibility: 'hidden'}}>{t('profile', 'edit')}</button>
						</div>
					</div>

					<div className="form-group">
						<label htmlFor="newPassword">{t('profile', 'newPassword')}</label>
						<div className="input-with-button">
							<input
								type="password"
								id="newPassword"
								value={profileData.newPassword}
								placeholder="••••••••"
								onChange={(e) => handleChange('newPassword', e.target.value)}
							/>
							<button className="btn-edit" style={{visibility: 'hidden'}}>{t('profile', 'edit')}</button>
						</div>
					</div>

					<div className="form-group">
						<label htmlFor="confirmPassword">{t('profile', 'confirmPassword')}</label>
						<div className="input-with-button">
							<input
								type="password"
								id="confirmPassword"
								value={profileData.confirmPassword}
								placeholder="••••••••"
								onChange={(e) => handleChange('confirmPassword', e.target.value)}
							/>
							<button className="btn-edit" onClick={handleEditPassword}>{t('profile', 'edit')}</button>
						</div>
					</div>

					{passwordError && (
						<div style={{ color: '#ff6b6b', fontSize: '0.9rem', marginTop: '0.5rem' }}>
							{t('profile', passwordError) || passwordError}
						</div>
					)}
			{successMessage && (
						<div style={{ color: '#34d399', fontSize: '0.9rem', marginTop: '0.5rem' }}>
							{t('profile', successMessage) || successMessage}
						</div>
					)}
				</div>
			</div>
			{/* Botón GDPR */}
			<div style={{ marginTop: '2.5rem', textAlign: 'center' }}>
				<a href="/gdpr" className="btn-primary" style={{ padding: '0.7rem 1.5rem', borderRadius: '8px', fontSize: '1rem', display: 'inline-block', marginTop: '1.2rem', textDecoration: 'none' }}>
					{t('common', 'gdpr') || 'Privacidad'}
				</a>
			</div>
		</div>
	)
}
