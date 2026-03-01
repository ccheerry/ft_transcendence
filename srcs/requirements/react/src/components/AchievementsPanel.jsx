import React, { useState } from 'react'
import { useGamification } from '../gamification'
import { useI18n } from '../i18n'

export default function AchievementsPanel({ compact = false }) {
	const { achievements, loading } = useGamification()
	const { t } = useI18n()
	const [filter, setFilter] = useState('all')

	const categories = [
		{ id: 'all', label: t('gamification', 'all') },
		{ id: 'score', label: t('gamification', 'score') },
		{ id: 'games', label: t('gamification', 'games') },
		{ id: 'total', label: t('gamification', 'total') },
		{ id: 'level', label: t('gamification', 'level') }
	]

	if (loading || !achievements.length) {
		return (
			<div className="achievements-panel">
				<div className="achievements-header">
					<span className="achievements-title">{t('gamification', 'achievements')}</span>
				</div>
				<div className="xp-progress-loading">
					{loading ? t('gamification', 'loading') : t('gamification', 'noAchievements')}
				</div>
			</div>
		)
	}

	const filteredAchievements = filter === 'all'
		? achievements
		: achievements.filter(a => a.category === filter)

	const unlockedCount = achievements.filter(a => a.unlocked).length
	const totalCount = achievements.length

	if (compact) {
		const unlocked = achievements.filter(a => a.unlocked)
		return (
			<div className="achievements-panel">
				<div className="achievements-header">
					<span className="achievements-title">{t('gamification', 'achievements')}</span>
					<span className="achievements-count">{unlockedCount} / {totalCount}</span>
				</div>
				<div className="badges-display">
					{unlocked.length > 0 ? (
						unlocked.slice(0, 8).map(achievement => (
							<div key={achievement.id} className="badge-item">
								{achievement.badge_icon}
								<span className="badge-tooltip">{t('achievements', `${achievement.category}_${achievement.threshold}_name`)}</span>
							</div>
						))
					) : (
						<span className="badges-empty">{t('gamification', 'noAchievements')}</span>
					)}
					{unlocked.length > 8 && (
						<div className="badge-item" style={{ background: 'rgba(255,255,255,0.04)' }}>
							+{unlocked.length - 8}
						</div>
					)}
				</div>
			</div>
		)
	}

	return (
		<div className="achievements-panel">
			<div className="achievements-header">
				<span className="achievements-title">{t('gamification', 'achievements')}</span>
				<span className="achievements-count">{unlockedCount} / {totalCount} {t('gamification', 'unlocked')}</span>
			</div>

			<div className="achievements-filter">
				{categories.map(cat => (
					<button
						key={cat.id}
						className={`filter-btn ${filter === cat.id ? 'active' : ''}`}
						onClick={() => setFilter(cat.id)}
					>
						{cat.label}
					</button>
				))}
			</div>

			<div className="achievements-grid">
				{filteredAchievements.map(achievement => (
					<AchievementCard key={achievement.id} achievement={achievement} />
				))}
			</div>
		</div>
	)
}

function AchievementCard({ achievement }) {
	const { t } = useI18n()
	const {
		id,
		badge_icon,
		xp_reward,
		current_progress,
		threshold,
		progress_percent,
		unlocked
	} = achievement

	return (
		<div className={`achievement-card ${unlocked ? 'unlocked' : 'locked'}`}>
			<div className="achievement-icon">
				{badge_icon}
			</div>
			<div className="achievement-info">
				<div className="achievement-name">{t('achievements', `${achievement.category}_${achievement.threshold}_name`)}</div>
				<div className="achievement-description">{t('achievements', `${achievement.category}_${achievement.threshold}_desc`)}</div>
				{!unlocked && (
					<div className="achievement-progress-bar">
						<div
							className="achievement-progress-fill"
							style={{ width: `${Math.min(progress_percent, 100)}%` }}
						/>
					</div>
				)}
				<div className="achievement-meta">
					<span className="achievement-xp">+{xp_reward} {t('gamification', 'xp')}</span>
					{!unlocked && (
						<span className="achievement-progress-text">
							{current_progress} / {threshold}
						</span>
					)}
					{unlocked && (
						<span className="achievement-progress-text">{t('gamification', 'unlocked')}</span>
					)}
				</div>
			</div>
		</div>
	)
}
