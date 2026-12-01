import * as THREE from 'three';

const _baseColor = new THREE.Color();
const _brushColor = new THREE.Color();
const _sampleColor = new THREE.Color();

/**
 * Ensures geometry has a Float32 RGB 'color' BufferAttribute initialized to baseColorHex.
 */
export function ensureVertexColorAttribute(
  geometry: THREE.BufferGeometry,
  baseColorHex: string
): THREE.BufferAttribute {
  const existing = geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
  const count = geometry.attributes.position.count;

  if (existing && existing.count === count) {
    return existing;
  }

  _baseColor.set(baseColorHex || '#d6a374');
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const idx = i * 3;
    colors[idx] = _baseColor.r;
    colors[idx + 1] = _baseColor.g;
    colors[idx + 2] = _baseColor.b;
  }

  const attr = new THREE.Float32BufferAttribute(colors, 3);
  geometry.setAttribute('color', attr);
  return attr;
}

/**
 * Paints vertices in local mesh space around localPoint using a spherical brush.
 */
export function paintVerticesAtPoint(
  geometry: THREE.BufferGeometry,
  localPoint: THREE.Vector3,
  brushColorHex: string,
  baseColorHex: string,
  radiusMm: number,
  strength: number,
  falloff: 'smooth' | 'sharp'
): number {
  const posAttr = geometry.attributes.position;
  const colorAttr = ensureVertexColorAttribute(geometry, baseColorHex);

  _brushColor.set(brushColorHex);
  const tr = _brushColor.r;
  const tg = _brushColor.g;
  const tb = _brushColor.b;

  const rSq = radiusMm * radiusMm;
  const lx = localPoint.x;
  const ly = localPoint.y;
  const lz = localPoint.z;

  let paintedCount = 0;

  for (let i = 0; i < posAttr.count; i++) {
    const dx = posAttr.getX(i) - lx;
    const dy = posAttr.getY(i) - ly;
    const dz = posAttr.getZ(i) - lz;
    const distSq = dx * dx + dy * dy + dz * dz;

    if (distSq <= rSq) {
      const dist = Math.sqrt(distSq);
      const normDist = radiusMm > 0 ? dist / radiusMm : 0;
      const falloffWeight =
        falloff === 'smooth' ? Math.pow(Math.max(0, 1 - normDist), 1.4) : 1.0;
      const alpha = Math.min(1, Math.max(0.02, strength * falloffWeight));

      const cr = colorAttr.getX(i);
      const cg = colorAttr.getY(i);
      const cb = colorAttr.getZ(i);

      colorAttr.setXYZ(
        i,
        cr + (tr - cr) * alpha,
        cg + (tg - cg) * alpha,
        cb + (tb - cb) * alpha
      );
      paintedCount++;
    }
  }

  if (paintedCount > 0) {
    colorAttr.needsUpdate = true;
  }

  return paintedCount;
}

/**
 * Samples the nearest vertex color to localPoint (Eyedropper).
 */
export function sampleVertexColorAtPoint(
  geometry: THREE.BufferGeometry,
  localPoint: THREE.Vector3,
  fallbackColorHex: string
): string {
  const colorAttr = geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
  if (!colorAttr) return fallbackColorHex;

  const posAttr = geometry.attributes.position;
  let nearestIdx = 0;
  let minDistSq = Infinity;

  for (let i = 0; i < posAttr.count; i++) {
    const dx = posAttr.getX(i) - localPoint.x;
    const dy = posAttr.getY(i) - localPoint.y;
    const dz = posAttr.getZ(i) - localPoint.z;
    const dSq = dx * dx + dy * dy + dz * dz;
    if (dSq < minDistSq) {
      minDistSq = dSq;
      nearestIdx = i;
    }
  }

  _sampleColor.setRGB(
    colorAttr.getX(nearestIdx),
    colorAttr.getY(nearestIdx),
    colorAttr.getZ(nearestIdx)
  );
  return `#${_sampleColor.getHexString()}`;
}

/**
 * Flood-fills every vertex of the geometry with colorHex.
 */
export function fillAllVerticesWithColor(
  geometry: THREE.BufferGeometry,
  colorHex: string
): void {
  const posAttr = geometry.attributes.position;
  const colorAttr = ensureVertexColorAttribute(geometry, colorHex);
  _brushColor.set(colorHex);

  for (let i = 0; i < posAttr.count; i++) {
    colorAttr.setXYZ(i, _brushColor.r, _brushColor.g, _brushColor.b);
  }
  colorAttr.needsUpdate = true;
}

/**
 * Computes the average color across all mesh vertices (strided for speed).
 */
export function computeAverageVertexColor(geometry: THREE.BufferGeometry): string | null {
  const colorAttr = geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
  if (!colorAttr || colorAttr.count === 0) return null;

  const stride = Math.max(1, Math.floor(colorAttr.count / 1000));
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let samples = 0;

  for (let i = 0; i < colorAttr.count; i += stride) {
    rSum += colorAttr.getX(i);
    gSum += colorAttr.getY(i);
    bSum += colorAttr.getZ(i);
    samples++;
  }

  if (samples === 0) return null;
  _sampleColor.setRGB(rSum / samples, gSum / samples, bSum / samples);
  return `#${_sampleColor.getHexString()}`;
}
