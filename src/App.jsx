import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard, useTexture } from "@react-three/drei";
import {
  Bloom,
  EffectComposer,
  Noise,
  Vignette,
} from "@react-three/postprocessing";
import * as THREE from "three";
import { A, AUDIO } from "./assets";

/* ------------------------------------------------------------------ */
/* Scroll state — one value drives camera, fades and overlay          */
/* ------------------------------------------------------------------ */

const scrollState = { target: 0, current: 0 };

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const chapterAt = (p) => {
  if (p < 0.19) return "arrival";
  if (p < 0.37) return "tree";
  if (p < 0.51) return "christmas";
  if (p < 0.65) return "portal";
  if (p < 0.81) return "aurora";
  return "newyear";
};

/* ------------------------------------------------------------------ */
/* Camera path — the "dwell" points sit at the centre of each chapter */
/* ------------------------------------------------------------------ */

const CAMERA_KEYS = [
  { p: 0.00, pos: [0, 0.3, 14.0], look: [0, 0.2, 0] },
  { p: 0.18, pos: [0, 0.8, 10.5], look: [0, 0.4, 0] },
  { p: 0.28, pos: [0, 1.3, 7.5], look: [0, 0.3, 0] },
  { p: 0.37, pos: [0, 0.7, 6.2], look: [0, 0.4, 0] },
  { p: 0.44, pos: [0, 0.4, 5.4], look: [0, 0.3, 0] },
  { p: 0.51, pos: [0, 0.3, 4.2], look: [0, 0.2, 0] },
  { p: 0.58, pos: [0, 0.1, 1.7], look: [0, 0.0, 0] },
  { p: 0.65, pos: [3.5, 0.8, 7.5], look: [0, 0.0, 0] },
  { p: 0.74, pos: [7.0, 1.2, 9.0], look: [0, 0.0, 0] },
  { p: 0.81, pos: [4.0, 0.8, 10.0], look: [0, 0.4, 0] },
  { p: 0.90, pos: [0, 0.5, 12.0], look: [0, 1.6, 0] },
  { p: 1.00, pos: [0, 0.4, 13.5], look: [0, 1.6, 0] },
];

function sampleVec(keys, p, key) {
  if (p <= keys[0].p) return new THREE.Vector3(...keys[0][key]);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (p <= b.p) {
      const t = smoothstep(a.p, b.p, p);
      return new THREE.Vector3(...a[key]).lerp(
        new THREE.Vector3(...b[key]),
        t
      );
    }
  }
  return new THREE.Vector3(...keys[keys.length - 1][key]);
}

/* ------------------------------------------------------------------ */
/* One card = one image layer                                         */
/* ------------------------------------------------------------------ */

function fadeFor(p, show) {
  const [start, end] = show || [0, 2];
  const ramp = 0.025;
  return (
    smoothstep(start, start + ramp, p) *
    (1 - smoothstep(end - ramp, end, p))
  );
}

function Card({
  asset,
  pos,
  size,
  fit = "contain",
  billboard = true,
  additive = false,
  show,
  opacity = 1,
  rotation = [0, 0, 0],
}) {
  const texture = useTexture(A[asset]);
  const materialRef = useRef();

  useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
  }, [texture]);

  useFrame(() => {
    const p = scrollState.current;
    const o = opacity * fadeFor(p, show);
    if (materialRef.current) materialRef.current.opacity = o;
  });

  const aspect = texture.image.width / texture.image.height;

  let width;
  let height;

  if (Array.isArray(size)) {
    const [tw, th] = size;
    width = tw;
    height = th;

    if (fit === "cover") {
      const targetAspect = tw / th;
      if (aspect > targetAspect) {
        width = th * aspect;
        height = th;
      } else {
        width = tw;
        height = tw / aspect;
      }
    }

    if (fit === "contain") {
      const targetAspect = tw / th;
      if (aspect > targetAspect) {
        width = tw;
        height = tw / aspect;
      } else {
        height = th;
        width = th * aspect;
      }
    }
  } else {
    height = size;
    width = size * aspect;
  }

  const material = (
    <meshBasicMaterial
      ref={materialRef}
      map={texture}
      transparent
      opacity={opacity}
      alphaTest={additive ? 0 : 0.04}
      depthWrite={false}
      side={THREE.FrontSide}
      blending={
        additive ? THREE.AdditiveBlending : THREE.NormalBlending
      }
      toneMapped={!additive}
      fog={false}
    />
  );

  const mesh = (
    <mesh
      position={billboard ? [0, 0, 0] : pos}
      rotation={rotation}
    >
      <planeGeometry args={[width, height]} />
      {material}
    </mesh>
  );

  return billboard ? (
    <Billboard position={pos}>{mesh}</Billboard>
  ) : (
    mesh
  );
}

