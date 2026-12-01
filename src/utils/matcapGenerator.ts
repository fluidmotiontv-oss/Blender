import * as THREE from 'three';
import { MatCapType } from '../types';

const matcapCache = new Map<MatCapType, THREE.CanvasTexture>();

/**
 * Procedurally generates high-quality 256x256 MatCap spherical textures
 * Zero external file dependencies or 404s.
 */
export function getProceduralMatCapTexture(type: MatCapType): THREE.CanvasTexture {
  if (matcapCache.has(type)) {
    return matcapCache.get(type)!;
  }

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const center = size / 2;
  const radius = size / 2 - 2;

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let y = 0; y < size; y++) {
    const ny = (y - center) / radius;
    for (let x = 0; x < size; x++) {
      const nx = (x - center) / radius;
      const distSq = nx * nx + ny * ny;
      const idx = (y * size + x) * 4;

      if (distSq > 1.0) {
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = 0;
        continue;
      }

      const nz = Math.sqrt(1.0 - distSq);

      let r = 0, g = 0, b = 0;

      if (type === 'red_wax') {
        // ZBrush / Blender Classic Sculpting Red Wax
        // Warm diffuse + peach specular + dark rim
        const lightDir = { x: 0.35, y: -0.45, z: 0.8 };
        const len = Math.sqrt(lightDir.x ** 2 + lightDir.y ** 2 + lightDir.z ** 2);
        const l = { x: lightDir.x / len, y: lightDir.y / len, z: lightDir.z / len };

        const nDotL = Math.max(0, nx * l.x + ny * l.y + nz * l.z);
        const spec = Math.pow(Math.max(0, nx * l.x + ny * l.y + nz * l.z), 18);
        const rim = Math.pow(1.0 - nz, 2.5);

        r = 145 + nDotL * 70 + spec * 90 + rim * 30;
        g = 45 + nDotL * 30 + spec * 70 + rim * 20;
        b = 40 + nDotL * 25 + spec * 60 + rim * 30;
      } else if (type === 'clay') {
        // Neutral Studio Clay
        const nDotL = Math.max(0, nx * 0.4 - ny * 0.5 + nz * 0.75);
        const spec = Math.pow(Math.max(0, nx * 0.4 - ny * 0.5 + nz * 0.75), 12);
        const rim = Math.pow(1.0 - nz, 3.0);

        r = 135 + nDotL * 85 + spec * 50 + rim * 25;
        g = 130 + nDotL * 80 + spec * 50 + rim * 25;
        b = 125 + nDotL * 75 + spec * 50 + rim * 25;
      } else if (type === 'pearl') {
        // Iridescent Pearl
        const nDotL = Math.max(0, nx * 0.3 - ny * 0.5 + nz * 0.8);
        const spec = Math.pow(Math.max(0, nx * 0.3 - ny * 0.5 + nz * 0.8), 24);
        const irid = Math.sin((nx + ny) * 8.0) * 0.5 + 0.5;

        r = 180 + nDotL * 50 + spec * 80 + irid * 20;
        g = 190 + nDotL * 45 + spec * 80 + (1 - irid) * 30;
        b = 210 + nDotL * 40 + spec * 90 + irid * 35;
      } else if (type === 'chrome') {
        // High-contrast mirror chrome with studio horizon
        const elevation = ny;
        const horizon = Math.abs(elevation) < 0.08 ? 1.0 : 0.0;
        const isSky = elevation < 0;

        let baseVal = isSky ? 210 - elevation * 80 : 70 + elevation * 110;
        if (horizon) baseVal = 255;

        const spec = Math.pow(Math.max(0, nz), 16);
        r = Math.min(255, baseVal + spec * 80);
        g = Math.min(255, baseVal + spec * 80);
        b = Math.min(255, baseVal + 15 + spec * 90);
      } else if (type === 'jade') {
        // Translucent Emerald Jade
        const nDotL = Math.max(0, nx * 0.3 - ny * 0.4 + nz * 0.85);
        const rim = Math.pow(1.0 - nz, 2.0);
        r = 20 + nDotL * 40 + rim * 50;
        g = 95 + nDotL * 110 + rim * 90;
        b = 60 + nDotL * 80 + rim * 70;
      } else {
        // Zebra stripes for surface curvature inspection (ISO reflection curves)
        const stripe = Math.sin((nx * 1.5 + ny * 6.0) * Math.PI * 3.0);
        const isWhite = stripe > 0;
        const val = isWhite ? 245 : 25;
        r = val;
        g = val;
        b = val;
      }

      data[idx] = Math.min(255, Math.max(0, Math.round(r)));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      data[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  matcapCache.set(type, texture);
  return texture;
}
