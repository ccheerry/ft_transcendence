import { GRAVITY, JUMP_VELOCITY } from "../constants";

// gravedad y movimiento vertical
export function applyGravity(player, dt, gravity = GRAVITY) {
	const newVy = player.vy + gravity * (dt / 16);
	const newY = player.y + newVy * (dt / 16);
	return { ...player, vy: newVy, y: newY };
}

export function jump(player, jumpVelocity = JUMP_VELOCITY) {
	const jumpsRemaining = player.jumpsRemaining ?? 1;
	if (jumpsRemaining <= 0) return player;

	return {
		...player,
		vy: jumpVelocity,
		onGround: false,
		jumpsRemaining: jumpsRemaining - 1,
		targetRotation: player.rotation + Math.PI / 2,
		fastRotation: false,
	};
}

// colisión entre dos rectangulos
export function collide(a, b) {
	return !(
		a.x + a.w < b.x ||
		a.x > b.x + b.w ||
		a.y + a.h < b.y ||
		a.y > b.y + b.h
	);
}

// colisión con el suelo y manejar rotacion
export function handleGroundCollision(player, groundY, wasOnGround, maxJumps = 1) {
	if (player.y + player.h >= groundY) {
		const wasInAir = !player.onGround;
		let newRotation = player.rotation;
		let newTargetRotation = player.targetRotation;

		if (wasInAir) {
			newRotation = Math.round(player.rotation / (Math.PI / 2)) * (Math.PI / 2);
			newTargetRotation = newRotation;
		}

		return {
			...player,
			y: groundY - player.h,
			vy: 0,
			onGround: true,
			jumpsRemaining: maxJumps,
			rotation: newRotation,
			targetRotation: newTargetRotation,
		};
	}

	// desnivel
	if (wasOnGround && player.y + player.h < groundY) {
		return {
			...player,
			onGround: false,
			targetRotation: player.rotation + Math.PI / 2,
			fastRotation: true,
		};
	}

	return { ...player, onGround: false };
}

// rotar en el aire
export function updateRotation(player, dt) {
	if (player.onGround || player.rotation >= player.targetRotation) {
		return player;
	}

	const rotationSpeed = (player.fastRotation ? 0.18 : 0.045) * (dt / 16);
	const newRotation = Math.min(
		player.rotation + rotationSpeed,
		player.targetRotation,
	);

	return { ...player, rotation: newRotation };
}

// colisión con desnivel
export function checkWallCollision(player, groundSegments, frameMove) {
	for (let i = 0; i < groundSegments.length - 1; i++) {
		const a = groundSegments[i];
		const b = groundSegments[i + 1];

		if (b.y < a.y) {
			const wallXNow = b.x;
			const wallXPrev = b.x + frameMove;
			const playerFrontX = player.x + player.w;
			const crossedFrontThisFrame =
				wallXPrev > playerFrontX && wallXNow <= playerFrontX;

			if (crossedFrontThisFrame) {
				const wallTop = b.y;
				const wallBottom = a.y;
				const verticalOverlap =
					player.y + player.h > wallTop && player.y < wallBottom;

				if (verticalOverlap) {
					return true;
				}
			}
		}
	}
	return false;
}
