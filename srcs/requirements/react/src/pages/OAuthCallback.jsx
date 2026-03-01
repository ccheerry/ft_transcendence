import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth'

export default function OAuthCallback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { login } = useAuth()
  const [error, setError] = useState('')

  useEffect(() => {
    const token = searchParams.get('token')
    const username = searchParams.get('username')
    const email = searchParams.get('email')
    const errorMsg = searchParams.get('error')

    if (errorMsg) {
      setError(errorMsg)
      setTimeout(() => navigate('/login'), 3000)
      return
    }

    if (token && username) {
      // Guardar token
      localStorage.setItem('access_token', token)
      
      // Actualizar contexto de autenticación
      // Obtener perfil completo y guardar imagen si existe
      ;(async () => {
        try {
          const profileRes = await fetch('/api/profile/', { headers: { 'Authorization': `Bearer ${token}` } })
          const profileData = await profileRes.json()
          if (profileRes.ok && profileData.status && profileData.msg) {
            login({ username: profileData.msg.username || username, email: profileData.msg.email || email || '', picture: profileData.msg.picture || null, token })
          } else {
            login({ username: username, email: email || '', token })
          }
        } catch (e) {
          login({ username: username, email: email || '', token })
        }
        // Redirigir DESPUÉS de que login() haya actualizado el estado
        navigate('/play')
      })()
    } else {
      setError('No se recibió información de autenticación')
      setTimeout(() => navigate('/login'), 3000)
    }
  }, [searchParams, navigate, login])

  return (
    <div className="form-card">
      <h2>Autenticando con Google...</h2>
      {error ? (
        <div style={{ color: 'red', marginTop: '20px' }}>
          <p>Error: {error}</p>
          <p>Redirigiendo al login...</p>
        </div>
      ) : (
        <p>Por favor espera mientras completamos tu inicio de sesión.</p>
      )}
    </div>
  )
}
