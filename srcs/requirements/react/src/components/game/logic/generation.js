import {
	STEP_DISTANCE,
	LEVEL_STEP_SIZE,
	SPIKE_SIZE,
	MIN_OBSTACLE_GAP,
	MAX_OBSTACLE_GAP,
	SAFE_DISTANCE_AFTER_LEVEL_CHANGE,
	SAFE_DISTANCE_BEFORE_LEVEL_CHANGE,
} from "../constants";

// calcula el gap entre obstaculos respecto a la velocidad (evitar muertes seguras)
export function getObstacleGap(speed) {
	const speedBonus = Math.max(0, (speed - 4) * 15);
	const min = MIN_OBSTACLE_GAP + speedBonus;
	const max = MAX_OBSTACLE_GAP + speedBonus * 0.5;
	return min + Math.random() * (max - min);
}

// calcular que el desnivel sea seguro también
export function shouldChangeLevelAt(distance, lastObstacleDistance, speed) {
	if (distance - lastObstacleDistance < SAFE_DISTANCE_BEFORE_LEVEL_CHANGE) {
		return false;
	}
	const speedFactor = Math.max(1, speed / 4);
	const basePeriod = 800 * speedFactor;
	const period = basePeriod + Math.random() * 400;
	return (
		Math.floor(distance / period) !==
		Math.floor((distance - STEP_DISTANCE) / period)
	);
}

// calcular si el gap es suficiente
export function canPlaceObstacleAt(distance, lastLevelChangeDistance) {
	return distance - lastLevelChangeDistance >= SAFE_DISTANCE_AFTER_LEVEL_CHANGE;
}

export function getGroundYAtX(groundSegments, x, defaultGroundY) {
	for (const s of groundSegments) {
		if (x >= s.x && x <= s.x + s.w) return s.y;
	}
	return groundSegments.length
		? groundSegments[groundSegments.length - 1].y
		: defaultGroundY;
}

export function getSegmentAtX(groundSegments, x, defaultGroundY, width) {
	for (const s of groundSegments) {
		if (x >= s.x && x < s.x + s.w) return s;
	}
	return groundSegments.length
		? groundSegments[groundSegments.length - 1]
		: { x: 0, w: width, y: defaultGroundY };
}

// spawn pinchos
export function spawnObstacles(spawnX, groundYOverride, groundSegments, defaultGroundY, width, speed) {
	const ox = typeof spawnX === "number" ? spawnX : width + 20;
	const segment = getSegmentAtX(groundSegments, ox, defaultGroundY, width);
	const baseGroundY =
		typeof groundYOverride === "number" ? groundYOverride : segment.y;

	const maxAllowed = speed < 4.2 ? 2 : 3;
	const roll = Math.random();
	let desiredCount = 1;
	if (roll < 0.4) {
		desiredCount = 1;
	} else if (roll < 0.8) {
		desiredCount = 2;
	} else {
		desiredCount = maxAllowed;
	}

	const segmentEnd = segment.x + segment.w;
	let maxSpikesInSegment = 0;

	for (let i = 0; i < desiredCount; i++) {
		const spikeStart = ox + i * SPIKE_SIZE;
		const spikeEnd = spikeStart + SPIKE_SIZE;
		if (spikeEnd <= segmentEnd) {
			maxSpikesInSegment++;
		} else {
			break;
		}
	}

	const actualCount = Math.max(1, Math.min(desiredCount, maxSpikesInSegment));
	const newObstacles = [];

	for (let i = 0; i < actualCount; i++) {
		const spikeX = ox + i * SPIKE_SIZE;
		newObstacles.push({
			x: spikeX,
			y: baseGroundY - SPIKE_SIZE,
			w: SPIKE_SIZE,
			h: SPIKE_SIZE,
		});
	}

	return { newObstacles, spawnedWidth: actualCount * SPIKE_SIZE };
}

// mover los segmentos de suelo hacia la izquierda
export function scrollGroundSegments(groundSegments, frameMove) {
	const updated = [];
	for (const seg of groundSegments) {
		const newX = seg.x - frameMove;
		if (newX + seg.w >= 0) {
			updated.push({ ...seg, x: newX });
		}
	}
	return updated;
}

// generar nuevos segmentos de suelo si es necesario
export function generateGroundSegments(
	groundSegments,
	totalDistanceTraveled,
	playerX,
	width,
	defaultGroundY,
	minGroundY,
	maxGroundY,
	lastObstacleDistance,
	speed,
	lastLevelChangeDistance,
) {
	const updatedSegments = [...groundSegments];
	let newLastLevelChangeDistance = lastLevelChangeDistance;
	const generatedObstacles = [];
	let obstacleDistanceUpdate = null;

	while (
		updatedSegments.length === 0 ||
		updatedSegments[updatedSegments.length - 1].x +
			updatedSegments[updatedSegments.length - 1].w <
			width + 200
	) {
		const lastSeg = updatedSegments[updatedSegments.length - 1] || {
			x: 0,
			w: 0,
			y: defaultGroundY,
		};
		const segW = STEP_DISTANCE;
		const segStartX = lastSeg.x + lastSeg.w;
		const segDistance = segStartX + totalDistanceTraveled - playerX;

		let newY = lastSeg.y;
		let levelChanged = false;

		if (shouldChangeLevelAt(segDistance, lastObstacleDistance, speed)) {
			const dir = Math.random() < 0.5 ? -1 : 1;
			newY = lastSeg.y + dir * LEVEL_STEP_SIZE;
			newY = Math.max(minGroundY, Math.min(maxGroundY, newY));

			if (newY !== lastSeg.y) {
				levelChanged = true;
				newLastLevelChangeDistance = segDistance;
			}
		}

		const newSeg = { x: segStartX, w: segW, y: newY };
		updatedSegments.push(newSeg);

		if (!levelChanged) {
			generatedObstacles.push({
				segDistance,
				segment: newSeg,
			});
		}
	}

	return {
		segments: updatedSegments,
		lastLevelChangeDistance: newLastLevelChangeDistance,
		potentialObstacleSpots: generatedObstacles,
	};
}
