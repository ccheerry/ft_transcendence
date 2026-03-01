import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
	const [user, setUser] = useState(null)
	const [authLoading, setAuthLoading] = useState(true)

	useEffect(() => {
		try {
			const raw = localStorage.getItem('auth_user')
			if (raw) setUser(JSON.parse(raw))
		} catch (e) { }
		setAuthLoading(false)
	}, [])

	useEffect(() => {
		if (user) localStorage.setItem('auth_user', JSON.stringify(user))
		else localStorage.removeItem('auth_user')
	}, [user])

	function login(userInfo) {
		setUser(userInfo)
	}
	const logout = useCallback(() => {
		setUser(null)
		localStorage.removeItem('access_token')
	}, [])

	const authFetch = useCallback(async (url, options = {}) => {
		const token = localStorage.getItem('access_token')
		if (!token) {
			logout()
			return null
		}
		// Allow callers to disable automatic logout on 401 by passing { noAutoLogout: true }
		const { noAutoLogout, ...fetchOptions } = options || {}
		const res = await fetch(url, {
			...fetchOptions,
			headers: { ...fetchOptions.headers, 'Authorization': `Bearer ${token}` }
		})
		if (res.status === 401) {
			if (!noAutoLogout) {
				logout()
				return null
			}
			// If caller requested noAutoLogout, return the 401 response for handling
			return res
		}
		return res
	}, [logout])

	return <AuthContext.Provider value={{ user, login, logout, authFetch, isAuthenticated: !!user, authLoading }}>{children}</AuthContext.Provider>
}

export function useAuth() { return useContext(AuthContext) }
