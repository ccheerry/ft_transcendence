import React, { useRef, useEffect, useState, useCallback } from "react";
import { useTextureLoader } from "./hooks/useTextureLoader";
import { useGameLoopDuel } from "./hooks/useGameLoopDuel";
import { getTheme } from "./themes";
import {
	renderBackground,
	renderGround,
	renderPlayer,
	renderObstacles,
	renderScore,
	renderJumpIndicator,
	renderPlayerBadge,
	spawnDeathParticles,
	updateAndRenderDeathParticles,
	shouldShowGameOver,
} from "./rendering/renderer";

const FS_ICON = (
	<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
		<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
	</svg>
);

const FS_EXIT_ICON = (
	<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
		<path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
	</svg>
);

export default function DuelGame({
	width = 960,
	height = 540,
	settings = {},
	texts = {},
	onGameOver = null,
}) {
	const canvasRef = useRef(null);
	const wrapperRef = useRef(null);
	const deathAnimP1Ref = useRef(null);
	const deathAnimP2Ref = useRef(null);
	const wasP1AliveRef = useRef(true);
	const wasP2AliveRef = useRef(true);
	const wasRunningRef = useRef(true);
	const lastLoopTimeRef = useRef(performance.now());
	const [isFullscreen, setIsFullscreen] = useState(false);

	const theme = settings.theme || 'classic';
	const themeData = getTheme(theme);
	const colors = themeData.colors;
	const textures = useTextureLoader(theme);
	const { stateRef, update, reset, jumpP1, jumpP2, viewportH } =
		useGameLoopDuel(width, height, settings);

	const toggleFullscreen = useCallback(() => {
		const el = wrapperRef.current;
		if (!el) return;
		const isFs = document.fullscreenElement || document.webkitFullscreenElement;
		if (!isFs) {
			const req = el.requestFullscreen || el.webkitRequestFullscreen;
			if (req) req.call(el).catch(() => {});
		} else {
			const exit = document.exitFullscreen || document.webkitExitFullscreen;
			if (exit) exit.call(document).catch(() => {});
		}
	}, []);

	useEffect(() => {
		function onFsChange() {
			setIsFullscreen(!!(document.fullscreenElement || document.webkitFullscreenElement));
		}
		document.addEventListener('fullscreenchange', onFsChange);
		document.addEventListener('webkitfullscreenchange', onFsChange);
		return () => {
			document.removeEventListener('fullscreenchange', onFsChange);
			document.removeEventListener('webkitfullscreenchange', onFsChange);
		};
	}, []);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;

		const ctx = canvas.getContext("2d");
		let p1InputHeld = false;
		let p2InputHeld = false;

		function syncSize() {
			const dpr = window.devicePixelRatio || 1;
			const rect = canvas.getBoundingClientRect();
			const bufW = Math.round(rect.width * dpr);
			const bufH = Math.round(rect.height * dpr);
			if (canvas.width !== bufW || canvas.height !== bufH) {
				canvas.width = bufW;
				canvas.height = bufH;
			}
			ctx.setTransform(bufW / width, 0, 0, bufH / height, 0, 0);
		}

		syncSize();

		function handleRestart() {
			const p1Done = !deathAnimP1Ref.current || shouldShowGameOver(deathAnimP1Ref.current);
			const p2Done = !deathAnimP2Ref.current || shouldShowGameOver(deathAnimP2Ref.current);
			if (!p1Done && !p2Done) return false;
			deathAnimP1Ref.current = null;
			deathAnimP2Ref.current = null;
			wasP1AliveRef.current = true;
			wasP2AliveRef.current = true;
			wasRunningRef.current = true;
			reset();
			return true;
		}

		function onKeyDown(e) {
			const tag = e.target.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;
			if (e.code === "Space" || e.key === " " || e.code === "KeyW" || e.code === "ArrowUp") {
				e.preventDefault();
				if (!stateRef.current.running) {
					handleRestart();
					return;
				}
				if (!e.repeat && !p1InputHeld) {
					p1InputHeld = true;
					jumpP1();
				} else if (e.repeat) {
					p1InputHeld = true;
				}
			}
		}

		function onKeyUp(e) {
			if (e.code === "Space" || e.key === " " || e.code === "KeyW" || e.code === "ArrowUp") {
				p1InputHeld = false;
			}
		}

		function onPointerDown() {
			if (!stateRef.current.running) {
				handleRestart();
				return;
			}
			if (!p2InputHeld) {
				p2InputHeld = true;
				jumpP2();
			}
		}

		function onPointerUp() {
			p2InputHeld = false;
		}

		function renderViewport(state, player, isP2, offsetY, now, dt) {
			const vpH = viewportH;
			const cooldownEnd = isP2 ? state.p2CooldownEnd : state.p1CooldownEnd;

			ctx.save();
			ctx.translate(0, offsetY);
			ctx.beginPath();
			ctx.rect(0, 0, width, vpH);
			ctx.clip();

			renderBackground(ctx, textures, width, vpH, colors, themeData.bgEffect, now);
			renderGround(ctx, textures, state.groundSegments, vpH, colors, themeData.groundEffect);
			renderObstacles(ctx, textures, state.obstacles, colors);

			if (player.alive) {
				const filter = isP2 ? (themeData.p2Filter || 'hue-rotate(180deg) saturate(1.5)') : null;
				renderPlayer(ctx, textures, player, true, colors, filter);
			}

			const deathRef = isP2 ? deathAnimP2Ref : deathAnimP1Ref;
			if (!player.alive && deathRef.current) {
				updateAndRenderDeathParticles(ctx, deathRef.current, dt);
			}

			// Player badge with control icon
			renderPlayerBadge(ctx, width, isP2, colors);

			renderScore(ctx, state.score, colors, texts.score || 'Score');
			renderJumpIndicator(ctx, player, state.maxJumps || 1, colors, cooldownEnd || 0, now, texts, width);

			ctx.restore();
		}

		function renderDuelOverlay(winner, score) {
			ctx.fillStyle = 'rgba(0,0,0,0.6)';
			ctx.fillRect(0, 0, width, height);

			const cx = width / 2;
			const cy = height / 2;
			const cardW = 280;
			const cardH = 160;
			const cardX = cx - cardW / 2;
			const cardY = cy - cardH / 2;

			ctx.save();
			ctx.beginPath();
			ctx.roundRect(cardX, cardY, cardW, cardH, 14);
			ctx.fillStyle = "rgba(11,18,32,0.92)";
			ctx.fill();
			ctx.strokeStyle = "rgba(255,255,255,0.08)";
			ctx.lineWidth = 1;
			ctx.stroke();

			ctx.textAlign = "center";
			ctx.textBaseline = "middle";

			let winText = texts.draw || 'DRAW!';
			let winColor = '#e6eef8';
			if (winner === 'p1') {
				winText = texts.p1Wins || 'P1 WINS!';
				winColor = colors.player || '#4f46e5';
			} else if (winner === 'p2') {
				winText = texts.p2Wins || 'P2 WINS!';
				winColor = colors.player2 || '#ff8c00';
			}

			ctx.font = "700 28px Inter, ui-sans-serif, system-ui, sans-serif";
			ctx.fillStyle = winColor;
			ctx.fillText(winText, cx, cy - 30);

			ctx.font = "700 24px Inter, ui-sans-serif, system-ui, sans-serif";
			ctx.fillStyle = "#e6eef8";
			ctx.fillText((texts.score || 'Score') + ': ' + Math.floor(score), cx, cy + 10);

			ctx.font = "400 12px Inter, ui-sans-serif, system-ui, sans-serif";
			ctx.fillStyle = "rgba(154,166,189,0.5)";
			ctx.fillText(texts.duelRestart || 'Space or Click to restart', cx, cy + 50);

			ctx.restore();
		}

		function loop(now) {
			syncSize();
			const dt = now - lastLoopTimeRef.current;
			lastLoopTimeRef.current = now;

			const state = update(now);

			// autojump
			if (p1InputHeld && state.running && state.player1.alive && state.player1.onGround) {
				jumpP1();
			}
			if (p2InputHeld && state.running && state.player2.alive && state.player2.onGround) {
				jumpP2();
			}

			if (wasP1AliveRef.current && !state.player1.alive) {
				deathAnimP1Ref.current = spawnDeathParticles(state.player1, colors, textures);
			}
			if (wasP2AliveRef.current && !state.player2.alive) {
				const p2Colors = {
					...colors,
					player: colors.player2 || '#ff8c00',
					playerDead: colors.player2Dead || '#ff4500',
				};
				deathAnimP2Ref.current = spawnDeathParticles(state.player2, p2Colors, textures);
			}

			const justStopped = wasRunningRef.current && !state.running;
			wasP1AliveRef.current = state.player1.alive;
			wasP2AliveRef.current = state.player2.alive;
			wasRunningRef.current = state.running;

			// render both viewports
			const vpH = viewportH;
			renderViewport(state, state.player1, false, 0, now, dt);
			renderViewport(state, state.player2, true, vpH, now, dt);

			ctx.fillStyle = 'rgba(255,255,255,0.2)';
			ctx.fillRect(0, vpH - 1, width, 2);

			// result
			if (!state.running && state.winner) {
				const p1Done = !deathAnimP1Ref.current || shouldShowGameOver(deathAnimP1Ref.current);
				const p2Done = !deathAnimP2Ref.current || shouldShowGameOver(deathAnimP2Ref.current);
				if (p1Done || p2Done) {
					renderDuelOverlay(state.winner, state.score);
				}
			}

			if (justStopped && onGameOver) {
				onGameOver(state.score);
			}

			raf = requestAnimationFrame(loop);
		}

		let raf = requestAnimationFrame(loop);
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("keyup", onKeyUp);
		canvas.addEventListener("pointerdown", onPointerDown);
		window.addEventListener("pointerup", onPointerUp);

		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("keyup", onKeyUp);
			canvas.removeEventListener("pointerdown", onPointerDown);
			window.removeEventListener("pointerup", onPointerUp);
		};
	}, [width, height, viewportH, textures, update, reset, jumpP1, jumpP2, stateRef, colors, texts, onGameOver, themeData]);

	return (
		<div ref={wrapperRef} className={`play-canvas-container${isFullscreen ? ' fs' : ''}`}>
			<canvas ref={canvasRef} className="play-canvas" />
			<button
				className="fs-toggle"
				onClick={toggleFullscreen}
				title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
			>
				{isFullscreen ? FS_EXIT_ICON : FS_ICON}
			</button>
		</div>
	);
}
