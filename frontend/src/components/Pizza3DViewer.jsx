import { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stage } from '@react-three/drei';
import * as THREE from 'three';
import { useLanguage } from '../context/LanguageContext.jsx';

const SALAMI_POSITIONS = [
	[-0.82, 0.62],
	[-0.16, 0.92],
	[0.58, 0.78],
	[0.92, 0.12],
	[0.55, -0.62],
	[-0.24, -0.9],
	[-0.91, -0.28],
];

const OLIVE_POSITIONS = [
	[-0.42, 0.42],
	[0.28, 0.48],
	[0.48, -0.25],
	[-0.35, -0.52],
	[-0.92, 0.02],
	[0.02, -0.12],
];

const MUSHROOM_POSITIONS = [
	[-0.72, 0.24],
	[-0.08, 0.65],
	[0.76, 0.42],
	[0.68, -0.42],
	[-0.02, -0.74],
	[-0.72, -0.48],
];

const BASIL_POSITIONS = [
	[-0.5, 0.12, 0.25],
	[0.12, 0.6, -0.55],
	[0.7, 0.18, 0.35],
	[-0.12, -0.52, 0.8],
	[0.4, -0.36, -0.3],
];

const PROSCIUTTO_POSITIONS = [
	[-0.55, 0.55],
	[0.2, 0.82],
	[0.78, -0.05],
	[0.12, -0.62],
	[-0.78, -0.35],
];

const TEXTURE_COLORS = {
	dough: { base: '#d9a25f', light: '#f0c77e', dark: '#8b4b28' },
	sauce: { base: '#ad3426', light: '#d64b34', dark: '#75251f' },
	mozzarella: { base: '#f4e7c6', light: '#fff8e6', dark: '#d5b987' },
	salami: { base: '#a8312b', light: '#e9b9a2', dark: '#681e20' },
	mushroom: { base: '#e1cba9', light: '#f6e8cd', dark: '#9e7858' },
	basil: { base: '#286b38', light: '#76a64c', dark: '#18472c' },
	prosciutto: { base: '#d9857c', light: '#f3c2b5', dark: '#a94648' },
};

function createSeededRandom(seed) {
	let state = seed >>> 0;

	return () => {
		state = (state * 1664525 + 1013904223) >>> 0;
		return state / 4294967296;
	};
}

