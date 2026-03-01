import { useRef, useCallback } from "react";
import { VELOCITY_THRESHOLDS, STEP_DISTANCE, GRAVITY, JUMP_VELOCITY, DOUBLE_JUMP_COOLDOWN } from "../constants";
import { createInitialGameState, resetGameState } from "../logic/gameState";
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

export function useGameLoop(width, height, settings = {}) {
	const gravity = settings.gravity ?? GRAVITY;
	const jumpVelocity = settings.jumpVelocity ?? JUMP_VELOCITY;
	const maxJumps = settings.maxJumps ?? 1;

	const stateRef = useRef(createInitialGameState(width, height, settings));
	const lastTimeRef = useRef(performance.now());

	const update = useCallback(
		(now) => {
			const dt = Math.min(40, now - lastTimeRef.current);
			lastTimeRef.current = now;
			const state = stateRef.current;

			if (!state.running) return state;

			const frameMove = state.speed * (dt / 16);

			// aplicar fisica al player
			let player = applyGravity(state.player, dt, gravity);

			// sumar distancia y puntuacion
			let distanceAcc = state.distanceAcc + frameMove;
			let totalDistanceTraveled = state.totalDistanceTraveled + frameMove;
			let score = state.score;

			while (distanceAcc >= STEP_DISTANCE) {
				distanceAcc -= STEP_DISTANCE;
				score += 1;
			}

			// mover segmentos de suelo (efecto de avance)
			let groundSegments = scrollGroundSegments(state.groundSegments, frameMove);

			// muerte si colisiona con desnivel
			if (checkWallCollision(player, groundSegments, frameMove)) {
				stateRef.current = { ...state, running: false };
				return stateRef.current;
			}

			// generar nuevos segmentos de suelo
			const genResult = generateGroundSegments(
				groundSegments,
				totalDistanceTraveled,
				player.x,
				width,
				state.defaultGroundY,
				state.minGroundY,
				state.maxGroundY,
				state.lastObstacleDistance,
				state.speed,
				state.lastLevelChangeDistance,
			);

			groundSegments = genResult.segments;
			let lastLevelChangeDistance = genResult.lastLevelChangeDistance;
			let lastObstacleDistance = state.lastObstacleDistance;
			let nextObstacleAt = state.nextObstacleAt;
			let obstacles = [...state.obstacles];

			// generar obstaculos si es seguro
			for (const spot of genResult.potentialObstacleSpots) {
				if (
					spot.segDistance >= nextObstacleAt &&
					canPlaceObstacleAt(spot.segDistance, lastLevelChangeDistance)
				) {
					const margin = spot.segment.w * 0.2;
					const ox =
						spot.segment.x +
						margin +
						Math.random() * (spot.segment.w - margin * 2);

					const { newObstacles } = spawnObstacles(
						ox,
						spot.segment.y,
						groundSegments,
						state.defaultGroundY,
						width,
						state.speed,
					);

					obstacles.push(...newObstacles);
					lastObstacleDistance = spot.segDistance;
					nextObstacleAt = spot.segDistance + getObstacleGap(state.speed);
				} else if (spot.segDistance >= nextObstacleAt) {
					nextObstacleAt = spot.segDistance + 150;
				}
			}

			// colision con suelo
			const playerCenterX = player.x + player.w / 2;
			const groundAtPlayer = getGroundYAtX(
				groundSegments,
				playerCenterX,
				state.defaultGroundY,
			);
			const wasOnGround = state.player.onGround;
			// si el cooldown está activo, solo permitir 1 salto al aterrizar
			const isDoubleJumpOnCooldown = state.doubleJumpCooldownEnd > now;
			const effectiveMaxJumps = isDoubleJumpOnCooldown ? 1 : maxJumps;
			player = handleGroundCollision(player, groundAtPlayer, wasOnGround, effectiveMaxJumps);

			// actualizar rotacion en aire
			player = updateRotation(player, dt);

			// mover obstaculos y detectar colisiones
			let running = true;
			const remainingObstacles = [];

			for (const o of obstacles) {
				const movedObstacle = { ...o, x: o.x - frameMove };

				if (collide(player, movedObstacle)) {
					running = false;
				}

				if (movedObstacle.x + movedObstacle.w >= 0) {
					remainingObstacles.push(movedObstacle);
				}
			}

			if (!running) {
				stateRef.current = { ...state, running: false };
				return stateRef.current;
			}

			// comprobar si se tiene que aumentar la velocidad
			let speed = state.speed;
			let velocityApplied = { ...state.velocityApplied };
			let velocityMessageEnd = state.velocityMessageEnd;

			for (const t of VELOCITY_THRESHOLDS) {
				if (score >= t.score && !velocityApplied[t.score]) {
					speed += t.inc;
					velocityApplied[t.score] = true;
					velocityMessageEnd = now + 1600;
				}
			}

			// actualizar estado
			stateRef.current = {
				...state,
				running,
				player,
				obstacles: remainingObstacles,
				groundSegments,
				distanceAcc,
				totalDistanceTraveled,
				score,
				speed,
				velocityApplied,
				velocityMessageEnd,
				lastObstacleDistance,
				nextObstacleAt,
				lastLevelChangeDistance,
			};

			return stateRef.current;
		},
		[width, height],
	);

	const reset = useCallback(() => {
		stateRef.current = resetGameState(width, height, settings);
		lastTimeRef.current = performance.now();
	}, [width, height, settings]);

	const jump = useCallback(() => {
		const state = stateRef.current;
		const player = state.player;
		const now = performance.now();
		const isDoubleJumpOnCooldown = state.doubleJumpCooldownEnd > now;
		const jumpsRemaining = player.jumpsRemaining ?? 1;

		// si está en cooldown, solo permitir saltar si está en el suelo
		if (isDoubleJumpOnCooldown && !player.onGround) return;

		if (state.running && jumpsRemaining > 0) {
			// detectar si este es el doble salto
			const isDoubleJump = !player.onGround && jumpsRemaining === 1 && maxJumps > 1;
			const newCooldownEnd = isDoubleJump ? now + DOUBLE_JUMP_COOLDOWN : state.doubleJumpCooldownEnd;

			stateRef.current = {
				...state,
				player: doJump(player, jumpVelocity),
				doubleJumpCooldownEnd: newCooldownEnd,
			};
		}
	}, [jumpVelocity, maxJumps]);

	return { stateRef, update, reset, jump };
}
