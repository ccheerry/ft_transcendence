import { useState, useEffect, useRef } from "react";
import { getThemeTexturePaths } from "../themes";

export function useTextureLoader(theme = 'classic') {
	const [textures, setTextures] = useState({});
	const imagesRef = useRef({});

	useEffect(() => {
		const paths = getThemeTexturePaths(theme);
		const keys = Object.keys(paths);

		imagesRef.current = {};

		const initialState = {};
		keys.forEach((key) => {
			initialState[key] = { img: null, loaded: false };
		});
		setTextures(initialState);

		keys.forEach((key) => {
			const img = new Image();
			imagesRef.current[key] = img;

			img.onload = () => {
				if (imagesRef.current[key] === img) {
					setTextures((prev) => ({
						...prev,
						[key]: { img, loaded: true }
					}));
				}
			};

			img.onerror = () => {
				if (imagesRef.current[key] === img) {
					setTextures((prev) => ({
						...prev,
						[key]: { img: null, loaded: false }
					}));
				}
			};

			img.src = paths[key];
		});

		return () => {
			imagesRef.current = {};
		};
	}, [theme]);

	return textures;
}
