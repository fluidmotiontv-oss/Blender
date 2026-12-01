import { EnvironmentHdriPreset } from '../types';

export interface EnvironmentHdriOption {
  id: EnvironmentHdriPreset;
  label: string;
  description: string;
  backgroundBlurriness: number;
  backgroundIntensity: number;
}

export const ENVIRONMENT_HDRI_OPTIONS: EnvironmentHdriOption[] = [
  {
    id: 'studio',
    label: 'Studio',
    description: 'Neutral cyclorama dome with warm key & cool fill softbox panels',
    backgroundBlurriness: 0.08,
    backgroundIntensity: 0.9,
  },
  {
    id: 'city',
    label: 'City',
    description: 'Twilight urban skyline with warm amber & cool cyan architectural glow',
    backgroundBlurriness: 0.06,
    backgroundIntensity: 0.85,
  },
  {
    id: 'forest',
    label: 'Forest',
    description: 'Dappled woodland canopy with crisp sky zenith & mossy ground bounce',
    backgroundBlurriness: 0.08,
    backgroundIntensity: 0.85,
  },
  {
    id: 'sunset',
    label: 'Sunset',
    description: 'Golden-hour horizon glow with deep violet zenith & warm sun disc',
    backgroundBlurriness: 0.05,
    backgroundIntensity: 0.9,
  },
  {
    id: 'none',
    label: 'None (Solid Dark)',
    description: 'Clean #1E1E1E viewport backdrop with procedural studio reflections',
    backgroundBlurriness: 0,
    backgroundIntensity: 1,
  },
];

// Cache generated 6-face data URLs per preset so switching is instantaneous
const cubemapFaceCache = new Map<Exclude<EnvironmentHdriPreset, 'none'>, [string, string, string, string, string, string]>();

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates seamless 3D spherical environment radiance for a normalized direction (dx, dy, dz).
 */
