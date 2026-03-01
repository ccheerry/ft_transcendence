//-random for star positions
function seededRandom(seed) {
	let s = seed;
	return () => {
		s = (s * 16807 + 0) % 2147483647;
		return s / 2147483647;
	};
}

let _starCache = null;
let _starCacheKey = '';

function getStars(width, height, count) {
	const key = `${width}|${height}|${count}`;
	if (_starCacheKey === key && _starCache) return _starCache;
	const rng = seededRandom(42);
	const stars = [];
	for (let i = 0; i < count; i++) {
		stars.push({
			x: rng() * width,
			y: rng() * height,
			r: 0.3 + rng() * 1.4,
			brightness: 0.3 + rng() * 0.7,
			twinkleSpeed: 0.5 + rng() * 2.0,
		});
	}
	_starCache = stars;
	_starCacheKey = key;
	return stars;
}

export function renderBackground(ctx, _textures, width, height, colors = {}, bgEffect = 'starfield', now = 0) {
	ctx.fillStyle = colors.background || '#000';
	ctx.fillRect(0, 0, width, height);

	if (bgEffect === 'neonSky') {
		renderNeonSkyBg(ctx, width, height, colors, now);
	} else if (bgEffect === 'crt') {
		renderCrtBg(ctx, width, height, colors, now);
	} else {
		renderStarfieldBg(ctx, width, height, colors, now);
	}
}

function renderStarfieldBg(ctx, width, height, colors, now) {
	// vertical gradient
	const grad = ctx.createLinearGradient(0, 0, 0, height);
	grad.addColorStop(0, colors.background || '#020010');
	grad.addColorStop(0.6, colors.bgAccent || '#0a0a2e');
	grad.addColorStop(1, colors.background || '#020010');
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, width, height);

	// nebula glow
	const nebulaColor = colors.bgNebula || 'rgba(79, 70, 229, 0.04)';
	const nebula = ctx.createRadialGradient(width * 0.7, height * 0.3, 0, width * 0.7, height * 0.3, width * 0.5);
	nebula.addColorStop(0, nebulaColor);
	nebula.addColorStop(1, 'transparent');
	ctx.fillStyle = nebula;
	ctx.fillRect(0, 0, width, height);

	// stars
	const stars = getStars(width, height, 120);
	const t = now * 0.001;
	for (const star of stars) {
		const twinkle = 0.6 + 0.4 * Math.sin(t * star.twinkleSpeed + star.x);
		const alpha = star.brightness * twinkle;
		ctx.fillStyle = colors.bgStar || `rgba(255, 255, 255, ${alpha})`;
		ctx.globalAlpha = alpha;
		ctx.beginPath();
		ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.globalAlpha = 1;
}

