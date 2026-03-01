import { useRef, useCallback } from "react";
import { VELOCITY_THRESHOLDS, STEP_DISTANCE, GRAVITY, JUMP_VELOCITY, INITIAL_SPEED, DOUBLE_JUMP_COOLDOWN } from "../constants";
import { createInitialPlayer } from "../logic/gameState";
import {
	applyGravity,
	jump as doJump,
	collide,
	handleGroundCollision,
	updateRotation,
	checkWallCollision,
} from "../logic/physics";
import {
	getObstacleGap,
	getGroundYAtX,
	scrollGroundSegments,
	generateGroundSegments,
	spawnObstacles,
	canPlaceObstacleAt,
} from "../logic/generation";

function createDuelState(width, viewportH, settings = {}) {
	const defaultGroundY = viewportH - 40;
	const initialSpeed = settings.initialSpeed ?? INITIAL_SPEED;
	const maxJumps = settings.maxJumps ?? 1;

	return {
		running: true,
		player1: { ...createInitialPlayer(defaultGroundY, maxJumps), alive: true },
		player2: { ...createInitialPlayer(defaultGroundY, maxJumps), alive: true },
		obstacles: [],
		distanceAcc: 0,
		score: 0,
		totalDistanceTraveled: 0,
		lastObstacleDistance: -150,
		nextObstacleAt: 250,
		lastLevelChangeDistance: -999,
		speed: initialSpeed,
		velocityApplied: {},
		groundSegments: [{ x: 0, w: width, y: defaultGroundY }],
		defaultGroundY,
		minGroundY: Math.max(40, viewportH - 150),
		maxGroundY: viewportH - 20,
		maxJumps,
		winner: null,
		p1CooldownEnd: 0,
		p2CooldownEnd: 0,
	};
}