function drawTextureCanvas(kind, seed, layer) {
	const canvas = document.createElement('canvas');
	canvas.width = 512;
	canvas.height = 512;
	const context = canvas.getContext('2d');

	if (!context) {
		throw new Error('Impossibile creare la texture procedurale della pizza.');
	}

	const random = createSeededRandom(seed);
	const colors = TEXTURE_COLORS[kind];
	const baseColor =
		layer === 'bump'
			? '#808080'
			: layer === 'roughness'
				? kind === 'sauce'
					? '#777777'
					: kind === 'mozzarella'
						? '#aaaaaa'
						: '#c4c4c4'
				: colors.base;

	context.fillStyle = baseColor;
	context.fillRect(0, 0, canvas.width, canvas.height);

	if (layer === 'diffuse') {
		const gradient = context.createRadialGradient(190, 160, 20, 256, 256, 390);
		gradient.addColorStop(0, colors.light);
		gradient.addColorStop(1, colors.base);
		context.globalAlpha = kind === 'basil' ? 0.55 : 0.3;
		context.fillStyle = gradient;
		context.fillRect(0, 0, canvas.width, canvas.height);
		context.globalAlpha = 1;
	}

	if (kind === 'basil' && layer === 'diffuse') {
		context.strokeStyle = 'rgba(205, 222, 127, 0.52)';
		context.lineWidth = 3;
		context.beginPath();
		context.moveTo(20, 260);
		context.quadraticCurveTo(250, 220, 492, 252);
		context.stroke();
		for (let index = 0; index < 12; index += 1) {
			const x = 55 + index * 36;
			const direction = index % 2 === 0 ? -1 : 1;
			context.lineWidth = 1.5;
			context.beginPath();
			context.moveTo(x, 256);
			context.quadraticCurveTo(
				x + 15,
				256 + direction * 38,
				x + 30,
				256 + direction * 52,
			);
			context.stroke();
		}
	}

	const detailCount = kind === 'dough' ? 150 : 190;
	for (let index = 0; index < detailCount; index += 1) {
		const x = random() * canvas.width;
		const y = random() * canvas.height;
		const radius = 2 + random() * (kind === 'dough' ? 18 : 10);
		const rotation = random() * Math.PI;
		const isDark = random() > (kind === 'dough' ? 0.64 : 0.78);

		context.save();
		context.translate(x, y);
		context.rotate(rotation);
		context.beginPath();
		context.ellipse(
			0,
			0,
			radius * (0.7 + random() * 0.8),
			radius * (0.35 + random() * 0.5),
			0,
			0,
			Math.PI * 2,
		);

		if (layer === 'bump') {
			context.fillStyle = isDark
				? `rgba(48, 48, 48, ${0.24 + random() * 0.42})`
				: `rgba(235, 235, 235, ${0.2 + random() * 0.36})`;
		} else if (layer === 'roughness') {
			context.fillStyle = isDark
				? `rgba(45, 45, 45, ${0.14 + random() * 0.3})`
				: `rgba(245, 245, 245, ${0.08 + random() * 0.22})`;
		} else if (kind === 'dough') {
			context.fillStyle = isDark
				? `rgba(55, 28, 17, ${0.32 + random() * 0.5})`
				: `rgba(255, 219, 148, ${0.2 + random() * 0.35})`;
		} else if (kind === 'sauce') {
			context.fillStyle = isDark
				? `rgba(91, 23, 19, ${0.22 + random() * 0.3})`
				: `rgba(246, 122, 74, ${0.18 + random() * 0.36})`;
		} else if (kind === 'mozzarella') {
			context.fillStyle = isDark
				? `rgba(153, 111, 63, ${0.16 + random() * 0.28})`
				: `rgba(255, 255, 239, ${0.2 + random() * 0.35})`;
		} else if (kind === 'salami' || kind === 'prosciutto') {
			context.fillStyle = isDark
				? `rgba(255, 221, 193, ${0.32 + random() * 0.48})`
				: `rgba(83, 24, 24, ${0.18 + random() * 0.28})`;
		} else if (kind === 'mushroom') {
			context.fillStyle = isDark
				? `rgba(103, 70, 47, ${0.16 + random() * 0.25})`
				: `rgba(255, 247, 221, ${0.24 + random() * 0.35})`;
		} else {
			context.fillStyle = isDark
				? `rgba(13, 55, 31, ${0.18 + random() * 0.25})`
				: `rgba(183, 210, 105, ${0.18 + random() * 0.28})`;
		}

		context.fill();

		if (kind === 'dough' && layer === 'diffuse' && isDark) {
			context.beginPath();
			context.ellipse(
				radius * 0.12,
				radius * 0.12,
				radius * 0.48,
				radius * 0.23,
				0,
				0,
				Math.PI * 2,
			);
			context.fillStyle = `rgba(32, 22, 18, ${0.28 + random() * 0.38})`;
			context.fill();
		}

		context.restore();
	}

	if (kind === 'salami' && layer === 'diffuse') {
		context.strokeStyle = 'rgba(255, 224, 194, 0.42)';
		context.lineWidth = 5;
		for (let index = 0; index < 18; index += 1) {
			const x = random() * canvas.width;
			const y = random() * canvas.height;
			context.beginPath();
			context.moveTo(x, y);
			context.bezierCurveTo(
				x + 22,
				y - 18,
				x + 44,
				y + 19,
				x + 68,
				y + random() * 22,
			);
			context.stroke();
		}
	}

	if (kind === 'mushroom' && layer === 'diffuse') {
		context.strokeStyle = 'rgba(135, 96, 65, 0.32)';
		context.lineWidth = 2;
		for (let index = 0; index < 20; index += 1) {
			const x = random() * canvas.width;
			const y = random() * canvas.height;
			context.beginPath();
			context.moveTo(x, y);
			context.quadraticCurveTo(x + 18, y + 10, x + 36, y + 2);
			context.stroke();
		}
	}

	const texture = new THREE.CanvasTexture(canvas);
	texture.wrapS = THREE.RepeatWrapping;
	texture.wrapT = THREE.RepeatWrapping;
	texture.anisotropy = 4;
	if (layer === 'diffuse') {
		texture.colorSpace = THREE.SRGBColorSpace;
	}
	return texture;
}