function renderNeonSkyBg(ctx, width, height, colors, now) {
	// dark gradient
	const grad = ctx.createLinearGradient(0, 0, 0, height);
	grad.addColorStop(0, colors.background || '#03000a');
	grad.addColorStop(0.5, colors.bgAccent || '#0a0a2a');
	grad.addColorStop(1, '#050515');
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, width, height);

	// glow
	const glow1 = ctx.createRadialGradient(width * 0.3, height * 0.25, 0, width * 0.3, height * 0.25, width * 0.45);
	glow1.addColorStop(0, colors.bgGlow1 || 'rgba(0, 255, 255, 0.06)');
	glow1.addColorStop(1, 'transparent');
	ctx.fillStyle = glow1;
	ctx.fillRect(0, 0, width, height);

	const glow2 = ctx.createRadialGradient(width * 0.75, height * 0.4, 0, width * 0.75, height * 0.4, width * 0.4);
	glow2.addColorStop(0, colors.bgGlow2 || 'rgba(255, 0, 255, 0.04)');
	glow2.addColorStop(1, 'transparent');
	ctx.fillStyle = glow2;
	ctx.fillRect(0, 0, width, height);

	// horizontal lines
	ctx.fillStyle = colors.bgLine || 'rgba(0, 255, 255, 0.03)';
	for (let y = 0; y < height; y += 6) {
		ctx.fillRect(0, y, width, 1);
	}

	// stars
	const stars = getStars(width, height, 60);
	const t = now * 0.001;
	for (const star of stars) {
		const twinkle = 0.5 + 0.5 * Math.sin(t * star.twinkleSpeed * 1.5 + star.x * 0.5);
		ctx.globalAlpha = star.brightness * twinkle * 0.6;
		ctx.fillStyle = '#00ffff';
		ctx.beginPath();
		ctx.arc(star.x, star.y, star.r * 0.7, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.globalAlpha = 1;

	// horizon glow
	const horizonGrad = ctx.createLinearGradient(0, height * 0.75, 0, height);
	horizonGrad.addColorStop(0, 'transparent');
	horizonGrad.addColorStop(1, 'rgba(0, 255, 255, 0.03)');
	ctx.fillStyle = horizonGrad;
	ctx.fillRect(0, 0, width, height);
}

function renderCrtBg(ctx, width, height, colors, now) {
	const grad = ctx.createLinearGradient(0, 0, 0, height);
	grad.addColorStop(0, colors.background || '#1a0f00');
	grad.addColorStop(0.5, colors.bgAccent || '#2d1b00');
	grad.addColorStop(1, colors.background || '#1a0f00');
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, width, height);

	// vignette (dark corners)
	const vignette = ctx.createRadialGradient(width / 2, height / 2, width * 0.25, width / 2, height / 2, width * 0.7);
	vignette.addColorStop(0, 'transparent');
	vignette.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, width, height);

	// scanlines
	for (let y = 0; y < height; y += 3) {
		ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
		ctx.fillRect(0, y, width, 1);
	}

	const glow = ctx.createRadialGradient(width / 2, height * 0.4, 0, width / 2, height * 0.4, width * 0.5);
	glow.addColorStop(0, colors.bgGlow || 'rgba(0, 255, 0, 0.015)');
	glow.addColorStop(1, 'transparent');
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, width, height);

	// horizontal interference lines
	const t = now * 0.0003;
	for (let i = 0; i < 3; i++) {
		const lineY = ((t * (80 + i * 30) + i * 200) % (height + 40)) - 20;
		const lineGrad = ctx.createLinearGradient(0, lineY - 10, 0, lineY + 10);
		lineGrad.addColorStop(0, 'transparent');
		lineGrad.addColorStop(0.5, 'rgba(0, 255, 0, 0.02)');
		lineGrad.addColorStop(1, 'transparent');
		ctx.fillStyle = lineGrad;
		ctx.fillRect(0, lineY - 10, width, 20);
	}
}

export function renderGround(ctx, _textures, groundSegments, height, colors = {}, groundEffect = 'grid') {
	const applyEffect = (rx, ry, rw, rh) => {
		ctx.save();
		ctx.beginPath();
		ctx.rect(rx, ry, rw, rh);
		ctx.clip();
		if (groundEffect === 'neonGrid') {
			renderNeonGroundEffect(ctx, rx, ry, rw, rh, colors);
		} else if (groundEffect === 'scanlines') {
			renderRetroGroundEffect(ctx, rx, ry, rw, rh, colors);
		} else {
			renderClassicGroundEffect(ctx, rx, ry, rw, rh, colors);
		}
		ctx.restore();
	};

	const edgeColor = colors.groundEdge || 'rgba(79, 70, 229, 0.25)';

	for (let i = 0; i < groundSegments.length; i++) {
		const s = groundSegments[i];
		const sx = Math.round(s.x);
		const sy = Math.round(s.y);
		const sw = Math.round(s.w);
		const sh = height - sy;

		ctx.fillStyle = colors.ground || "#111";
		ctx.fillRect(sx, sy, sw, sh);
		applyEffect(sx, sy, sw, sh);
	}

	// connecting walls
	for (let i = 0; i < groundSegments.length; i++) {
		const s = groundSegments[i];
		const sx = Math.round(s.x);
		const sy = Math.round(s.y);
		const sw = Math.round(s.w);

		ctx.fillStyle = edgeColor;
		ctx.fillRect(sx, sy, sw, 2);

		const next = groundSegments[i + 1];
		if (next) {
			const ny = Math.round(next.y);
			if (ny !== sy) {
				const wallX = sx + sw;
				const wallTop = Math.min(sy, ny);
				const wallBottom = Math.max(sy, ny);
				const wallH = wallBottom - wallTop;

				ctx.fillStyle = colors.ground || "#111";
				ctx.fillRect(wallX - 1, wallTop, 3, wallH);
				applyEffect(wallX - 1, wallTop, 3, wallH);

				ctx.fillStyle = edgeColor;
				ctx.fillRect(wallX, wallTop, 2, wallH);
			}
		}
	}
}

