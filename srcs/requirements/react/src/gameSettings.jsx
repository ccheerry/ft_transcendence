import React, { createContext, useContext, useState, useEffect } from 'react'
import { DIFFICULTY_PHYSICS } from './components/game/constants'

const DEFAULT_SETTINGS = {
	theme: 'classic',
	difficulty: 'normal',
	doubleJump: false,
	notifications: true,
}

const getDifficultyPreset = (difficulty) => {
	return DIFFICULTY_PHYSICS[difficulty] || DIFFICULTY_PHYSICS.normal
}

const STORAGE_KEY = 'gameSettings'

function loadSettings() {
	try {
		const stored = localStorage.getItem(STORAGE_KEY)
		if (stored) {
			const parsed = JSON.parse(stored)
			return { ...DEFAULT_SETTINGS, ...parsed }
		}
	} catch (e) {
	}
	return DEFAULT_SETTINGS
}

function saveSettings(settings) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
	} catch (e) {
	}
}

const GameSettingsContext = createContext({
	settings: DEFAULT_SETTINGS,
	setTheme: () => {},
	setDifficulty: () => {},
	setDoubleJump: () => {},
	setNotifications: () => {},
	getPhysicsSettings: () => getDifficultyPreset('normal'),
	isAssisted: () => false,
})

export function GameSettingsProvider({ children }) {
	const [settings, setSettings] = useState(loadSettings)

	useEffect(() => {
		saveSettings(settings)
	}, [settings])

	const setTheme = (theme) => {
		setSettings(prev => ({ ...prev, theme }))
	}

	const setDifficulty = (difficulty) => {
		setSettings(prev => ({ ...prev, difficulty }))
	}

	const setDoubleJump = (doubleJump) => {
		setSettings(prev => ({ ...prev, doubleJump }))
	}

	const setNotifications = (notifications) => {
		setSettings(prev => ({ ...prev, notifications }))
	}

	const resetSettings = () => {
		setSettings(DEFAULT_SETTINGS)
	}

	const getPhysicsSettings = () => {
		const preset = getDifficultyPreset(settings.difficulty)
		return {
			...preset,
			maxJumps: settings.doubleJump ? 2 : 1,
		}
	}

	const isAssisted = () => {
		return settings.doubleJump
	}

	return (
		<GameSettingsContext.Provider value={{
			settings,
			setTheme,
			setDifficulty,
			setDoubleJump,
			setNotifications,
			resetSettings,
			getPhysicsSettings,
			isAssisted,
		}}>
			{children}
		</GameSettingsContext.Provider>
	)
}

export function useGameSettings() {
	return useContext(GameSettingsContext)
}

export { DEFAULT_SETTINGS, getDifficultyPreset }