function createProceduralTextureSet(kind, seed, includeSurfaceMaps = true) {
	const textures = {
		map: drawTextureCanvas(kind, seed, 'diffuse'),
	};

	if (includeSurfaceMaps) {
		textures.bumpMap = drawTextureCanvas(kind, seed + 1, 'bump');
		textures.roughnessMap = drawTextureCanvas(kind, seed + 2, 'roughness');
	}

	return textures;
}

function createScatter(count, seed, maxRadius, sizeMin, sizeMax) {
	const random = createSeededRandom(seed);

	return Array.from({ length: count }, (_, index) => {
		const angle = index * 2.399963 + (random() - 0.5) * 0.36;
		const radius = maxRadius * Math.sqrt((index + 0.4 + random() * 0.3) / count);
		return [
			Math.cos(angle) * radius,
			Math.sin(angle) * radius,
			sizeMin + random() * (sizeMax - sizeMin),
			sizeMin + random() * (sizeMax - sizeMin),
			random() * Math.PI,
		];
	});
}

function createDoughGeometry() {
	const geometry = new THREE.CylinderGeometry(1.72, 1.77, 0.22, 96, 6);
	const positions = geometry.attributes.position;

	for (let index = 0; index < positions.count; index += 1) {
		const x = positions.getX(index);
		const z = positions.getZ(index);
		const angle = Math.atan2(z, x);
		const radius = Math.hypot(x, z);
		const irregularity =
			1 +
			0.009 * Math.sin(angle * 5 + 0.7) +
			0.006 * Math.sin(angle * 9 + 1.9);
		positions.setXYZ(index, x * irregularity, positions.getY(index), z * irregularity);
		if (radius > 1.5 && positions.getY(index) > 0.07) {
			positions.setY(index, positions.getY(index) + Math.sin(angle * 7) * 0.003);
		}
	}

	positions.needsUpdate = true;
	geometry.computeVertexNormals();
	return geometry;
}

function createCornicioneGeometry() {
	const geometry = new THREE.TorusGeometry(1.52, 0.2, 24, 96);
	const positions = geometry.attributes.position;

	for (let index = 0; index < positions.count; index += 1) {
		const x = positions.getX(index);
		const z = positions.getY(index);
		const angle = Math.atan2(z, x);
		const irregularity = 1 + 0.009 * Math.sin(angle * 5 + 0.6);
		positions.setXY(index, x * irregularity, z * irregularity);
		positions.setZ(index, positions.getZ(index) + 0.008 * Math.sin(angle * 6));
	}

	positions.needsUpdate = true;
	geometry.computeVertexNormals();
	return geometry;
}

function createSalamiGeometry() {
	const radius = 0.18;
	const geometry = new THREE.CylinderGeometry(radius, radius, 0.038, 48, 4);
	const positions = geometry.attributes.position;

	for (let index = 0; index < positions.count; index += 1) {
		const x = positions.getX(index);
		const z = positions.getZ(index);
		const angle = Math.atan2(z, x);
		const radialDistance = Math.hypot(x, z);
		const edge = Math.max(0, (radialDistance - radius * 0.68) / (radius * 0.32));
		const wobble = 0.008 * Math.sin(angle * 5 + 0.8) * edge;
		positions.setXYZ(index, x + Math.cos(angle) * wobble, positions.getY(index), z + Math.sin(angle) * wobble);

		if (positions.getY(index) > 0.01 && edge > 0) {
			positions.setY(index, positions.getY(index) + edge * 0.008 * Math.sin(angle * 4 + 0.5));
		}
	}

	positions.needsUpdate = true;
	geometry.computeVertexNormals();
	return geometry;
}