function renderClassicGroundEffect(ctx, sx, sy, sw, sh, colors) {
	const gridSize = 24;
	const lineColor = colors.groundLine || 'rgba(79, 70, 229, 0.12)';

	// subtle gradient from top
	const grad = ctx.createLinearGradient(0, sy, 0, sy + sh);
	grad.addColorStop(0, colors.groundAccent || '#1a1a2e');
	grad.addColorStop(1, colors.ground || '#111');
	ctx.fillStyle = grad;
	ctx.fillRect(sx, sy, sw, sh);

	// grid lines
	ctx.strokeStyle = lineColor;
	ctx.lineWidth = 0.5;

	// horizontal lines
	for (let y = sy; y < sy + sh; y += gridSize) {
		ctx.beginPath();
		ctx.moveTo(sx, y);
		ctx.lineTo(sx + sw, y);
		ctx.stroke();
	}

	// vertical lines
	for (let x = sx; x < sx + sw; x += gridSize) {
		ctx.beginPath();
		ctx.moveTo(x, sy);
		ctx.lineTo(x, sy + sh);
		ctx.stroke();
	}
}

function renderNeonGroundEffect(ctx, sx, sy, sw, sh, colors) {
	const edgeColor = colors.groundEdge || 'rgba(0, 255, 255, 0.6)';
	const gridSize = 28;

	// dark base with slight gradient
	const grad = ctx.createLinearGradient(0, sy, 0, sy + sh);
	grad.addColorStop(0, colors.groundAccent || '#1a1a3a');
	grad.addColorStop(0.4, colors.ground || '#0d0d2b');
	grad.addColorStop(1, '#050510');
	ctx.fillStyle = grad;
	ctx.fillRect(sx, sy, sw, sh);

	// perspective grid - horizontal lines get further apart as they go down
	ctx.lineWidth = 0.6;
	let yOff = 0;
	let spacing = 8;
	let i = 0;
	while (yOff < sh) {
		const alpha = Math.max(0.03, 0.18 - i * 0.015);
		ctx.strokeStyle = `rgba(0, 255, 255, ${alpha})`;
		ctx.beginPath();
		ctx.moveTo(sx, sy + yOff);
		ctx.lineTo(sx + sw, sy + yOff);
		ctx.stroke();
		spacing = Math.min(spacing * 1.15, 40);
		yOff += spacing;
		i++;
	}

	// vertical lines
	ctx.lineWidth = 0.5;
	for (let x = sx; x < sx + sw; x += gridSize) {
		const xAlpha = 0.08 + Math.sin(x * 0.02) * 0.04;
		ctx.strokeStyle = `rgba(0, 255, 255, ${xAlpha})`;
		ctx.beginPath();
		ctx.moveTo(x, sy);
		ctx.lineTo(x, sy + sh);
		ctx.stroke();
	}

	// glow on top edge
	const glowGrad = ctx.createLinearGradient(0, sy, 0, sy + 20);
	glowGrad.addColorStop(0, edgeColor);
	glowGrad.addColorStop(1, 'transparent');
	ctx.fillStyle = glowGrad;
	ctx.fillRect(sx, sy, sw, 20);
}