function sampleHdriDirection(
  preset: Exclude<EnvironmentHdriPreset, 'none'>,
  dx: number,
  dy: number,
  dz: number
): [number, number, number] {
  const azimuth = Math.atan2(dz, dx); // [-PI, PI]

  if (preset === 'studio') {
    // Dark neutral Blender studio cyclorama
    const horizonMix = smoothstep(-0.35, 0.08, dy) * (1 - smoothstep(0.08, 0.85, dy));
    let r = lerp(22, 42, horizonMix);
    let g = lerp(25, 46, horizonMix);
    let b = lerp(32, 56, horizonMix);

    // Subtle zenith darkening
    const zenith = smoothstep(0.3, 1.0, dy);
    r = lerp(r, 18, zenith);
    g = lerp(g, 20, zenith);
    b = lerp(b, 28, zenith);

    // Softbox 1: Warm Key Light Panel (+X, +Y, +Z)
    const kDot = dx * 0.62 + dy * 0.58 + dz * 0.52;
    const keyPanel = smoothstep(0.84, 0.94, kDot);
    r += keyPanel * 225;
    g += keyPanel * 208;
    b += keyPanel * 182;

    // Softbox 2: Cool Fill Panel (-X, +Y, +Z)
    const fDot = dx * -0.7 + dy * 0.45 + dz * 0.55;
    const fillPanel = smoothstep(0.82, 0.93, fDot);
    r += fillPanel * 145;
    g += fillPanel * 175;
    b += fillPanel * 215;

    // Softbox 3: Overhead Rim Strip (+Y, -Z)
    const rDot = dy * 0.62 - dz * 0.78;
    const rimPanel = smoothstep(0.86, 0.96, rDot);
    r += rimPanel * 165;
    g += rimPanel * 195;
    b += rimPanel * 235;

    // Floor bounce ring
    const floorGlow = smoothstep(-0.1, -0.7, dy) * 0.25;
    r += floorGlow * 28;
    g += floorGlow * 30;
    b += floorGlow * 36;

    return [r, g, b];
  }

  if (preset === 'city') {
    // Twilight urban sky + skyline silhouette + glowing windows
    let r: number;
    let g: number;
    let b: number;

    if (dy >= 0) {
      const t = smoothstep(0, 0.75, dy);
      r = lerp(54, 14, t);
      g = lerp(70, 22, t);
      b = lerp(104, 48, t);
    } else {
      const t = smoothstep(0, -0.6, dy);
      r = lerp(38, 12, t);
      g = lerp(42, 14, t);
      b = lerp(56, 22, t);
    }

    // Distant horizon city haze
    const haze = Math.exp(-Math.abs(dy) * 9.0);
    r += haze * 55;
    g += haze * 45;
    b += haze * 62;

    // Procedural skyline towers around the horizon
    const sector = Math.floor(((azimuth + Math.PI) / (2 * Math.PI)) * 36);
    const hash = Math.abs(Math.sin(sector * 12.9898) * 43758.5453) % 1;
    const buildingTop = 0.04 + hash * 0.26;
    if (dy >= -0.04 && dy <= buildingTop) {
      // Dark skyscraper facade
      r = 14;
      g = 18;
      b = 28;

      // Lit window grid
      const uWin = (((azimuth + Math.PI) / (2 * Math.PI)) * 36 - sector) * 6;
      const vWin = ((dy + 0.04) / 0.3) * 18;
      const cellX = Math.floor(uWin);
      const cellY = Math.floor(vWin);
      const fx = uWin - cellX;
      const fy = vWin - cellY;
      if (fx > 0.28 && fx < 0.72 && fy > 0.3 && fy < 0.7) {
        const winSeed = Math.abs(Math.sin(sector * 78.233 + cellX * 37.719 + cellY * 93.13)) % 1;
        if (winSeed > 0.52) {
          if (winSeed > 0.82) {
            // Cool cyan office light
            r = 120;
            g = 210;
            b = 250;
          } else {
            // Warm sodium/amber window
            r = 248;
            g = 190;
            b = 98;
          }
        }
      }
    }

    // Moon / high specular highlight for metallic reflection
    const moonDot = dx * -0.5 + dy * 0.72 + dz * 0.48;
    const moonGlow = smoothstep(0.92, 0.99, moonDot);
    r += moonGlow * 180;
    g += moonGlow * 205;
    b += moonGlow * 245;

    return [r, g, b];
  }

  if (preset === 'forest') {
    // Sky zenith + sunlit canopy + mossy forest ground
    let r: number;
    let g: number;
    let b: number;

    if (dy >= 0) {
      const t = smoothstep(0, 0.85, dy);
      r = lerp(165, 68, t);
      g = lerp(218, 152, t);
      b = lerp(235, 224, t);
    } else {
      const t = smoothstep(0, -0.75, dy);
      r = lerp(52, 24, t);
      g = lerp(74, 38, t);
      b = lerp(38, 18, t);
    }

    // Layered woodland tree canopy silhouettes
    const wave1 = Math.sin(azimuth * 7) * 0.07 + Math.cos(azimuth * 17) * 0.04;
    const wave2 = Math.sin(azimuth * 11 + 1.4) * 0.09 + Math.cos(azimuth * 23) * 0.05;
    const canopyLimit = 0.22 + wave1 + wave2;

    if (dy > -0.05 && dy < canopyLimit) {
      const leafNoise = Math.abs(Math.sin(azimuth * 45 + dy * 60) * Math.cos(azimuth * 29 - dy * 40));
      r = lerp(22, 54, leafNoise);
      g = lerp(62, 128, leafNoise);
      b = lerp(28, 48, leafNoise);
    }

    // Sunlight shafts breaking through canopy
    const sunDot = dx * 0.55 + dy * 0.72 + dz * 0.42;
    const sunHalo = Math.pow(Math.max(0, sunDot), 10);
    const sunCore = smoothstep(0.96, 0.995, sunDot);
    r += sunHalo * 120 + sunCore * 220;
    g += sunHalo * 115 + sunCore * 215;
    b += sunHalo * 75 + sunCore * 175;

    return [r, g, b];
  }

  // 'sunset'
  let r: number;
  let g: number;
  let b: number;

  if (dy >= 0) {
    // Horizon gold -> crimson mid -> deep violet zenith
    const mid = smoothstep(0.0, 0.32, dy);
    const top = smoothstep(0.28, 0.88, dy);
    r = lerp(252, 198, mid);
    g = lerp(176, 68, mid);
    b = lerp(72, 92, mid);

    r = lerp(r, 38, top);
    g = lerp(g, 20, top);
    b = lerp(b, 68, top);
  } else {
    // Dusk ground/water reflection
    const t = smoothstep(0, -0.65, dy);
    r = lerp(95, 22, t);
    g = lerp(48, 14, t);
    b = lerp(52, 26, t);
  }

  // Glowing sunset sun disc & specular reflection streak
  const sunDirX = 0.76;
  const sunDirY = 0.19;
  const sunDirZ = -0.62;
  const sunDot = dx * sunDirX + dy * sunDirY + dz * sunDirZ;
  const sunCore = smoothstep(0.985, 0.997, sunDot);
  const sunCorona = Math.pow(Math.max(0, sunDot), 14);
  r += sunCorona * 165 + sunCore * 255;
  g += sunCorona * 95 + sunCore * 235;
  b += sunCorona * 28 + sunCore * 165;

  // Water specular shimmer below sun azimuth
  if (dy < 0) {
    const horizAlign = Math.max(0, dx * sunDirX + dz * sunDirZ);
    const shimmer = Math.pow(horizAlign, 18) * (1 - smoothstep(-0.02, -0.5, dy));
    r += shimmer * 195;
    g += shimmer * 115;
    b += shimmer * 42;
  }

  return [r, g, b];
}

