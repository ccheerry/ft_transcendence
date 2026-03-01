import React, { useState } from 'react'
import { useI18n } from '../i18n'
import { useAuth } from '../auth'
import { useNavigate } from 'react-router-dom'

export default function Login() {
	const { t } = useI18n();
	const { login } = useAuth()
	const nav = useNavigate()
	const [error, setError] = useState('')
	const [loading, setLoading] = useState(false)

	async function onSubmit(e) {
		e.preventDefault()
		setError('')
		setLoading(true)

		const form = new FormData(e.target)
		const username = form.get('username')
		const password = form.get('password')

		if (!username || !password) {
			setError(t('login', 'fillFields'))
			setLoading(false)
			return
		}

		try {
			// Usar URL relativa para que funcione desde cualquier origen
			const response = await fetch('/api/login', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ username, password })
			})

			// Intentar parsear la respuesta como JSON
			let data
			try {
				data = await response.json()
			} catch (parseError) {
				setError(t('login', 'parseError'))
				setLoading(false)
				return
			}

			if (!response.ok) {
				// Mapear código HTTP a clave de traducción
				if (response.status === 401) {
					setError(t('login', 'invalidCredentials'))
				} else if (response.status === 400) {
					setError(t('login', 'fillFields'))
				} else {
					setError(t('login', 'serverError'))
				}
				setLoading(false)
				return
			}

			// Si el login fue exitoso, guardar el token y los datos del usuario
			if (data.access_token) {
				localStorage.setItem('access_token', data.access_token)
				// Obtener datos completos del perfil
				try {
					const profileRes = await fetch('/api/profile/', {
						headers: { 'Authorization': `Bearer ${data.access_token}` }
					})
					const profileData = await profileRes.json()
					if (profileRes.ok && profileData.status && profileData.msg) {
						const u = {
							username: profileData.msg.username || username,
							email: profileData.msg.email || '',
							picture: profileData.msg.picture || null,
							token: data.access_token
						}
						login(u)
					} else {
						// fallback mínima
						login({ username: username, token: data.access_token })
					}
				} catch (e) {
					login({ username: username, token: data.access_token })
				}
				nav('/play')
			} else {
				setError(t('login', 'serverError'))
			}
		} catch (err) {
			setError(t('login', 'connectionError'))
		} finally {
			setLoading(false)
		}
	}

	return (
		<div className="form-card">
			<h2>{t('login', 'titleForm')}</h2>
			<form onSubmit={onSubmit}>
				<label>{t('login', 'labelUsername')}</label>
				<input
					name="username"
					className="form-input"
					required
					disabled={loading}
				/>
				<label>{t('login', 'labelPassword')}</label>
				<input
					name="password"
					type="password"
					className="form-input"
					required
					disabled={loading}
				/>
				{error && <div style={{ color: 'red', marginTop: '10px' }}>{error}</div>}
				<button
					type="submit"
					className="btn-primary full"
					disabled={loading}
				>
					{loading ? t('login', 'loading') : t('login', 'btnLogin')}
				</button>
			</form>
		</div>
	)
}