/* ------------------------------------------------------------------ */
/* Layout — every image, every chapter                                */
/* show = [start, end] in scroll progress 0..1                        */
/* ------------------------------------------------------------------ */

const LAYOUT = [
  /* ============================ ARRIVAL ============================ */
  {
    id: "arr-bg",
    asset: "arrivalA",
    pos: [0, 0, -34],
    size: [64, 36],
    fit: "cover",
    billboard: false,
    show: [-0.1, 0.19],
    opacity: 0.92,
  },
  {
    id: "arr-bg-2",
    asset: "arrivalB",
    pos: [14, 2, -28],
    size: [26, 16],
    fit: "cover",
    billboard: false,
    show: [0, 0.19],
    opacity: 0.5,
  },
  {
    id: "arr-bg-3",
    asset: "arrivalC",
    pos: [-15, -2, -27],
    size: [24, 15],
    fit: "cover",
    billboard: false,
    show: [0, 0.19],
    opacity: 0.5,
  },
  {
    id: "arr-sky",
    asset: "skyA",
    pos: [0, 4, -48],
    size: [80, 44],
    fit: "cover",
    billboard: false,
    show: [-0.1, 0.21],
    opacity: 0.55,
  },
  {
    id: "arr-sky-2",
    asset: "skyB",
    pos: [0, -5, -44],
    size: [70, 38],
    fit: "cover",
    billboard: false,
    show: [0, 0.2],
    opacity: 0.35,
  },
  {
    id: "arr-moon",
    asset: "moon",
    pos: [11, 7, -22],
    size: 5.5,
    show: [0.01, 0.2],
    opacity: 0.95,
  },
  {
    id: "arr-mtn-1",
    asset: "mountains1",
    pos: [-13, -6, -22],
    size: 13,
    show: [0.02, 0.2],
    opacity: 0.85,
  },
  {
    id: "arr-mtn-2",
    asset: "mountains4",
    pos: [13, -7, -24],
    size: 13,
    show: [0.02, 0.2],
    opacity: 0.8,
  },
  {
    id: "arr-pine-1",
    asset: "pine2",
    pos: [-18, -5, -17],
    size: 8,
    show: [0.03, 0.2],
    opacity: 0.85,
  },
  {
    id: "arr-pine-2",
    asset: "pine4",
    pos: [18, -5, -18],
    size: 8,
    show: [0.03, 0.2],
    opacity: 0.85,
  },
  {
    id: "arr-orn-1",
    asset: "orn1",
    pos: [-5, 0, -13],
    size: 2.2,
    show: [0.05, 0.19],
    opacity: 0.9,
  },
  {
    id: "arr-orn-2",
    asset: "orn3",
    pos: [5, 1, -14],
    size: 2.4,
    show: [0.05, 0.19],
    opacity: 0.9,
  },
  {
    id: "arr-star",
    asset: "star4",
    pos: [0, 8, -16],
    size: 2.2,
    show: [0.04, 0.19],
    opacity: 0.9,
  },

  /* ============================== TREE ============================= */
  {
    id: "tree-plate",
    asset: "treeB",
    pos: [0, 0, -20],
    size: [30, 22],
    fit: "cover",
    billboard: false,
    show: [0.19, 0.37],
    opacity: 0.9,
  },
  {
    id: "tree-plate-2",
    asset: "treeA",
    pos: [-10, 0, -16],
    size: 10,
    show: [0.2, 0.37],
    opacity: 0.55,
  },
  {
    id: "tree-plate-3",
    asset: "treeC",
    pos: [10, 0, -17],
    size: 10,
    show: [0.2, 0.37],
    opacity: 0.55,
  },
  {
    id: "tree-orn-1",
    asset: "orn1",
    pos: [-3, 2, 1],
    size: 2.6,
    show: [0.21, 0.37],
  },
  {
    id: "tree-orn-2",
    asset: "orn3",
    pos: [3, 3, 0],
    size: 2.4,
    show: [0.21, 0.37],
  },
  {
    id: "tree-orn-3",
    asset: "orn4",
    pos: [0, -1, 2],
    size: 2.8,
    show: [0.22, 0.37],
  },
  {
    id: "tree-galaxy-1",
    asset: "galaxy1",
    pos: [-7, 1, -4],
    size: 3,
    show: [0.22, 0.37],
    opacity: 0.8,
  },
  {
    id: "tree-galaxy-2",
    asset: "galaxy3",
    pos: [7, -1, -5],
    size: 3,
    show: [0.22, 0.37],
    opacity: 0.8,
  },
  {
    id: "tree-gift-1",
    asset: "gift1",
    pos: [-4, -4, 2],
    size: 3,
    show: [0.23, 0.37],
  },
  {
    id: "tree-gift-2",
    asset: "gift3",
    pos: [0, -4.2, 2.5],
    size: 3.2,
    show: [0.23, 0.37],
  },
  {
    id: "tree-gift-3",
    asset: "gift4",
    pos: [4, -4, 2],
    size: 3,
    show: [0.23, 0.37],
  },
  {
    id: "tree-star",
    asset: "star3",
    pos: [0, 7, 0],
    size: 2.8,
    show: [0.23, 0.37],
  },
  {
    id: "tree-pine-l",
    asset: "pine4",
    pos: [-11, -5, -8],
    size: 10,
    show: [0.2, 0.37],
    opacity: 0.7,
  },
  {
    id: "tree-pine-r",
    asset: "pine2",
    pos: [11, -5, -9],
    size: 10,
    show: [0.2, 0.37],
    opacity: 0.7,
  },

  /* =========================== CHRISTMAS =========================== */
  {
    id: "xmas-bg",
    asset: "xmasA",
    pos: [0, 0, -26],
    size: [46, 30],
    fit: "cover",
    billboard: false,
    show: [0.37, 0.51],
    opacity: 0.85,
  },
  {
    id: "xmas-bg-2",
    asset: "xmasB",
    pos: [-12, 1, -20],
    size: 20,
    show: [0.38, 0.51],
    opacity: 0.5,
  },
  {
    id: "xmas-bg-3",
    asset: "xmasC",
    pos: [12, 1, -21],
    size: 20,
    show: [0.38, 0.51],
    opacity: 0.5,
  },
  {
    id: "xmas-wreath",
    asset: "wreath",
    pos: [0, 0, 1.5],
    size: 8.5,
    show: [0.39, 0.51],
    opacity: 0.95,
  },
  {
    id: "xmas-globe",
    asset: "snowglobe",
    pos: [0, -4, -1],
    size: 6,
    show: [0.41, 0.51],
  },
  {
    id: "xmas-gift-1",
    asset: "gift3",
    pos: [-7, -4, 2],
    size: 4,
    show: [0.41, 0.51],
  },
  {
    id: "xmas-gift-2",
    asset: "gift4",
    pos: [7, -4, 2],
    size: 4,
    show: [0.41, 0.51],
  },
  {
    id: "xmas-gift-3",
    asset: "gift1",
    pos: [0, -5, 3],
    size: 3.6,
    show: [0.42, 0.51],
  },
  {
    id: "xmas-orn-1",
    asset: "orn4",
    pos: [-9, 4, 0],
    size: 2.4,
    show: [0.41, 0.51],
  },
  {
    id: "xmas-orn-2",
    asset: "orn1",
    pos: [9, 4, 0],
    size: 2.4,
    show: [0.41, 0.51],
  },
  {
    id: "xmas-star-1",
    asset: "star4",
    pos: [-5, 7, 0],
    size: 2,
    show: [0.43, 0.51],
  },
  {
    id: "xmas-star-2",
    asset: "star3",
    pos: [5, 7, -1],
    size: 2,
    show: [0.43, 0.51],
  },
  {
    id: "xmas-pine-1",
    asset: "pine2",
    pos: [-16, -5, -8],
    size: 8,
    show: [0.39, 0.51],
    opacity: 0.7,
  },
  {
    id: "xmas-pine-2",
    asset: "pine4",
    pos: [16, -5, -8],
    size: 8,
    show: [0.39, 0.51],
    opacity: 0.7,
  },

  /* ============================ PORTAL ============================= */
  {
    id: "portal-bg",
    asset: "aurora",
    pos: [0, 0, -28],
    size: [56, 32],
    fit: "cover",
    billboard: false,
    show: [0.51, 0.65],
    opacity: 0.6,
  },
  {
    id: "portal-hero",
    asset: "galaxy1",
    pos: [0, 0, -5],
    size: 9.5,
    show: [0.51, 0.65],
  },
  {
    id: "portal-g2",
    asset: "galaxy2",
    pos: [-9, 2, -9],
    size: 8,
    show: [0.52, 0.65],
    opacity: 0.95,
  },
  {
    id: "portal-g3",
    asset: "galaxy3",
    pos: [9, -2, -10],
    size: 8,
    show: [0.52, 0.65],
    opacity: 0.95,
  },
  {
    id: "portal-g4",
    asset: "galaxy4",
    pos: [0, 6, -12],
    size: 9,
    show: [0.52, 0.65],
    opacity: 0.9,
  },
  {
    id: "portal-g1-deep",
    asset: "galaxy1",
    pos: [-6, -5, -16],
    size: 10,
    show: [0.53, 0.65],
    opacity: 0.8,
  },
  {
    id: "portal-orn-1",
    asset: "orn1",
    pos: [-4, 1, -2],
    size: 3,
    show: [0.53, 0.65],
  },
  {
    id: "portal-orn-2",
    asset: "orn3",
    pos: [4, -1, -3],
    size: 3.2,
    show: [0.53, 0.65],
  },
  {
    id: "portal-orn-3",
    asset: "orn4",
    pos: [0, 5, -1],
    size: 2.6,
    show: [0.54, 0.65],
  },
  {
    id: "portal-moon",
    asset: "moon",
    pos: [0, 0, -22],
    size: 10,
    show: [0.51, 0.65],
    opacity: 0.8,
  },
  {
    id: "portal-star-1",
    asset: "star3",
    pos: [-11, 6, -6],
    size: 3,
    show: [0.53, 0.65],
  },
  {
    id: "portal-star-2",
    asset: "star4",
    pos: [11, -6, -7],
    size: 3,
    show: [0.53, 0.65],
  },

  /* ============================ AURORA ============================= */
  {
    id: "aurora-bg",
    asset: "aurora",
    pos: [0, 0, -30],
    size: [62, 34],
    fit: "cover",
    billboard: false,
    show: [0.65, 0.81],
  },
  {
    id: "aurora-sky",
    asset: "skyA",
    pos: [0, 5, -42],
    size: [80, 44],
    fit: "cover",
    billboard: false,
    show: [0.65, 0.81],
    opacity: 0.6,
  },
  {
    id: "aurora-sky-2",
    asset: "skyB",
    pos: [0, -6, -40],
    size: [70, 38],
    fit: "cover",
    billboard: false,
    show: [0.65, 0.81],
    opacity: 0.4,
  },
  {
    id: "aurora-mtn-1",
    asset: "mountains1",
    pos: [-14, -6, -18],
    size: 15,
    show: [0.66, 0.81],
  },
  {
    id: "aurora-mtn-2",
    asset: "mountains4",
    pos: [14, -6, -18],
    size: 15,
    show: [0.66, 0.81],
  },
  {
    id: "aurora-pine-1",
    asset: "pine4",
    pos: [-20, -5, -11],
    size: 9,
    show: [0.66, 0.81],
    opacity: 0.9,
  },
  {
    id: "aurora-pine-2",
    asset: "pine2",
    pos: [20, -5, -12],
    size: 9,
    show: [0.66, 0.81],
    opacity: 0.9,
  },
  {
    id: "aurora-reindeer-1",
    asset: "reindeer1",
    pos: [-5, 3, -7],
    size: 4.5,
    show: [0.68, 0.81],
  },
  {
    id: "aurora-reindeer-2",
    asset: "reindeer2",
    pos: [4, 5, -9],
    size: 4.5,
    show: [0.68, 0.81],
  },
  {
    id: "aurora-reindeer-3",
    asset: "reindeer3",
    pos: [9, 2, -8],
    size: 4,
    show: [0.68, 0.81],
  },
  {
    id: "aurora-reindeer-4",
    asset: "reindeer4",
    pos: [-10, 0, -9],
    size: 4,
    show: [0.68, 0.81],
  },
  {
    id: "aurora-sleigh-1",
    asset: "sleigh1",
    pos: [0, 3, -6],
    size: 6.5,
    show: [0.69, 0.81],
  },
  {
    id: "aurora-sleigh-2",
    asset: "sleigh2",
    pos: [6, 0, -7],
    size: 5.5,
    show: [0.69, 0.81],
  },
  {
    id: "aurora-sleigh-4",
    asset: "sleigh4",
    pos: [-6, -1, -7],
    size: 5.5,
    show: [0.69, 0.81],
  },
  {
    id: "aurora-globe",
    asset: "snowglobe",
    pos: [0, -4, -3],
    size: 7,
    show: [0.7, 0.81],
  },
  {
    id: "aurora-moon",
    asset: "moon",
    pos: [11, 7, -20],
    size: 4.5,
    show: [0.66, 0.81],
  },
  {
    id: "aurora-star-1",
    asset: "star4",
    pos: [-3, 7, -5],
    size: 2.4,
    show: [0.68, 0.81],
  },
  {
    id: "aurora-galaxy-1",
    asset: "galaxy2",
    pos: [-14, 5, -16],
    size: 3,
    show: [0.67, 0.81],
    opacity: 0.7,
  },
  {
    id: "aurora-galaxy-2",
    asset: "galaxy4",
    pos: [14, -4, -16],
    size: 3,
    show: [0.67, 0.81],
    opacity: 0.7,
  },

  /* =========================== NEW YEAR ============================ */
  {
    id: "ny-bg",
    asset: "nyBg",
    pos: [0, 0, -28],
    size: [58, 34],
    fit: "cover",
    billboard: false,
    show: [0.81, 1.02],
  },
  {
    id: "ny-fire-1",
    asset: "nyA",
    pos: [-10, 5, -14],
    size: [16, 9],
    fit: "cover",
    additive: true,
    show: [0.82, 1.02],
  },
  {
    id: "ny-fire-2",
    asset: "nyB",
    pos: [10, 7, -15],
    size: [16, 9],
    fit: "cover",
    additive: true,
    show: [0.83, 1.02],
    opacity: 0.95,
  },
  {
    id: "ny-fire-3",
    asset: "nyC",
    pos: [-12, -4, -16],
    size: [15, 8.5],
    fit: "cover",
    additive: true,
    show: [0.84, 1.02],
    opacity: 0.9,
  },
  {
    id: "ny-fire-4",
    asset: "nyD",
    pos: [12, -3, -17],
    size: [15, 8.5],
    fit: "cover",
    additive: true,
    show: [0.84, 1.02],
    opacity: 0.9,
  },
  {
    id: "ny-fire-5",
    asset: "nyE",
    pos: [0, 10, -18],
    size: [18, 10],
    fit: "cover",
    additive: true,
    show: [0.85, 1.02],
    opacity: 0.9,
  },
  {
    id: "ny-fire-6",
    asset: "nyF",
    pos: [0, -7, -19],
    size: [18, 10],
    fit: "cover",
    additive: true,
    show: [0.86, 1.02],
    opacity: 0.85,
  },
  {
    id: "ny-galaxy-1",
    asset: "galaxy1",
    pos: [-7, 2, -3],
    size: 4,
    show: [0.88, 1.02],
  },
  {
    id: "ny-galaxy-2",
    asset: "galaxy3",
    pos: [7, 3, -4],
    size: 4,
    show: [0.88, 1.02],
  },
  {
    id: "ny-galaxy-3",
    asset: "galaxy2",
    pos: [-5, -3, -2],
    size: 3,
    show: [0.9, 1.02],
  },
  {
    id: "ny-galaxy-4",
    asset: "galaxy4",
    pos: [5, -2, -3],
    size: 3,
    show: [0.9, 1.02],
  },
  {
    id: "ny-star-1",
    asset: "star3",
    pos: [-3, 6, -1],
    size: 2.8,
    show: [0.88, 1.02],
  },
  {
    id: "ny-star-2",
    asset: "star4",
    pos: [3, 6, -2],
    size: 2.8,
    show: [0.88, 1.02],
  },
  {
    id: "ny-moon",
    asset: "moon",
    pos: [11, 8, -20],
    size: 4,
    show: [0.82, 1.02],
    opacity: 0.9,
  },
  {
    id: "ny-globe",
    asset: "snowglobe",
    pos: [-10, -5, -5],
    size: 4,
    show: [0.88, 1.02],
    opacity: 0.8,
  },
  {
    id: "ny-reindeer",
    asset: "reindeer1",
    pos: [11, -5, -6],
    size: 3.5,
    show: [0.88, 1.02],
    opacity: 0.8,
  },
];