export function useGameLoopDuel(width, height, settings = {}) {
	const viewportH = Math.floor(height / 2);
	const gravity = settings.gravity ?? GRAVITY;
	const jumpVelocity = settings.jumpVelocity ?? JUMP_VELOCITY;
	const maxJumps = settings.maxJumps ?? 1;

	const stateRef = useRef(createDuelState(width, viewportH, settings));
	const lastTimeRef = useRef(performance.now());

	const update = useCallback((now) => {
		const dt = Math.min(40, now - lastTimeRef.current);
		lastTimeRef.current = now;
		const state = stateRef.current;

		if (!state.running) return state;

		const frameMove = state.speed * (dt / 16);

		let player1 = state.player1.alive
			? applyGravity(state.player1, dt, gravity)
			: state.player1;
		let player2 = state.player2.alive
			? applyGravity(state.player2, dt, gravity)
			: state.player2;

		let distanceAcc = state.distanceAcc + frameMove;
		let totalDistanceTraveled = state.totalDistanceTraveled + frameMove;
		let score = state.score;

		while (distanceAcc >= STEP_DISTANCE) {
			distanceAcc -= STEP_DISTANCE;
			score += 1;
		}

		let groundSegments = scrollGroundSegments(state.groundSegments, frameMove);

		let p1Died = false;
		let p2Died = false;

		if (state.player1.alive && checkWallCollision(player1, groundSegments, frameMove)) {
			p1Died = true;
			player1 = { ...player1, alive: false };
		}
		if (state.player2.alive && checkWallCollision(player2, groundSegments, frameMove)) {
			p2Died = true;
			player2 = { ...player2, alive: false };
		}

		const genResult = generateGroundSegments(
			groundSegments, totalDistanceTraveled, player1.x, width,
			state.defaultGroundY, state.minGroundY, state.maxGroundY,
			state.lastObstacleDistance, state.speed, state.lastLevelChangeDistance,
		);

		groundSegments = genResult.segments;
		let lastLevelChangeDistance = genResult.lastLevelChangeDistance;
		let lastObstacleDistance = state.lastObstacleDistance;
		let nextObstacleAt = state.nextObstacleAt;
		let obstacles = [...state.obstacles];

		for (const spot of genResult.potentialObstacleSpots) {
			if (
				spot.segDistance >= nextObstacleAt &&
				canPlaceObstacleAt(spot.segDistance, lastLevelChangeDistance)
			) {
				const margin = spot.segment.w * 0.2;
				const ox = spot.segment.x + margin +
					Math.random() * (spot.segment.w - margin * 2);
				const { newObstacles } = spawnObstacles(
					ox, spot.segment.y, groundSegments,
					state.defaultGroundY, width, state.speed,
				);
				obstacles.push(...newObstacles);
				lastObstacleDistance = spot.segDistance;
				nextObstacleAt = spot.segDistance + getObstacleGap(state.speed);
			} else if (spot.segDistance >= nextObstacleAt) {
				nextObstacleAt = spot.segDistance + 150;
			}
		}

		const groundAtPlayer = getGroundYAtX(
			groundSegments, player1.x + player1.w / 2, state.defaultGroundY,
		);

		const p1OnCooldown = state.p1CooldownEnd > now;
		const p2OnCooldown = state.p2CooldownEnd > now;
		const p1EffectiveMaxJumps = p1OnCooldown ? 1 : maxJumps;
		const p2EffectiveMaxJumps = p2OnCooldown ? 1 : maxJumps;

		if (player1.alive) {
			player1 = handleGroundCollision(player1, groundAtPlayer, state.player1.onGround, p1EffectiveMaxJumps);
			player1 = updateRotation(player1, dt);
		}
		if (player2.alive) {
			player2 = handleGroundCollision(player2, groundAtPlayer, state.player2.onGround, p2EffectiveMaxJumps);
			player2 = updateRotation(player2, dt);
		}

		const remainingObstacles = [];
		for (const o of obstacles) {
			const moved = { ...o, x: o.x - frameMove };

			if (player1.alive && collide(player1, moved)) {
				p1Died = true;
				player1 = { ...player1, alive: false };
			}
			if (player2.alive && collide(player2, moved)) {
				p2Died = true;
				player2 = { ...player2, alive: false };
			}

			if (moved.x + moved.w >= 0) {
				remainingObstacles.push(moved);
			}
		}

		let winner = state.winner;
		let running = true;

		if (p1Died || p2Died) {
			if (p1Died && p2Died) winner = 'draw';
			else if (p1Died) winner = 'p2';
			else winner = 'p1';
			running = false;
		}

		let speed = state.speed;
		let velocityApplied = { ...state.velocityApplied };

		for (const t of VELOCITY_THRESHOLDS) {
			if (score >= t.score && !velocityApplied[t.score]) {
				speed += t.inc;
				velocityApplied[t.score] = true;
			}
		}

		stateRef.current = {
			...state,
			running, player1, player2,
			obstacles: remainingObstacles,
			groundSegments, distanceAcc, totalDistanceTraveled,
			score, speed, velocityApplied,
			lastObstacleDistance, nextObstacleAt, lastLevelChangeDistance,
			winner,
		};

		return stateRef.current;
	}, [width, viewportH, gravity, maxJumps]);

	const reset = useCallback(() => {
		stateRef.current = createDuelState(width, viewportH, settings);
		lastTimeRef.current = performance.now();
	}, [width, viewportH, settings]);

	const jumpP1 = useCallback(() => {
		const state = stateRef.current;
		const player = state.player1;
		const now = performance.now();
		const isOnCooldown = state.p1CooldownEnd > now;
		const jumpsRemaining = player.jumpsRemaining ?? 1;

		if (isOnCooldown && !player.onGround) return;

		if (state.running && player.alive && jumpsRemaining > 0) {
			const isDoubleJump = !player.onGround && jumpsRemaining === 1 && maxJumps > 1;
			const newCooldown = isDoubleJump ? now + DOUBLE_JUMP_COOLDOWN : state.p1CooldownEnd;

			stateRef.current = {
				...state,
				player1: { ...doJump(player, jumpVelocity), alive: true },
				p1CooldownEnd: newCooldown,
			};
		}
	}, [jumpVelocity, maxJumps]);

	const jumpP2 = useCallback(() => {
		const state = stateRef.current;
		const player = state.player2;
		const now = performance.now();
		const isOnCooldown = state.p2CooldownEnd > now;
		const jumpsRemaining = player.jumpsRemaining ?? 1;

		if (isOnCooldown && !player.onGround) return;

		if (state.running && player.alive && jumpsRemaining > 0) {
			const isDoubleJump = !player.onGround && jumpsRemaining === 1 && maxJumps > 1;
			const newCooldown = isDoubleJump ? now + DOUBLE_JUMP_COOLDOWN : state.p2CooldownEnd;

			stateRef.current = {
				...state,
				player2: { ...doJump(player, jumpVelocity), alive: true },
				p2CooldownEnd: newCooldown,
			};
		}
	}, [jumpVelocity, maxJumps]);

	return { stateRef, update, reset, jumpP1, jumpP2, viewportH };
}