function renderRetroGroundEffect(ctx, sx, sy, sw, sh, colors) {
	const lineColor = colors.groundLine || 'rgba(0, 255, 0, 0.08)';
	const edgeColor = colors.groundEdge || 'rgba(0, 255, 0, 0.4)';

	// warm gradient
	const grad = ctx.createLinearGradient(0, sy, 0, sy + sh);
	grad.addColorStop(0, colors.groundAccent || '#4a2c00');
	grad.addColorStop(1, colors.ground || '#3a2200');
	ctx.fillStyle = grad;
	ctx.fillRect(sx, sy, sw, sh);

	// CRT-style scanlines
	for (let y = sy; y < sy + sh; y += 3) {
		ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
		ctx.fillRect(sx, y, sw, 1);
	}

	// horizontal accent lines every 16px
	ctx.strokeStyle = lineColor;
	ctx.lineWidth = 1;
	for (let y = sy; y < sy + sh; y += 16) {
		ctx.beginPath();
		ctx.moveTo(sx, y);
		ctx.lineTo(sx + sw, y);
		ctx.stroke();
	}

	// phosphor glow on top edge
	const glowGrad = ctx.createLinearGradient(0, sy, 0, sy + 12);
	glowGrad.addColorStop(0, edgeColor);
	glowGrad.addColorStop(1, 'transparent');
	ctx.fillStyle = glowGrad;
	ctx.fillRect(sx, sy, sw, 12);
}

// Renderiza el jugador con rotacion
export function renderPlayer(ctx, textures, player, running, colors = {}, filter = null) {
	const playerTex = running ? textures?.player : (textures?.playerDead || textures?.player);
	const centerX = player.x + player.w / 2;
	const centerY = Math.round(player.y) + player.h / 2;

	ctx.save();
	ctx.translate(centerX, centerY);
	ctx.rotate(player.rotation);
	if (filter) ctx.filter = filter;

	if (playerTex?.loaded) {
		ctx.drawImage(
			playerTex.img,
			-player.w / 2,
			-player.h / 2,
			player.w,
			player.h,
		);
	} else {
		ctx.fillStyle = running ? (colors.player || "#4f46e5") : (colors.playerDead || "#c026d3");
		ctx.fillRect(-player.w / 2, -player.h / 2, player.w, player.h);
	}
	ctx.restore();
}

export function renderObstacles(ctx, textures, obstacles, colors = {}) {
	obstacles.forEach((o) => {
		if (textures?.spike?.loaded) {
			ctx.drawImage(
				textures.spike.img,
				Math.round(o.x),
				Math.round(o.y),
				o.w,
				o.h,
			);
		} else {
			ctx.fillStyle = colors.spike || "#ef4444";
			ctx.fillRect(Math.round(o.x), Math.round(o.y), o.w, o.h);
		}
	});
}

export function renderScore(ctx, score, colors = {}, label = 'Score') {
	const text = Math.floor(score).toString();
	const x = 14;
	const y = 12;

	ctx.save();
	ctx.textBaseline = "alphabetic";
	ctx.textAlign = "left";

	// score number big
	ctx.font = "700 22px Inter, ui-sans-serif, system-ui, sans-serif";
	ctx.fillStyle = colors.text || "#fff";
	ctx.fillText(text, x, y + 22);

	// label small below
	ctx.font = "500 10px Inter, ui-sans-serif, system-ui, sans-serif";
	ctx.fillStyle = "rgba(255,255,255,0.35)";
	ctx.fillText(label.toUpperCase(), x, y + 36);

	ctx.restore();
}

