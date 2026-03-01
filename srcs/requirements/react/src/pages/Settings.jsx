import React from 'react'
import { useI18n } from '../i18n'
import { useGameSettings } from '../gameSettings'
import { THEMES } from '../components/game/themes'

export default function Settings() {
	const { t } = useI18n()
	const { settings, setTheme, setDifficulty, setDoubleJump, setNotifications, resetSettings } = useGameSettings()

	const themes = Object.keys(THEMES)
	const difficulties = ['easy', 'normal', 'hard']

	return (
		<div className="card">
			<h2>{t('settings', 'title')}</h2>

			<div className="settings-section">
				<h3>{t('settings', 'themeTitle')}</h3>
				<p className="settings-description">{t('settings', 'themeDesc')}</p>
				<div className="theme-cards">
					{themes.map(themeName => {
						const theme = THEMES[themeName]
						const isSelected = settings.theme === themeName
						return (
							<button
								key={themeName}
								className={`theme-card ${isSelected ? 'selected' : ''}`}
								onClick={() => setTheme(themeName)}
							>
								<div className="theme-preview">
									<div
										className="theme-bg"
										style={{ backgroundColor: theme.colors.background }}
									>
										<img
											src={theme.texturePaths.background}
											alt=""
											className="theme-bg-img"
											onError={(e) => e.target.style.display = 'none'}
										/>
										<div className="theme-ground">
											<img
												src={theme.texturePaths.ground}
												alt=""
												className="theme-ground-img"
												onError={(e) => e.target.style.display = 'none'}
											/>
										</div>
										<img
											src={theme.texturePaths.player}
											alt=""
											className="theme-player-img"
											onError={(e) => e.target.style.display = 'none'}
										/>
										<img
											src={theme.texturePaths.spike}
											alt=""
											className="theme-spike-img"
											onError={(e) => e.target.style.display = 'none'}
										/>
									</div>
								</div>
								<span className="theme-name">{t('settings', themeName)}</span>
							</button>
						)
					})}
				</div>
			</div>

			<div className="settings-section">
				<h3>{t('settings', 'difficultyTitle')}</h3>
				<p className="settings-description">{t('settings', 'difficultyDesc')}</p>
				<div className="difficulty-buttons">
					{difficulties.map(diff => {
						const isSelected = settings.difficulty === diff
						return (
							<button
								key={diff}
								className={`difficulty-btn ${isSelected ? 'selected' : ''}`}
								onClick={() => setDifficulty(diff)}
							>
								{t('settings', diff)}
							</button>
						)
					})}
				</div>
			</div>

			<div className="settings-section">
				<h3>{t('settings', 'doubleJumpTitle')}</h3>
				<p className="settings-description">{t('settings', 'doubleJumpDesc')}</p>
				<div className="toggle-container">
					<label className="toggle">
						<input
							type="checkbox"
							checked={settings.doubleJump}
							onChange={(e) => setDoubleJump(e.target.checked)}
						/>
						<span className="toggle-slider"></span>
					</label>
					<span className="toggle-label">
						{settings.doubleJump ? t('settings', 'enabled') : t('settings', 'disabled')}
					</span>
				</div>
			</div>

			<div className="settings-section">
				<h3>{t('settings', 'notificationsTitle')}</h3>
				<p className="settings-description">{t('settings', 'notificationsDesc')}</p>
				<div className="toggle-container">
					<label className="toggle">
						<input
							type="checkbox"
							checked={settings.notifications}
							onChange={(e) => setNotifications(e.target.checked)}
						/>
						<span className="toggle-slider"></span>
					</label>
					<span className="toggle-label">
						{settings.notifications ? t('settings', 'enabled') : t('settings', 'disabled')}
					</span>
				</div>
			</div>

			<div className="settings-section" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '1.5rem' }}>
				<button
					className="btn-primary"
					onClick={resetSettings}
					style={{
						background: 'rgba(255,255,255,0.06)',
						border: '1px solid rgba(255,255,255,0.1)',
						color: 'var(--muted)',
						width: '100%',
					}}
				>
					{t('settings', 'resetBtn')}
				</button>
			</div>
		</div>
	)
}
