import React, { useRef, useEffect, useState, useCallback } from "react";
import { useTextureLoader } from "./hooks/useTextureLoader";
import { useGameLoop } from "./hooks/useGameLoop";
import { getTheme } from "./themes";
import {
	renderBackground,
	renderGround,
	renderPlayer,
	renderObstacles,
	renderScore,
	renderJumpIndicator,
	renderGameOver,
	spawnDeathParticles,
	updateAndRenderDeathParticles,
	shouldShowGameOver,
	getDeathAnimProgress,
} from "./rendering/renderer";

const DEFAULT_TEXTS = {
	gameOver: 'Game Over',
	restart: 'Click or Space to restart',
	score: 'Score',
	jumps: 'Jumps',
	doubleJumpCooldown: 'Double jump',
};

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

export default function GeometryDash({
	width = 960,
	height = 540,
	spectatorMode = false,
	settings = {},
	texts = DEFAULT_TEXTS,
	onGameOver = null,
}) {
	const canvasRef = useRef(null);
	const wrapperRef = useRef(null);
	const wasRunningRef = useRef(false);
	const deathAnimRef = useRef(null);
	const lastLoopTimeRef = useRef(performance.now());
	const [isFullscreen, setIsFullscreen] = useState(false);
	const theme = settings.theme || 'classic';
	const themeData = getTheme(theme);
	const colors = themeData.colors;
	const textures = useTextureLoader(theme);
	const gameTexts = { ...DEFAULT_TEXTS, ...texts };
	const { stateRef, update, reset, jump } = useGameLoop(width, height, settings);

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

		let keyHeld = false;
		let pointerHeld = false;

		function isInputHeld() {
			return keyHeld || pointerHeld;
		}

		function onKeyDown(e) {
			const tag = e.target.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;
			if (e.code === "Space" || e.key === " ") {
				e.preventDefault();
				if (!stateRef.current.running) {
					if (!shouldShowGameOver(deathAnimRef.current)) return;
					deathAnimRef.current = null;
					reset();
					return;
				}

				if (!e.repeat && !keyHeld) {
					keyHeld = true;
					if (!spectatorMode) jump();
				} else if (e.repeat) {
					keyHeld = true;
				}
			}
		}

		function onKeyUp(e) {
			if (e.code === "Space" || e.key === " ") {
				keyHeld = false;
			}
		}

		function onPointerDown() {
			if (!stateRef.current.running) {
				if (!shouldShowGameOver(deathAnimRef.current)) return;
				deathAnimRef.current = null;
				reset();
				return;
			}
			if (!pointerHeld) {
				pointerHeld = true;
				if (!isInputHeld() || !spectatorMode) jump();
			}
		}

		function onPointerUp() {
			pointerHeld = false;
		}

		function loop(now) {
			syncSize();

			const dt = now - lastLoopTimeRef.current;
			lastLoopTimeRef.current = now;
			const state = update(now);

			if (isInputHeld() && !spectatorMode && state.running && state.player?.onGround) {
				jump();
			}

			if (wasRunningRef.current && !state.running) {
				deathAnimRef.current = spawnDeathParticles(state.player, colors, textures);
			}

			const isDying = !state.running && deathAnimRef.current;

			// render
			renderBackground(ctx, textures, width, height, colors, themeData.bgEffect, now);
			renderGround(ctx, textures, state.groundSegments, height, colors, themeData.groundEffect);

			// para que no siga con las particulas
			if (!isDying) {
				renderPlayer(ctx, textures, state.player, state.running, colors);
			}

			renderObstacles(ctx, textures, state.obstacles, colors);
			renderScore(ctx, state.score, colors, gameTexts.score);
			renderJumpIndicator(ctx, state.player, state.maxJumps || 1, colors, state.doubleJumpCooldownEnd || 0, now, gameTexts, width);

			if (!state.running) {
				if (deathAnimRef.current) {
					updateAndRenderDeathParticles(ctx, deathAnimRef.current, dt);
				}

				if (shouldShowGameOver(deathAnimRef.current)) {
					const progress = getDeathAnimProgress(deathAnimRef.current);
					const overlayAlpha = Math.min(0.6, progress * 0.6);
					renderGameOver(ctx, width, height, gameTexts, overlayAlpha, state.score, colors);
				}

				if (wasRunningRef.current && onGameOver) {
					onGameOver(state.score);
				}
			}
			wasRunningRef.current = state.running;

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
	}, [width, height, textures, spectatorMode, update, reset, jump, stateRef, colors, gameTexts, onGameOver]);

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
