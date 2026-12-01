import * as THREE from 'three';
import {
  ADDITION,
  Brush,
  CSGOperation,
  Evaluator,
  INTERSECTION,
  SUBTRACTION,
} from 'three-bvh-csg';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BooleanOperation, BooleanPrimitive } from '../types';

export interface BooleanCsgResult {
  geometry: THREE.BufferGeometry;
  appliedCount: number;
  error?: string;
}

/**
 * Builds a clean, watertight Z-up primitive BufferGeometry centered at local (0, 0, 0).
 * Used identically by both the 3D scene primitive overlay and the CSG boolean evaluator.
 */
export function createPrimitiveGeometry(prim: BooleanPrimitive): THREE.BufferGeometry {
  const sx = Math.max(2, prim.dimensionsMm.sizeX);
  const sy = Math.max(2, prim.dimensionsMm.sizeY);
  const sz = Math.max(2, prim.dimensionsMm.sizeZ);

  let geom: THREE.BufferGeometry;

  if (prim.shape === 'sphere') {
    geom = new THREE.SphereGeometry(0.5, 32, 24);
    geom.scale(sx, sy, sz);
  } else if (prim.shape === 'cylinder') {
    // Three.js CylinderGeometry is Y-up; rotate +90deg around X so its axis aligns with Z-up
    geom = new THREE.CylinderGeometry(0.5, 0.5, 1, 32, 1, false);
    geom.rotateX(Math.PI / 2);
    geom.scale(sx, sy, sz);
  } else {
    geom = new THREE.BoxGeometry(sx, sy, sz);
  }

  geom.clearGroups();
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

function mapBooleanOperation(op: BooleanOperation): CSGOperation {
  switch (op) {
    case 'union':
      return ADDITION;
    case 'difference':
      return SUBTRACTION;
    case 'intersect':
      return INTERSECTION;
  }
}

function prepareAttributeParity(
  geom: THREE.BufferGeometry,
  includeColor: boolean
): THREE.BufferGeometry {
  geom.clearGroups();

  // Strip any cached BVH/HalfEdge properties from previous runs
  const mutable = geom as THREE.BufferGeometry & {
    boundsTree?: unknown;
    halfEdges?: unknown;
    groupIndices?: unknown;
  };
  mutable.boundsTree = undefined;
  mutable.halfEdges = undefined;
  mutable.groupIndices = undefined;

  const posAttr = geom.getAttribute('position');
  if (!posAttr) return geom;

  if (!geom.getAttribute('normal')) {
    geom.computeVertexNormals();
  }

  if (!geom.getAttribute('uv')) {
    const uvs = new Float32Array(posAttr.count * 2);
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  }

  if (includeColor && !geom.getAttribute('color')) {
    const colors = new Float32Array(posAttr.count * 3);
    colors.fill(1.0);
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  } else if (!includeColor && geom.getAttribute('color')) {
    geom.deleteAttribute('color');
  }

  return geom;
}

function finalizeCsgGeometry(
  rawGeom: THREE.BufferGeometry,
  smoothNormals: boolean
): THREE.BufferGeometry {
  const clean = rawGeom.clone();
  clean.clearGroups();

  const mutable = clean as THREE.BufferGeometry & {
    boundsTree?: unknown;
    halfEdges?: unknown;
    groupIndices?: unknown;
  };
  mutable.boundsTree = undefined;
  mutable.halfEdges = undefined;
  mutable.groupIndices = undefined;

  try {
    if (smoothNormals && clean.attributes.position && clean.attributes.position.count > 0) {
      clean.deleteAttribute('normal');
      const welded = BufferGeometryUtils.mergeVertices(clean, 1e-4);
      const creased = BufferGeometryUtils.toCreasedNormals(welded, Math.PI / 4);
      clean.dispose();
      welded.dispose();
      creased.computeBoundingBox();
      creased.computeBoundingSphere();
      return creased;
    }
  } catch (err) {
    console.warn('Creased normal post-process skipped, falling back to flat/vertex normals:', err);
  }

  clean.computeVertexNormals();
  clean.computeBoundingBox();
  clean.computeBoundingSphere();
  return clean;
}

/**
 * Sequentially evaluates all enabled Boolean modifiers (Union, Difference, Intersect)
 * against a base watertight BufferGeometry using three-bvh-csg.
 */
export function applyBooleanModifiersToGeometry(
  baseGeometry: THREE.BufferGeometry,
  booleanModifiers: BooleanPrimitive[],
  smoothNormals: boolean
): BooleanCsgResult {
  const activeOps = (booleanModifiers || []).filter((b) => b.enabled);
  if (activeOps.length === 0) {
    return { geometry: baseGeometry, appliedCount: 0 };
  }

  const hasColor = Boolean(baseGeometry.getAttribute('color'));
  const workingBase = prepareAttributeParity(baseGeometry.clone(), hasColor);

  const evaluator = new Evaluator();
  evaluator.useGroups = false;
  evaluator.attributes = hasColor
    ? ['position', 'normal', 'uv', 'color']
    : ['position', 'normal', 'uv'];

  let currentBrush = new Brush(workingBase);
  currentBrush.updateMatrixWorld(true);

  let appliedCount = 0;

  for (const op of activeOps) {
    const primGeom = prepareAttributeParity(createPrimitiveGeometry(op), hasColor);
    const primBrush = new Brush(primGeom);
    primBrush.position.set(op.positionMm.x, op.positionMm.y, op.positionMm.z);
    primBrush.rotation.set(
      THREE.MathUtils.degToRad(op.rotationDeg.x),
      THREE.MathUtils.degToRad(op.rotationDeg.y),
      THREE.MathUtils.degToRad(op.rotationDeg.z)
    );
    primBrush.updateMatrixWorld(true);

    try {
      const nextBrush = evaluator.evaluate(
        currentBrush,
        primBrush,
        mapBooleanOperation(op.operation)
      );

      const nextPos = nextBrush.geometry.getAttribute('position');
      if (!nextPos || nextPos.count === 0) {
        nextBrush.disposeCacheData();
        nextBrush.geometry.dispose();
        primBrush.disposeCacheData();
        primGeom.dispose();

        const fallbackGeom = finalizeCsgGeometry(currentBrush.geometry, smoothNormals);
        currentBrush.disposeCacheData();
        currentBrush.geometry.dispose();

        return {
          geometry: fallbackGeom,
          appliedCount,
          error: `"${op.name}" (${op.operation}) resulted in an empty volume. Adjust primitive position to overlap the mesh.`,
        };
      }

      currentBrush.disposeCacheData();
      currentBrush.geometry.dispose();
      primBrush.disposeCacheData();
      primGeom.dispose();

      currentBrush = nextBrush;
      currentBrush.updateMatrixWorld(true);
      appliedCount++;
    } catch (err) {
      primBrush.disposeCacheData();
      primGeom.dispose();
      const fallbackGeom = finalizeCsgGeometry(currentBrush.geometry, smoothNormals);
      currentBrush.disposeCacheData();
      currentBrush.geometry.dispose();
      return {
        geometry: fallbackGeom,
        appliedCount,
        error: `CSG boolean evaluation failed on "${op.name}": ${
          err instanceof Error ? err.message : 'Unknown geometry error'
        }`,
      };
    }
  }

  const finalGeom = finalizeCsgGeometry(currentBrush.geometry, smoothNormals);
  currentBrush.disposeCacheData();
  currentBrush.geometry.dispose();

  return { geometry: finalGeom, appliedCount };
}