function createBasilGeometry(seed) {
	const segments = 20;
	const widthSegments = 8;
	const random = createSeededRandom(seed);
	const phase = random() * Math.PI * 2;
	const positions = [];
	const uvs = [];
	const indices = [];

	function leafSurface(t, across) {
		const halfWidth = 0.078 * Math.pow(Math.sin(Math.PI * t), 0.82);
		const x = (t - 0.5) * 0.36;
		const z = across * halfWidth;
		const curl = 0.012 * Math.sin(t * Math.PI * 4 + phase);
		const cup = 0.018 * (1 - across * across) * Math.sin(t * Math.PI);
		return [x, curl + cup, z];
	}

	for (let segment = 0; segment <= segments; segment += 1) {
		const t = segment / segments;
		for (let width = 0; width <= widthSegments; width += 1) {
			const across = (width / widthSegments) * 2 - 1;
			positions.push(...leafSurface(t, across));
			uvs.push(t, width / widthSegments);
		}
	}

	for (let segment = 0; segment < segments; segment += 1) {
		for (let width = 0; width < widthSegments; width += 1) {
			const a = segment * (widthSegments + 1) + width;
			const b = a + widthSegments + 1;
			indices.push(a, b, a + 1, b, b + 1, a + 1);
		}
	}

	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
	geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
	geometry.setIndex(indices);
	geometry.computeVertexNormals();

	const veinPoints = Array.from({ length: 13 }, (_, index) => {
		const [x, y, z] = leafSurface(index / 12, 0);
		return new THREE.Vector3(x, y + 0.003, z);
	});
	const veinCurve = new THREE.CatmullRomCurve3(veinPoints);
	const veinGeometry = new THREE.TubeGeometry(veinCurve, 28, 0.003, 5, false);

	return { geometry, veinGeometry };
}

function AnimatedIngredient({ children }) {
	const groupRef = useRef(null);
	const elapsed = useRef(0);

	useFrame((_, delta) => {
		const group = groupRef.current;
		if (!group) {
			return;
		}

		elapsed.current = Math.min(1, elapsed.current + delta * 2.3);
		const time = elapsed.current;
		const bounce = Math.exp(-7 * time);
		group.scale.setScalar(Math.max(0, 1 - bounce * Math.cos(10 * time)));
		group.position.y = 0.42 * bounce * Math.cos(10 * time);
	});

	return (
		<group ref={groupRef} position={[0, 0.42, 0]} scale={0}>
			{children}
		</group>
	);
}

function BasilLeaf({ position, rotation, index, texture }) {
	const { geometry, veinGeometry } = useMemo(
		() => createBasilGeometry(index + 11),
		[index],
	);

	useEffect(
		() => () => {
			geometry.dispose();
			veinGeometry.dispose();
		},
		[geometry, veinGeometry],
	);

	return (
		<group position={position} rotation={[0, rotation, 0]}>
			<mesh geometry={geometry} castShadow receiveShadow>
				<meshStandardMaterial
					map={texture}
					roughness={0.64}
					side={THREE.DoubleSide}
				/>
			</mesh>
			<mesh geometry={veinGeometry}>
				<meshStandardMaterial color="#a7c76c" roughness={0.72} />
			</mesh>
		</group>
	);
}

