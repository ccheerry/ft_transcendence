// física del jugador por dificultad
export const DIFFICULTY_PHYSICS = {
	easy:   { initialSpeed: 3.8,   gravity: 0.95, jumpVelocity: -16 },
	normal: { initialSpeed: 4.6,   gravity: 1.10, jumpVelocity: -18 },
	hard:   { initialSpeed: 5.5, gravity: 1.35, jumpVelocity: -19 },
}

// defaults (normal)
export const GRAVITY = DIFFICULTY_PHYSICS.normal.gravity;
export const JUMP_VELOCITY = DIFFICULTY_PHYSICS.normal.jumpVelocity;
export const INITIAL_SPEED = DIFFICULTY_PHYSICS.normal.initialSpeed;
export const DOUBLE_JUMP_COOLDOWN = 20000; // 20 secs

export const PLAYER_SIZE = 30;
export const SPIKE_SIZE = 30;
export const LEVEL_STEP_SIZE = 30;

// algoritmo obstáculos
export const STEP_DISTANCE = 200;
export const MIN_OBSTACLE_GAP = 250;
export const MAX_OBSTACLE_GAP = 500;
export const SAFE_DISTANCE_AFTER_LEVEL_CHANGE = 300;
export const SAFE_DISTANCE_BEFORE_LEVEL_CHANGE = 200;

// inc velocidad
export const VELOCITY_THRESHOLDS = [
	{ score: 5, inc: 0.3 },
	{ score: 10, inc: 0.3 },
	{ score: 15, inc: 0.3 },
	{ score: 20, inc: 0.4 },
	{ score: 30, inc: 0.4 },
	{ score: 40, inc: 0.5 },
	{ score: 50, inc: 0.5 },
	{ score: 70, inc: 0.5 },
	{ score: 100, inc: 0.6 },
	{ score: 150, inc: 0.6 },
	{ score: 200, inc: 0.7 },
	{ score: 300, inc: 0.8 },
	{ score: 400, inc: 0.8 },
	{ score: 500, inc: 1 },
];