/**
 * Generates 6 seamless cubemap face data URLs ordered for THREE.CubeTextureLoader:
 * [+X (px), -X (nx), +Y (py), -Y (ny), +Z (pz), -Z (nz)].
 */
export function getEnvironmentCubemapUrls(
  preset: Exclude<EnvironmentHdriPreset, 'none'>,
  faceSize = 128
): [string, string, string, string, string, string] {
  const cached = cubemapFaceCache.get(preset);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = faceSize;
  canvas.height = faceSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const empty = '';
    return [empty, empty, empty, empty, empty, empty];
  }

  const imageData = ctx.createImageData(faceSize, faceSize);
  const data = imageData.data;
  const urls: string[] = [];

  for (let face = 0; face < 6; face++) {
    for (let py = 0; py < faceSize; py++) {
      const v = ((py + 0.5) / faceSize) * 2 - 1; // [-1, 1] top to bottom
      for (let px = 0; px < faceSize; px++) {
        const u = ((px + 0.5) / faceSize) * 2 - 1; // [-1, 1] left to right

        let dx = 0;
        let dy = 0;
        let dz = 0;

        // Standard OpenGL / Three.js CubeTexture face orientation
        switch (face) {
          case 0: // +X
            dx = 1;
            dy = -v;
            dz = -u;
            break;
          case 1: // -X
            dx = -1;
            dy = -v;
            dz = u;
            break;
          case 2: // +Y
            dx = u;
            dy = 1;
            dz = v;
            break;
          case 3: // -Y
            dx = u;
            dy = -1;
            dz = -v;
            break;
          case 4: // +Z
            dx = u;
            dy = -v;
            dz = 1;
            break;
          case 5: // -Z
            dx = -u;
            dy = -v;
            dz = -1;
            break;
        }

        const invLen = 1 / Math.hypot(dx, dy, dz);
        const [r, g, b] = sampleHdriDirection(
          preset,
          dx * invLen,
          dy * invLen,
          dz * invLen
        );

        const idx = (py * faceSize + px) * 4;
        data[idx] = clamp255(r);
        data[idx + 1] = clamp255(g);
        data[idx + 2] = clamp255(b);
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imageData, 0, 0);
    urls.push(canvas.toDataURL('image/png'));
  }

  const tuple = urls as [string, string, string, string, string, string];
  cubemapFaceCache.set(preset, tuple);
  return tuple;
}
