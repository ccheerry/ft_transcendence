import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './auth'
import { useI18n } from './i18n'

const GamificationContext = createContext(null)

const API_BASE = '/api/gamification'

export function GamificationProvider({ children }) {
	const { isAuthenticated, authFetch } = useAuth()
	const { t } = useI18n()
	const [profile, setProfile] = useState(null)
	const [achievements, setAchievements] = useState([])
	const [loading, setLoading] = useState(false)
	const [notifications, setNotifications] = useState([])

	const fetchProfile = useCallback(async () => {
		if (!isAuthenticated) return

		try {
			const res = await authFetch(`${API_BASE}/profile`)
			if (!res) return
			const data = await res.json()
			if (data.status && data.msg) {
				setProfile(data.msg)
			}
		} catch (error) {
		}
	}, [isAuthenticated, authFetch])

	const fetchAchievements = useCallback(async () => {
		if (!isAuthenticated) return

		try {
			const res = await authFetch(`${API_BASE}/achievements`)
			if (!res) return
			const data = await res.json()
			if (data.status && data.msg) {
				setAchievements(data.msg)
			}
		} catch (error) {
		}
	}, [isAuthenticated, authFetch])

	const submitGameScore = useCallback(async (score, difficulty = 'Normal') => {
		if (!isAuthenticated) return null

		setLoading(true)
		try {
			const res = await authFetch(`${API_BASE}/game-complete`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ score, difficulty })
			})
			if (!res) return null
			const data = await res.json()

			if (data.status && data.msg) {
				const result = data.msg

				addNotification({
					type: 'xp',
					message: `+${result.xp_earned} ${t('gamification', 'xp')}`,
					icon: '✨'
				})

				if (result.leveled_up) {
					addNotification({
						type: 'levelup',
						message: `${t('gamification', 'levelUp')} ${t('gamification', 'level')} ${result.level}`,
						icon: '🎉'
					})
				}

				if (result.record) {
					addNotification({
						type: 'best',
						message: t('gamification', 'newBestScore'),
						icon: '🏆'
					})
				}

				result.achievements_unlocked?.forEach(achievement => {
					const key = `${achievement.category}_${achievement.threshold}`
					addNotification({
						type: 'achievement',
						message: `${t('gamification', 'achievementUnlocked')}: ${t('achievements', `${key}_name`)}`,
						icon: achievement.badge_icon,
						description: t('achievements', `${key}_desc`)
					})
				})

				await Promise.all([fetchProfile(), fetchAchievements()])

				return result
			}
			return null
		} catch (error) {
			return null
		} finally {
			setLoading(false)
		}
	}, [isAuthenticated, authFetch, fetchProfile, fetchAchievements, t])

	const addNotification = useCallback((notification) => {
		const id = Date.now() + Math.random()
		setNotifications(prev => [...prev, { ...notification, id }])

		setTimeout(() => {
			setNotifications(prev => prev.filter(n => n.id !== id))
		}, 5000)
	}, [])

	const removeNotification = useCallback((id) => {
		setNotifications(prev => prev.filter(n => n.id !== id))
	}, [])

	useEffect(() => {
		if (isAuthenticated) {
			fetchProfile()
			fetchAchievements()
		} else {
			setProfile(null)
			setAchievements([])
		}
	}, [isAuthenticated, fetchProfile, fetchAchievements])

	const value = {
		profile,
		achievements,
		loading,
		notifications,
		submitGameScore,
		fetchProfile,
		fetchAchievements,
		addNotification,
		removeNotification
	}

	return (
		<GamificationContext.Provider value={value}>
			{children}
		</GamificationContext.Provider>
	)
}

export function useGamification() {
	const context = useContext(GamificationContext)
	if (!context) {
		throw new Error('useGamification must be used within a GamificationProvider')
	}
	return context
}
