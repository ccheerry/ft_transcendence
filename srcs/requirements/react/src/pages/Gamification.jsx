import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'
import AchievementsPanel from '../components/AchievementsPanel'
import BadgesDisplay from '../components/BadgesDisplay'
import XPProgressBar from '../components/XPProgressBar'

export default function Gamification() {
	const { isAuthenticated } = useAuth()
	const { t } = useI18n()

	if (!isAuthenticated) {
		return (
			<div className="card">
				<h2>{t('gamification', 'achievements')}</h2>
				<p className="muted">{t('gamification', 'loginToSave')}</p>
				<Link to="/login" className="btn-primary" style={{ display: 'inline-block', marginTop: '1rem' }}>
					{t('common', 'login')}
				</Link>
			</div>
		)
	}

	return (
		<div className="gamification-page">
			<div className="card">
				<h2>{t('gamification', 'achievements')}</h2>
			</div>

			<div className="gamification-row">
				<div className="gamification-col">
					<XPProgressBar />
				</div>
				<div className="gamification-col">
					<div className="achievements-panel">
						<div className="achievements-header">
							<span className="achievements-title">{t('gamification', 'badges')}</span>
						</div>
						<BadgesDisplay />
					</div>
				</div>
			</div>

			<AchievementsPanel />
		</div>
	)
}