function PizzaScene({ ingredientiSelezionati }) {
	const pizzaRef = useRef(null);
	const selected = useMemo(
		() => new Set(ingredientiSelezionati),
		[ingredientiSelezionati],
	);
	const textures = useMemo(
		() => ({
			dough: createProceduralTextureSet('dough', 12),
			sauce: createProceduralTextureSet('sauce', 24),
			mozzarella: createProceduralTextureSet('mozzarella', 36),
			salami: createProceduralTextureSet('salami', 48, false),
			mushroom: createProceduralTextureSet('mushroom', 60, false),
			basil: createProceduralTextureSet('basil', 72, false),
			prosciutto: createProceduralTextureSet('prosciutto', 84, false),
		}),
		[],
	);
	const doughGeometry = useMemo(() => createDoughGeometry(), []);
	const cornicioneGeometry = useMemo(() => createCornicioneGeometry(), []);
	const salamiGeometry = useMemo(() => createSalamiGeometry(), []);
	const cheesePositions = useMemo(
		() => createScatter(28, 95, 1.29, 0.075, 0.15),
		[],
	);
	const oilPositions = useMemo(
		() => createScatter(22, 108, 1.35, 0.008, 0.017),
		[],
	);

	useEffect(
		() => () => {
			Object.values(textures).forEach((textureSet) => {
				Object.values(textureSet).forEach((texture) => texture.dispose());
			});
			doughGeometry.dispose();
			cornicioneGeometry.dispose();
			salamiGeometry.dispose();
		},
		[textures, doughGeometry, cornicioneGeometry, salamiGeometry],
	);

	useFrame((_, delta) => {
		if (pizzaRef.current) {
			pizzaRef.current.rotation.y += delta * 0.12;
		}
	});

	return (
		<Stage
			environment="city"
			intensity={0.6}
			shadows="contact"
			adjustCamera={false}
		>
			<ambientLight intensity={0.28} />
			<directionalLight
				position={[3, 5, 4]}
				intensity={0.55}
				color="#fff1d2"
				castShadow
			/>

			<group ref={pizzaRef}>
				<mesh
					geometry={doughGeometry}
					position={[0, 0, 0]}
					castShadow
					receiveShadow
				>
					<meshStandardMaterial
						map={textures.dough.map}
						bumpMap={textures.dough.bumpMap}
						bumpScale={0.038}
						roughnessMap={textures.dough.roughnessMap}
						color="#fff0d6"
						roughness={0.88}
					/>
				</mesh>

				<mesh
					geometry={cornicioneGeometry}
					position={[0, 0.075, 0]}
					rotation={[Math.PI / 2, 0, 0]}
					castShadow
					receiveShadow
				>
					<meshStandardMaterial
						map={textures.dough.map}
						bumpMap={textures.dough.bumpMap}
						bumpScale={0.05}
						roughnessMap={textures.dough.roughnessMap}
						color="#fff0d6"
						roughness={0.84}
					/>
				</mesh>

				{selected.has('pomodoro') && (
					<AnimatedIngredient>
						<mesh position={[0, 0.124, 0]} receiveShadow>
							<cylinderGeometry args={[1.42, 1.42, 0.025, 96, 2]} />
							<meshPhysicalMaterial
								map={textures.sauce.map}
								bumpMap={textures.sauce.bumpMap}
								bumpScale={0.018}
								roughnessMap={textures.sauce.roughnessMap}
								color="#fff0e7"
								roughness={0.35}
								clearcoat={0.28}
								clearcoatRoughness={0.22}
							/>
						</mesh>
					</AnimatedIngredient>
				)}

				{selected.has('mozzarella') && (
					<AnimatedIngredient>
						{cheesePositions.map(([x, z, radiusX, radiusZ, rotation], index) => (
							<mesh
								key={`mozzarella-${index}`}
								position={[x, 0.157 + (index % 3) * 0.002, z]}
								rotation={[0, rotation, 0]}
								scale={[radiusX, 0.026 + (index % 3) * 0.004, radiusZ]}
								castShadow
								receiveShadow
							>
								<sphereGeometry args={[1, 24, 16]} />
								<meshPhysicalMaterial
									map={textures.mozzarella.map}
									bumpMap={textures.mozzarella.bumpMap}
									bumpScale={0.012}
									roughnessMap={textures.mozzarella.roughnessMap}
									color="#fff8e8"
									roughness={0.2}
									clearcoat={0.38}
									clearcoatRoughness={0.18}
								/>
							</mesh>
						))}
						{oilPositions.map(([x, z, radiusX, radiusZ], index) => (
							<mesh
								key={`olio-${index}`}
								position={[x, 0.187 + (index % 2) * 0.002, z]}
								scale={[radiusX * 1.5, 0.004, radiusZ]}
							>
								<sphereGeometry args={[1, 14, 10]} />
								<meshPhysicalMaterial
									color="#e9b943"
									roughness={0.12}
									metalness={0.04}
									clearcoat={0.9}
									clearcoatRoughness={0.08}
									transparent
									opacity={0.78}
								/>
							</mesh>
						))}
					</AnimatedIngredient>
				)}

				{selected.has('salame_piccante') && (
					<AnimatedIngredient>
						{SALAMI_POSITIONS.map(([x, z], index) => (
							<mesh
								key={`salame-${index}`}
								geometry={salamiGeometry}
								position={[x, 0.183, z]}
								rotation={[0, index * 0.71, 0]}
								castShadow
								receiveShadow
							>
								<meshPhysicalMaterial
									map={textures.salami.map}
									color="#ffe3d4"
									roughness={0.34}
									clearcoat={0.12}
									clearcoatRoughness={0.32}
								/>
							</mesh>
						))}
					</AnimatedIngredient>
				)}

				{selected.has('olive_nere') && (
					<AnimatedIngredient>
						{OLIVE_POSITIONS.map(([x, z], index) => (
							<mesh
								key={`oliva-${index}`}
								position={[x, 0.187, z]}
								rotation={[Math.PI / 2, 0, index * 0.5]}
								castShadow
								receiveShadow
							>
								<torusGeometry args={[0.067, 0.024, 12, 32]} />
								<meshPhysicalMaterial
									color="#211b18"
									roughness={0.19}
									metalness={0.02}
									clearcoat={0.62}
									clearcoatRoughness={0.16}
								/>
							</mesh>
						))}
					</AnimatedIngredient>
				)}

				{selected.has('funghi') && (
					<AnimatedIngredient>
						{MUSHROOM_POSITIONS.map(([x, z], index) => (
							<group
								key={`fungo-${index}`}
								position={[x, 0.179, z]}
								rotation={[0, index * 0.83, 0]}
							>
								<mesh
									position={[0, 0.018, 0]}
									scale={[0.13, 0.045, 0.1]}
									castShadow
									receiveShadow
								>
									<sphereGeometry args={[1, 24, 16]} />
									<meshStandardMaterial
										map={textures.mushroom.map}
										color="#fff0d8"
										roughness={0.62}
									/>
								</mesh>
								<mesh
									position={[-0.012, 0.047, 0.004]}
									scale={[0.052, 0.012, 0.038]}
									castShadow
								>
									<cylinderGeometry args={[1, 1, 1, 24]} />
									<meshStandardMaterial
										map={textures.mushroom.map}
										color="#fff3dc"
										roughness={0.7}
									/>
								</mesh>
							</group>
						))}
					</AnimatedIngredient>
				)}

				{selected.has('basilico') && (
					<AnimatedIngredient>
						{BASIL_POSITIONS.map(([x, z, rotation], index) => (
							<BasilLeaf
								key={`basilico-${index}`}
								position={[x, 0.185, z]}
								rotation={rotation}
								index={index}
								texture={textures.basil.map}
							/>
						))}
					</AnimatedIngredient>
				)}

				{selected.has('prosciutto') && (
					<AnimatedIngredient>
						{PROSCIUTTO_POSITIONS.map(([x, z], index) => (
							<mesh
								key={`prosciutto-${index}`}
								position={[x, 0.179, z]}
								rotation={[0.08, index * 0.7, 0.1]}
								scale={[0.15, 0.024, 0.105]}
								castShadow
								receiveShadow
							>
								<sphereGeometry args={[1, 20, 12]} />
								<meshStandardMaterial
									map={textures.prosciutto.map}
									color="#ffe6d9"
									roughness={0.58}
								/>
							</mesh>
						))}
					</AnimatedIngredient>
				)}
			</group>
		</Stage>
	);
}