/* ------------------------------------------------------------------ */
/* Snow — always alive                                                */
/* ------------------------------------------------------------------ */

function makeDotTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.8)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Snow() {
  const ref = useRef();
  const count = 1800;

  const { positions, speeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * 48;
      pos[i * 3 + 1] = Math.random() * 24 - 8;
      pos[i * 3 + 2] = Math.random() * 24 - 14;
      spd[i] = 0.5 + Math.random() * 0.9;
    }
    return { positions: pos, speeds: spd };
  }, []);

  const dot = useMemo(() => makeDotTexture(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const arr = positions;
    for (let i = 0; i < count; i++) {
      const iy = i * 3 + 1;
      let y = arr[iy] - speeds[i] * dt;
      if (y < -10) y = 12;
      arr[iy] = y;
      arr[i * 3] += Math.sin(state.clock.elapsedTime * 0.18 + i) * 0.002;
    }
    if (ref.current) {
      ref.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        map={dot}
        size={0.085}
        transparent
        opacity={0.62}
        depthWrite={false}
        sizeAttenuation
        blending={THREE.NormalBlending}
        toneMapped={false}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Camera rig                                                         */
/* ------------------------------------------------------------------ */

function Rig() {
  const { camera } = useThree();
  const lookSmooth = useRef(new THREE.Vector3(0, 0.2, 0));

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);

    scrollState.current = THREE.MathUtils.damp(
      scrollState.current,
      scrollState.target,
      3.5,
      dt
    );

    const p = scrollState.current;
    const pos = sampleVec(CAMERA_KEYS, p, "pos");
    const look = sampleVec(CAMERA_KEYS, p, "look");
    const t = state.clock.elapsedTime;

    pos.x += state.pointer.x * 0.35 + Math.sin(t * 0.18) * 0.05;
    pos.y += state.pointer.y * 0.25 + Math.sin(t * 0.23) * 0.04;

    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      pos.x,
      2.4,
      dt
    );
    camera.position.y = THREE.MathUtils.damp(
      camera.position.y,
      pos.y,
      2.4,
      dt
    );
    camera.position.z = THREE.MathUtils.damp(
      camera.position.z,
      pos.z,
      2.4,
      dt
    );

    lookSmooth.current.x = THREE.MathUtils.damp(
      lookSmooth.current.x,
      look.x,
      2.8,
      dt
    );
    lookSmooth.current.y = THREE.MathUtils.damp(
      lookSmooth.current.y,
      look.y,
      2.8,
      dt
    );
    lookSmooth.current.z = THREE.MathUtils.damp(
      lookSmooth.current.z,
      look.z,
      2.8,
      dt
    );

    camera.lookAt(lookSmooth.current);
    camera.rotation.z += Math.sin(t * 0.08) * 0.004;

    camera.fov = THREE.MathUtils.damp(camera.fov, 48 + p * 4, 2, dt);
    camera.updateProjectionMatrix();
  }, 1);

  return null;
}

