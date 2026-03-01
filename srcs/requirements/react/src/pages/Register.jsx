import React, { useState } from 'react'
import { useI18n } from '../i18n'
import { useAuth } from '../auth'
import { useNavigate } from 'react-router-dom'

export default function Register(){
  const { t } = useI18n();
  const { login } = useAuth()
  const [showPw, setShowPw] = useState(false)
  const [values, setValues] = useState({ username:'', email:'', password:'', confirm:'' })
  const [error, setError] = useState([])
  const nav = useNavigate()

  function handleChange(e){
    const { name, value } = e.target
    setValues(v=>({ ...v, [name]: value }))
  if(error && error.length) setError([])
  }

  async function handleSubmit(e){
    e.preventDefault()
    const errs = []
    const anyMissing = !values.username.trim() || !values.email.trim() || !values.password || !values.confirm
    if(anyMissing){
      // push key, translate at render time so messages follow current language
      errs.push('allFieldsRequired')
    }

    // email validation
    if(values.email && !/^[a-zA-Z0-9.%-]+@[a-zA-Z0-9.]+\.[a-zA-Z]{2,}$/.test(values.email)){
      errs.push('InvalidEmail')
    }

    // password validations (only if user typed something for password)
    if(values.password){
      if(values.password.length < 8){
        errs.push('passwordTooShort')
      }
      if(!/^[a-zA-Z0-9]+$/.test(values.password)){
        errs.push('InvalidPassword')
      }
    }

    // mismatch (when both provided)
    if(values.password && values.confirm && values.password !== values.confirm){
      errs.push('passwordMismatch')
    }

    if(errs.length){
      setError(errs)
      return
    }

    // Submit registration to API
    const url = '/api/register';
    const data = {
        username: values.username,
        password: values.password,
        email: values.email
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })

      let resData
      try { resData = await response.json() } catch { resData = {} }

      if (resData.success) {
        localStorage.setItem('access_token', resData.access_token)
        try {
          const profileRes = await fetch('/api/profile/', {
            headers: { 'Authorization': `Bearer ${resData.access_token}` }
          })
          const profileData = await profileRes.json()
          if (profileRes.ok && profileData.status && profileData.msg) {
            login({ username: profileData.msg.username || values.username, email: profileData.msg.email || values.email, picture: profileData.msg.picture || null, token: resData.access_token })
          } else {
            login({ username: values.username, email: values.email, token: resData.access_token })
          }
        } catch (e) {
          login({ username: values.username, email: values.email, token: resData.access_token })
        }
        nav('/play')
      } else {
        const msg = resData.message || 'InternalError'
        setError(['UnableToRegister', msg])
      }
    } catch {
      setError(['InternalError'])
    }

  }

  return (
    <div className="form-card">
      <h2>{t('register','titleForm')}</h2>
      <form onSubmit={handleSubmit}>
        <label>{t('register','labelUsername')}</label>
        <input name="username" value={values.username} onChange={handleChange} className="form-input" />

        <label>{t('register','labelEmail')}</label>
        <input name="email" value={values.email} onChange={handleChange} type="email" className="form-input" />

        <label>{t('register','labelPassword')}</label>
        <div className="input-with-icon">
          <input name="password" value={values.password} onChange={handleChange} type={showPw ? 'text' : 'password'} className="form-input" />
          <button type="button" className="icon-btn" aria-label={ showPw ? t('register','hidePassword') : t('register','showPassword') } onClick={()=>setShowPw(s=>!s)}>
            {showPw ? '🙈' : '👁️'}
          </button>
        </div>

        <label>{t('register','labelConfirmPassword')}</label>
        <input name="confirm" value={values.confirm} onChange={handleChange} type={showPw ? 'text' : 'password'} className="form-input" />

        {error && error.length > 0 && (
          <div className="form-error">
            {error.map((key,i)=>(<div key={i}>{t('register', key)}</div>))}
          </div>
        )}

        <button type="submit" className="btn-primary full">{t('register','btnRegister')}</button>
      </form>
    </div>
  )
}
