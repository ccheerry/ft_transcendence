import React from 'react'
import { useGamification } from '../gamification'
import { useI18n } from '../i18n'

export default function XPProgressBar() {
	const { profile } = useGamification()
	const { t } = useI18n()

	if (!profile) {
		return (
			<div className="xp-progress-container">
				<span className="xp-progress-loading">{t('gamification', 'loading')}</span>
			</div>
		)
	}

	const { level, xp_in_level, xp_needed, xp_progress_percent, total_games, best_score, current_streak } = profile
	const percent = Math.min(xp_progress_percent, 100)
	const xpCurrent = xp_in_level ?? 0
	const xpTotal = xp_needed ?? 0

	return (
		<div className="xp-progress-container">
			<div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
				<div className="xp-level-badge">
					<span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.7)' }}>{t('gamification', 'level')}</span>
					<span style={{ fontSize: '1.2rem', fontWeight: 700, color: '#fff', lineHeight: 1 }}>{level}</span>
				</div>
				<div style={{ flex: 1 }}>
					<div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
						<span style={{ fontSize: '0.85rem', color: 'var(--text)' }}>
							{xpCurrent} / {xpTotal} {t('gamification', 'xp')}
						</span>
						<span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
							{t('gamification', 'toLevel')} {level + 1}
						</span>
					</div>
					<div className="xp-bar-wrapper full">
						<div className="xp-bar-fill" style={{ width: `${percent}%` }} />
						{percent > 15 && (
							<span className="xp-bar-percent">{Math.round(percent)}%</span>
						)}
					</div>
				</div>
			</div>
			<div className="xp-stats">
				<div style={{ textAlign: 'center' }}>
					<div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text)' }}>{total_games}</div>
					<div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{t('gamification', 'games')}</div>
				</div>
				<div style={{ textAlign: 'center' }}>
					<div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text)' }}>{best_score}</div>
					<div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{t('gamification', 'bestScore')}</div>
				</div>
				<div style={{ textAlign: 'center' }}>
					<div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text)' }}>{current_streak}</div>
					<div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{t('gamification', 'streak')}</div>
				</div>
			</div>
		</div>
	)
}