/* ------------------------------------------------------------------ */
/* Scene                                                              */
/* ------------------------------------------------------------------ */

function Scene() {
  return (
    <>
      <color attach="background" args={["#050816"]} />
      <Rig />
      <Snow />

      {LAYOUT.map((item) => (
        <Suspense key={item.id} fallback={null}>
          <Card {...item} />
        </Suspense>
      ))}

      <EffectComposer multisampling={4}>
        <Bloom
          mipmapBlur
          luminanceThreshold={0.72}
          luminanceSmoothing={0.3}
          intensity={0.65}
          radius={0.72}
        />
        <Vignette eskil={false} offset={0.28} darkness={0.55} />
        <Noise opacity={0.025} />
      </EffectComposer>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Overlay + audio                                                    */
/* ------------------------------------------------------------------ */

export default function App() {
  const audioRef = useRef(null);
  const [entered, setEntered] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [chapter, setChapter] = useState("arrival");

  useEffect(() => {
    document.body.classList.add("locked");
    return () => document.body.classList.remove("locked");
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const max =
        document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      scrollState.target = p;
      const next = chapterAt(p);
      setChapter((c) => (c === next ? c : next));
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const start = async () => {
    setEntered(true);
    document.body.classList.remove("locked");
    window.scrollTo(0, 0);

    const a = audioRef.current;
    if (!a) return;

    try {
      a.volume = 0;
      await a.play();
      setSoundOn(true);

      let v = 0;
      const id = setInterval(() => {
        v = Math.min(1, v + 0.035);
        a.volume = v;
        if (v >= 1) clearInterval(id);
      }, 60);
    } catch {
      setSoundOn(false);
    }
  };

  const toggleSound = async () => {
    const a = audioRef.current;
    if (!a) return;

    if (a.paused) {
      try {
        await a.play();
        setSoundOn(true);
      } catch {
        /* ignore */
      }
    } else {
      a.pause();
      setSoundOn(false);
    }
  };

  return (
    <>
      <div id="scroll-track" />

      <div className="canvas-wrap">
        <Canvas
          dpr={[1, 1.8]}
          gl={{
            antialias: false,
            alpha: false,
            powerPreference: "high-performance",
          }}
          camera={{
            position: [0, 0.3, 14],
            fov: 48,
            near: 0.1,
            far: 220,
          }}
          onCreated={({ gl }) => {
            gl.toneMappingExposure = 1.05;
          }}
        >
          <Scene />
        </Canvas>
      </div>

      <div className="overlay" data-chapter={chapter}>
        <div className="chapter-copy">
          <div className="chapter-text text-christmas">
            Merry Christmas
          </div>
          <div className="chapter-text text-newyear">
            Happy New Year
          </div>
          <div className="year text-year">2027</div>
        </div>

        <div className="caption cap-tree">
          a tree, a little brighter
        </div>
        <div className="caption cap-portal">
          through the glass
        </div>
        <div className="caption cap-aurora">
          somewhere above the snow
        </div>
        <div className="caption cap-newyear">
          and so, a new year
        </div>

        <div className="scroll-hint">scroll to begin</div>
      </div>

      {entered && (
        <button
          className="sound-toggle"
          onClick={toggleSound}
          aria-label="Toggle music"
        >
          {soundOn ? "Sound on" : "Sound off"}
        </button>
      )}

      {!entered && (
        <div className="entry">
          <div className="entry-glow" />
          <p className="eyebrow">one night · one wish</p>
          <h1>One Christmas Night</h1>
          <p className="sub">
            A slow scroll through snow, light and midnight.
          </p>
          <button className="enter" onClick={start}>
            Enter with sound
          </button>
          <p className="tiny">Best with headphones</p>
        </div>
      )}

      <audio ref={audioRef} src={AUDIO} loop preload="auto" />
    </>
  );
}