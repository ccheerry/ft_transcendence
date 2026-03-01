import React, { useState, useEffect } from 'react'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'

const API_BASE = '/api/gamification'

export default function BadgesDisplay({ userId = null, showEmpty = true }) {
	const { user, logout } = useAuth()
	const { t } = useI18n()
	const [badges, setBadges] = useState([])
	const [loading, setLoading] = useState(true)

	useEffect(() => {
		async function fetchBadges() {
			if (!user?.token) {
				setLoading(false)
				return
			}

			try {
				const res = await fetch(`${API_BASE}/badges`, {
					headers: { 'Authorization': `Bearer ${user.token}` }
				})
				if (res.status === 401) {
					logout()
					return
				}
				const data = await res.json()
				if (data.status && data.msg) {
					setBadges(data.msg)
				}
			} catch (error) {
			} finally {
				setLoading(false)
			}
		}

		fetchBadges()
	}, [user?.token, userId, logout])

	if (loading) {
		return (
			<div className="badges-display">
				<span className="badges-empty">{t('gamification', 'loading')}</span>
			</div>
		)
	}

	if (badges.length === 0) {
		if (!showEmpty) return null
		return (
			<div className="badges-display">
				<span className="badges-empty">{t('gamification', 'noBadges')}</span>
			</div>
		)
	}

	return (
		<div className="badges-display">
			{badges.map(badge => (
				<div key={badge.id} className="badge-item">
					{badge.badge_icon}
					<span className="badge-tooltip">{t('achievements', `${badge.category}_${badge.threshold}_name`)}</span>
				</div>
			))}
		</div>
	)
}
