import { INITIAL_SPEED, PLAYER_SIZE } from "../constants";

// init
export function createInitialPlayer(defaultGroundY, maxJumps = 1) {
	return {
		x: 60,
		y: defaultGroundY - PLAYER_SIZE,
		w: PLAYER_SIZE,
		h: PLAYER_SIZE,
		vy: 0,
		onGround: true,
		jumpsRemaining: maxJumps,
		rotation: 0,
		targetRotation: 0,
		fastRotation: false,
	};
}

export function createInitialGameState(width, height, settings = {}) {
	const defaultGroundY = height - 40;
	const initialSpeed = settings.initialSpeed ?? INITIAL_SPEED;
	const maxJumps = settings.maxJumps ?? 1;

	return {
		running: true,
		obstacles: [],
		distanceAcc: 0,
		score: 0,
		totalDistanceTraveled: 0,
		lastObstacleDistance: -150,
		nextObstacleAt: initialSpeed < 4.2 ? 300 : 250,
		lastLevelChangeDistance: -999,
		speed: initialSpeed,
		velocityApplied: {},
		velocityMessageEnd: 0,
		groundSegments: [{ x: 0, w: width, y: defaultGroundY }],
		player: createInitialPlayer(defaultGroundY, maxJumps),
		defaultGroundY,
		minGroundY: Math.max(40, height - 150),
		maxGroundY: height - 20,
		maxJumps,
		doubleJumpCooldownEnd: 0,
	};
}

// reset
export function resetGameState(width, height, settings = {}) {
	const defaultGroundY = height - 40;
	const initialSpeed = settings.initialSpeed ?? INITIAL_SPEED;
	const maxJumps = settings.maxJumps ?? 1;

	return {
		running: true,
		obstacles: [],
		distanceAcc: 0,
		score: 0,
		totalDistanceTraveled: 0,
		lastObstacleDistance: -150,
		nextObstacleAt: initialSpeed < 4.2 ? 300 : 250,
		lastLevelChangeDistance: -999,
		speed: initialSpeed,
		velocityApplied: {},
		velocityMessageEnd: 0,
		groundSegments: [{ x: 0, w: width, y: defaultGroundY }],
		player: createInitialPlayer(defaultGroundY, maxJumps),
		defaultGroundY,
		minGroundY: Math.max(40, height - 150),
		maxGroundY: height - 20,
		maxJumps,
		doubleJumpCooldownEnd: 0,
	};
}
