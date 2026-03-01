import React, { useCallback, useState } from 'react'
import { useI18n } from '../i18n'
import { useGameSettings } from '../gameSettings'
import { useAuth } from '../auth'
import { useGamification } from '../gamification'
import GeometryDash from '../components/game'
import DuelGame from '../components/game/DuelGame'

export default function Play(){
	const { t } = useI18n();
	const { settings, getPhysicsSettings } = useGameSettings();
	const { isAuthenticated } = useAuth();
	const { submitGameScore } = useGamification();
	const [mode, setMode] = useState(() => localStorage.getItem('game_mode') || 'duel');

	const gameSettings = {
		theme: settings.theme,
		...getPhysicsSettings(),
	};

	const gameTexts = {
		gameOver: t('game', 'gameOver'),
		restart: t('game', 'restart'),
		score: t('game', 'score'),
		jumps: t('game', 'jumps'),
		doubleJumpCooldown: t('game', 'doubleJumpCooldown'),
		p1Wins: t('game', 'p1Wins'),
		p2Wins: t('game', 'p2Wins'),
		draw: t('game', 'draw'),
		duelRestart: t('game', 'duelRestart'),
	};

	const handleGameOver = useCallback((score) => {
		if (isAuthenticated && score > 0) {
			// Capitalize difficulty to match DB ENUM: 'easy' -> 'Easy'
			const difficulty = settings.difficulty
				? settings.difficulty.charAt(0).toUpperCase() + settings.difficulty.slice(1)
				: 'Normal'
			submitGameScore(score, difficulty);
		}
	}, [isAuthenticated, submitGameScore, settings.difficulty]);

	return (
		<div className="card">
			<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
				<h2 style={{ margin: 0 }}>{t('common','play')}</h2>
				<div style={{ display: 'flex', gap: '0.5rem' }}>
					<button
						className={`btn btn-sm${mode === 'solo' ? ' btn-active' : ''}`}
						onClick={() => { setMode('solo'); localStorage.setItem('game_mode', 'solo') }}
						style={{
							padding: '0.35rem 0.9rem',
							fontSize: '0.8rem',
							borderRadius: '6px',
							border: '1px solid rgba(255,255,255,0.1)',
							background: mode === 'solo' ? 'rgba(79,70,229,0.3)' : 'rgba(255,255,255,0.05)',
							color: mode === 'solo' ? '#a5b4fc' : 'rgba(255,255,255,0.5)',
							cursor: 'pointer',
							transition: 'all 0.15s',
						}}
					>
						{t('game', 'solo')}
					</button>
					<button
						className={`btn btn-sm${mode === 'duel' ? ' btn-active' : ''}`}
						onClick={() => { setMode('duel'); localStorage.setItem('game_mode', 'duel') }}
						style={{
							padding: '0.35rem 0.9rem',
							fontSize: '0.8rem',
							borderRadius: '6px',
							border: '1px solid rgba(255,255,255,0.1)',
							background: mode === 'duel' ? 'rgba(249,115,22,0.3)' : 'rgba(255,255,255,0.05)',
							color: mode === 'duel' ? '#fdba74' : 'rgba(255,255,255,0.5)',
							cursor: 'pointer',
							transition: 'all 0.15s',
						}}
					>
						{t('game', 'duel')}
					</button>
				</div>
			</div>
			<div className="play-canvas-wrap">
				{mode === 'solo' ? (
					<GeometryDash width={960} height={540} settings={gameSettings} texts={gameTexts} onGameOver={handleGameOver} />
				) : (
					<DuelGame width={960} height={540} settings={gameSettings} texts={gameTexts} onGameOver={handleGameOver} />
				)}
			</div>
		</div>
	)
}
