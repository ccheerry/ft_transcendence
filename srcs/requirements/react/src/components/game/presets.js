// Presets de dificultad para el juego

export const DIFFICULTY_PRESETS = {
	easy: {
		name: 'easy',
		initialSpeed: 3,
		gravity: 0.7,
		jumpVelocity: -14,
	},
	normal: {
		name: 'normal',
		initialSpeed: 4,
		gravity: 0.9,
		jumpVelocity: -16,
	},
	hard: {
		name: 'hard',
		initialSpeed: 5.5,
		gravity: 1.0,
		jumpVelocity: -17,
	},
}

export function getPreset(difficulty) {
	return DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.normal
}