class CanvasErrorBoundary extends Component {
	state = { hasError: false };

	static getDerivedStateFromError() {
		return { hasError: true };
	}

	componentDidCatch(error) {
		console.error('Il visualizzatore 3D della pizza non è disponibile.', error);
	}

	render() {
		if (this.state.hasError) {
			return (
				<div className="pizza-viewer-fallback" role="alert">
					{this.props.fallbackText}
				</div>
			);
		}

		return this.props.children;
	}
}

export default function Pizza3DViewer({ ingredientiSelezionati = [] }) {
	const { t } = useLanguage();
	const ingredients = Array.isArray(ingredientiSelezionati)
		? ingredientiSelezionati
		: [];

	return (
		<div
			className="pizza-viewer-frame"
			role="img"
			aria-label={t('pizza.viewerAria')}
		>
			<CanvasErrorBoundary fallbackText={t('pizza.viewerFallback')}>
				<Canvas
					className="pizza-viewer-canvas"
					shadows
					dpr={[1, 1.5]}
					camera={{ position: [0, 4.5, 6.5], fov: 42 }}
					gl={{ antialias: true, alpha: false }}
				>
					<color attach="background" args={['#21150f']} />
					<Suspense fallback={null}>
						<PizzaScene ingredientiSelezionati={ingredients} />
						<OrbitControls
							enableZoom={false}
							enablePan={false}
							minPolarAngle={0.35}
							maxPolarAngle={Math.PI / 2.05}
							rotateSpeed={0.65}
						/>
					</Suspense>
				</Canvas>
			</CanvasErrorBoundary>
			<span className="pizza-viewer-hint">{t('pizza.viewerHint')}</span>
		</div>
	);
}
