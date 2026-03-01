export const THEMES = {
	classic: {
		name: 'classic',
		colors: {
			background: '#020010',
			bgAccent: '#0a0a2e',
			bgStar: 'rgba(255, 255, 255, 0.7)',
			bgNebula: 'rgba(79, 70, 229, 0.04)',
			ground: '#111',
			groundAccent: '#1a1a2e',
			groundLine: 'rgba(79, 70, 229, 0.12)',
			groundEdge: 'rgba(79, 70, 229, 0.25)',
			player: '#4f46e5',
			playerDead: '#c026d3',
			player2: '#f97316',
			player2Dead: '#ef4444',
			spike: '#ef4444',
			text: '#fff',
		},
		texturePaths: {
			player: '/game/themes/classic/player.png',
			spike: '/game/themes/classic/spike.webp',
		},
		p2Filter: 'hue-rotate(180deg) saturate(1.5)',
		bgEffect: 'starfield',
		groundEffect: 'grid',
	},
	neon: {
		name: 'neon',
		colors: {
			background: '#03000a',
			bgAccent: '#0a0a2a',
			bgGlow1: 'rgba(0, 255, 255, 0.06)',
			bgGlow2: 'rgba(255, 0, 255, 0.04)',
			bgLine: 'rgba(0, 255, 255, 0.03)',
			ground: '#0d0d2b',
			groundAccent: '#1a1a3a',
			groundLine: 'rgba(0, 255, 255, 0.15)',
			groundEdge: 'rgba(0, 255, 255, 0.6)',
			player: '#00ffff',
			playerDead: '#ff00ff',
			player2: '#ffff00',
			player2Dead: '#ff6600',
			spike: '#ff3366',
			text: '#00ffff',
		},
		texturePaths: {
			player: '/game/themes/neon/player.png',
			spike: '/game/themes/neon/spike.webp',
		},
		effects: {
			glow: true,
			glowColor: 'rgba(0, 255, 255, 0.3)',
		},
		p2Filter: 'hue-rotate(180deg) saturate(1.5)',
		bgEffect: 'neonSky',
		groundEffect: 'neonGrid',
	},
	retro: {
		name: 'retro',
		colors: {
			background: '#1a0f00',
			bgAccent: '#2d1b00',
			bgLine: 'rgba(0, 255, 0, 0.03)',
			bgGlow: 'rgba(0, 255, 0, 0.015)',
			ground: '#3a2200',
			groundAccent: '#4a2c00',
			groundLine: 'rgba(0, 255, 0, 0.08)',
			groundEdge: 'rgba(0, 255, 0, 0.4)',
			player: '#00ff00',
			playerDead: '#ff0000',
			player2: '#ff8800',
			player2Dead: '#ff0044',
			spike: '#ffff00',
			text: '#00ff00',
		},
		texturePaths: {
			player: '/game/themes/retro/player.png',
			spike: '/game/themes/retro/spike.webp',
		},
		effects: {
			scanlines: true,
		},
		p2Filter: 'hue-rotate(180deg) saturate(1.8)',
		bgEffect: 'crt',
		groundEffect: 'scanlines',
	},
}

export function getTheme(themeName) {
	return THEMES[themeName] || THEMES.classic
}

export function getThemeColors(themeName) {
	const theme = getTheme(themeName)
	return theme.colors
}

export function getThemeTexturePaths(themeName) {
	const theme = getTheme(themeName)
	return theme.texturePaths
}