// indicador de doble saltos
export function renderJumpIndicator(ctx, player, maxJumps, colors = {}, cooldownEnd = 0, now = 0, texts = {}, canvasWidth = 800) {
	if (maxJumps <= 1) return;

	const dotSize = 7;
	const dotGap = 6;
	const pillPadH = 14;
	const pillH = 26;
	const y = 12;

	const isOnCooldown = cooldownEnd > now;
	const cooldownRemaining = isOnCooldown ? Math.ceil((cooldownEnd - now) / 1000) : 0;

	ctx.save();
	ctx.textBaseline = "middle";
	ctx.textAlign = "center";

	if (isOnCooldown) {
		const cdText = `${texts.doubleJumpCooldown || 'Double jump'}: ${cooldownRemaining}s`;
		ctx.font = "500 11px Inter, ui-sans-serif, system-ui, sans-serif";
		const textW = ctx.measureText(cdText).width;
		const pillW = textW + pillPadH * 2;
		const px = (canvasWidth - pillW) / 2;

		ctx.beginPath();
		ctx.roundRect(px, y, pillW, pillH, pillH / 2);
		ctx.fillStyle = "rgba(0,0,0,0.35)";
		ctx.fill();

		ctx.fillStyle = "rgba(255, 180, 180, 0.8)";
		ctx.fillText(cdText, canvasWidth / 2, y + pillH / 2);
		ctx.restore();
		return;
	}

	const jumpsRemaining = player.jumpsRemaining ?? maxJumps;
	const totalDotsW = maxJumps * dotSize + (maxJumps - 1) * dotGap;
	const pillW = totalDotsW + pillPadH * 2;
	const px = (canvasWidth - pillW) / 2;

	ctx.beginPath();
	ctx.roundRect(px, y, pillW, pillH, pillH / 2);
	ctx.fillStyle = "rgba(0,0,0,0.35)";
	ctx.fill();

	const dotsStartX = px + pillPadH;
	for (let i = 0; i < maxJumps; i++) {
		const dx = dotsStartX + i * (dotSize + dotGap) + dotSize / 2;
		const dy = y + pillH / 2;

		if (i < jumpsRemaining) {
			ctx.fillStyle = colors.player || "#4f46e5";
		} else {
			ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
		}
		ctx.beginPath();
		ctx.arc(dx, dy, dotSize / 2, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}


export function renderGameOver(ctx, width, height, texts = {}, overlayAlpha = 0.6, score = 0, colors = {}) {
	ctx.fillStyle = `rgba(0,0,0,${overlayAlpha})`;
	ctx.fillRect(0, 0, width, height);

	const cx = width / 2;
	const cy = height / 2;
	const cardW = 220;
	const cardH = 140;
	const cardX = cx - cardW / 2;
	const cardY = cy - cardH / 2;
	const cardR = 14;

	ctx.save();

	ctx.beginPath();
	ctx.roundRect(cardX, cardY, cardW, cardH, cardR);
	ctx.fillStyle = "rgba(11,18,32,0.88)";
	ctx.fill();
	ctx.strokeStyle = "rgba(255,255,255,0.05)";
	ctx.lineWidth = 1;
	ctx.stroke();

	ctx.textAlign = "center";
	ctx.textBaseline = "middle";

	ctx.font = "700 24px Inter, ui-sans-serif, system-ui, sans-serif";
	ctx.fillStyle = "#e6eef8";
	ctx.fillText(texts.gameOver || 'Game Over', cx, cy - 30);

	ctx.font = "700 32px Inter, ui-sans-serif, system-ui, sans-serif";
	ctx.fillStyle = colors.player || "rgba(79,70,229,0.9)";
	ctx.fillText((texts.score || 'points') + ": " + Math.floor(score).toString(), cx, cy + 10);

	ctx.font = "400 12px Inter, ui-sans-serif, system-ui, sans-serif";
	ctx.fillStyle = "rgba(154,166,189,0.5)";
	ctx.fillText(texts.restart || 'Click or Space to restart', cx, cy + 46);

	ctx.textAlign = "start";
	ctx.textBaseline = "alphabetic";
	ctx.restore();
}

// p1 and p2 overlays

function drawSpacebarIcon(ctx, x, y, color) {
	const w = 30;
	const h = 10;
	const r = 2.5;
	const ix = x - w / 2;
	const iy = y - h / 2;

	ctx.save();
	ctx.strokeStyle = color;
	ctx.lineWidth = 1;
	ctx.lineJoin = 'round';

	// spacebar outline
	ctx.beginPath();
	ctx.roundRect(ix, iy, w, h, r);
	ctx.stroke();

	ctx.fillStyle = hexToRgba(color, 0.1);
	ctx.fill();

	ctx.strokeStyle = color;
	ctx.lineWidth = 1.2;
	ctx.lineCap = 'round';
	const dashW = 4;
	const gap = 2.5;
	const totalW = dashW * 3 + gap * 2;
	const startX = x - totalW / 2;
	for (let i = 0; i < 3; i++) {
		const dx = startX + i * (dashW + gap);
		ctx.beginPath();
		ctx.moveTo(dx, y);
		ctx.lineTo(dx + dashW, y);
		ctx.stroke();
	}

	ctx.restore();
}

function drawMouseClickIcon(ctx, x, y, color) {
	ctx.save();
	ctx.translate(x, y);

	const w = 10;
	const h = 14;
	const topR = 5;
	const botR = 3;

	// mouse
	ctx.strokeStyle = color;
	ctx.lineWidth = 1;
	ctx.lineJoin = 'round';

	ctx.beginPath();
	ctx.moveTo(-w / 2, 0);
	ctx.arcTo(-w / 2, -h / 2, 0, -h / 2, topR);
	ctx.arcTo(w / 2, -h / 2, w / 2, 0, topR);
	ctx.lineTo(w / 2, h / 2 - botR);
	ctx.arcTo(w / 2, h / 2, 0, h / 2, botR);
	ctx.arcTo(-w / 2, h / 2, -w / 2, 0, botR);
	ctx.closePath();
	ctx.stroke();

	ctx.fillStyle = hexToRgba(color, 0.08);
	ctx.fill();

	ctx.beginPath();
	ctx.moveTo(-0.3, -h / 2 + 1.5);
	ctx.arcTo(-w / 2 + 0.5, -h / 2 + 0.5, -w / 2 + 0.5, 0, topR - 1);
	ctx.lineTo(-w / 2 + 0.5, 0);
	ctx.lineTo(-0.3, 0);
	ctx.closePath();
	ctx.fillStyle = hexToRgba(color, 0.3);
	ctx.fill();

	ctx.strokeStyle = hexToRgba(color, 0.4);
	ctx.lineWidth = 0.7;
	ctx.beginPath();
	ctx.moveTo(0, -h / 2 + 3);
	ctx.lineTo(0, -0.5);
	ctx.stroke();

	ctx.fillStyle = color;
	ctx.beginPath();
	ctx.roundRect(-1, -h / 2 + 4, 2, 3, 1);
	ctx.fill();

	ctx.restore();
}

export function renderPlayerBadge(ctx, canvasWidth, isP2, colors) {
	const color = isP2
		? (colors.player2 || '#f97316')
		: (colors.player || '#4f46e5');
	const label = isP2 ? 'P2' : 'P1';

	const badgeH = 22;
	const iconW = isP2 ? 14 : 34;
	const labelFont = "700 11px Inter, ui-sans-serif, system-ui, sans-serif";

	ctx.save();
	ctx.font = labelFont;
	const labelW = ctx.measureText(label).width;

	const padH = 8;
	const gap = 6;
	const totalW = padH + labelW + gap + iconW + padH;
	const bx = canvasWidth - totalW - 10;
	const by = 10;
	const r = badgeH / 2;

	ctx.beginPath();
	ctx.roundRect(bx, by, totalW, badgeH, r);
	ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
	ctx.fill();

	ctx.strokeStyle = hexToRgba(color, 0.35);
	ctx.lineWidth = 1;
	ctx.stroke();

	ctx.font = labelFont;
	ctx.textAlign = 'left';
	ctx.textBaseline = 'middle';
	ctx.fillStyle = color;
	ctx.fillText(label, bx + padH, by + badgeH / 2);

	const iconX = bx + padH + labelW + gap + iconW / 2;
	const iconY = by + badgeH / 2;

	if (isP2) {
		drawMouseClickIcon(ctx, iconX, iconY, color);
	} else {
		drawSpacebarIcon(ctx, iconX, iconY, color);
	}

	ctx.restore();
}

function hexToRgba(hex, alpha) {
	if (hex.startsWith('rgba') || hex.startsWith('rgb')) {
		return hex.replace(')', `, ${alpha})`).replace('rgb(', 'rgba(');
	}
	const h = hex.replace('#', '');
	const bigint = parseInt(h, 16);
	const r = (bigint >> 16) & 255;
	const g = (bigint >> 8) & 255;
	const b = bigint & 255;
	return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// particulas muerte

const PARTICLE_COUNT = 35;
const PARTICLE_LIFETIME = 750;  // ms
const GAME_OVER_DELAY = 500;    // ms before overlay

export function spawnDeathParticles(player, colors = {}, textures = {}) {
	const cx = player.x + player.w / 2;
	const cy = Math.round(player.y) + player.h / 2;
	const baseColor = colors.player || "#4f46e5";
	const deadColor = colors.playerDead || "#c026d3";
	const particles = [];

	const playerTex = textures?.player;
	const hasTexture = playerTex?.loaded && playerTex.img;
	const texImg = hasTexture ? playerTex.img : null;
	const texW = texImg ? texImg.naturalWidth || texImg.width : 0;
	const texH = texImg ? texImg.naturalHeight || texImg.height : 0;

	const gridCols = 5;
	const gridRows = 5;
	const cellW = texW / gridCols;
	const cellH = texH / gridRows;

	for (let i = 0; i < PARTICLE_COUNT; i++) {
		const angle = (Math.PI * 2 * i) / PARTICLE_COUNT + (Math.random() - 0.5) * 1.0;
		const speed = 1.0 + Math.random() * 2.5;
		const size = 3 + Math.random() * 5;

		const col = Math.floor(Math.random() * gridCols);
		const row = Math.floor(Math.random() * gridRows);

		const life = PARTICLE_LIFETIME * (0.5 + Math.random() * 0.5);

		particles.push({
			x: cx + (Math.random() - 0.5) * player.w * 0.5,
			y: cy + (Math.random() - 0.5) * player.h * 0.5,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed - 1.5 - Math.random() * 1.5,
			size,
			baseSize: size,
			rotation: Math.random() * Math.PI * 2,
			rotationSpeed: (Math.random() - 0.5) * 0.4,
			color: Math.random() > 0.4 ? baseColor : deadColor,
			alpha: 1,
			life,
			age: 0,
			texImg,
			sx: col * cellW,
			sy: row * cellH,
			sw: cellW,
			sh: cellH,
		});
	}

	return { particles, startTime: performance.now() };
}

export function updateAndRenderDeathParticles(ctx, deathAnim, dt) {
	if (!deathAnim || !deathAnim.particles.length) return false;

	const elapsed = performance.now() - deathAnim.startTime;
	const t = dt / 16;

	for (const p of deathAnim.particles) {
		p.age += dt;
		p.x += p.vx * t;
		p.y += p.vy * t;
		p.vy += 0.25 * t;   // gravedad
		p.vx *= 0.99;        // mini deslice horizontal
		p.rotation += p.rotationSpeed * t;

		const lifeRatio = Math.min(p.age / p.life, 1);
		p.alpha = Math.max(0, 1 - lifeRatio * lifeRatio * lifeRatio);
		p.size = p.baseSize * (1 - lifeRatio * 0.4); // efecto estrechamiento
	}

	for (const p of deathAnim.particles) {
		if (p.alpha <= 0.01) continue;
		ctx.save();
		ctx.globalAlpha = p.alpha;
		ctx.translate(p.x, p.y);
		ctx.rotate(p.rotation);
		if (p.texImg) {
			ctx.drawImage(
				p.texImg,
				p.sx, p.sy, p.sw, p.sh,
				-p.size / 2, -p.size / 2, p.size, p.size,
			);
		} else {
			ctx.fillStyle = p.color;
			ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
		}
		ctx.restore();
	}

	ctx.globalAlpha = 1;
	return elapsed >= PARTICLE_LIFETIME;
}

export function getDeathAnimProgress(deathAnim) {
	if (!deathAnim) return 1;
	const elapsed = performance.now() - deathAnim.startTime;
	return Math.min(elapsed / PARTICLE_LIFETIME, 1);
}

export function shouldShowGameOver(deathAnim) {
	if (!deathAnim) return true;
	return (performance.now() - deathAnim.startTime) >= GAME_OVER_DELAY;
}
