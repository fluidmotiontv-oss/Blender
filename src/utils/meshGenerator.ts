import * as THREE from 'three';
import { DepthAnalysisResult } from './depthEstimator';
import { applyBooleanModifiersToGeometry } from './booleanCsg';
import { ModifierStackState, PrintAuditResult, PrinterBedConfig } from '../types';

export interface GeneratedMeshResult {
  baseGeometry: THREE.BufferGeometry;
  geometry: THREE.BufferGeometry;
  audit: PrintAuditResult;
  vertexCount: number;
  triangleCount: number;
  booleanError?: string;
}

/**
 * Generates a 3D printable watertight mesh from depth and silhouette data,
 * then applies any active Boolean CSG operations.
 */
export function generateReconstructedMesh(
  depthData: DepthAnalysisResult,
  geometryType: 'volumetric_mesh' | 'revolved_lathe' | 'sculpted_relief',
  dimensionsMm: { width: number; depth: number; height: number },
  modifiers: ModifierStackState,
  bedConfig: PrinterBedConfig
): GeneratedMeshResult {
  let baseGeometry: THREE.BufferGeometry;

  if (geometryType === 'revolved_lathe') {
    baseGeometry = buildRevolvedLatheGeometry(depthData, dimensionsMm, modifiers);
  } else if (geometryType === 'sculpted_relief') {
    baseGeometry = buildSculptedReliefGeometry(depthData, dimensionsMm, modifiers);
  } else {
    baseGeometry = buildVolumetricSolidGeometry(depthData, dimensionsMm, modifiers);
  }

  // Ensure vertex normals and bounding boxes are computed
  baseGeometry.computeVertexNormals();
  baseGeometry.computeBoundingBox();

  return applyBooleansAndAudit(baseGeometry, dimensionsMm, modifiers, bedConfig);
}

/**
 * Evaluates active Boolean modifiers on an existing base BufferGeometry and runs the 3D print audit.
 */
export function applyBooleansAndAudit(
  baseGeometry: THREE.BufferGeometry,
  dimensionsMm: { width: number; depth: number; height: number },
  modifiers: ModifierStackState,
  bedConfig: PrinterBedConfig
): GeneratedMeshResult {
  const csgResult = applyBooleanModifiersToGeometry(
    baseGeometry,
    modifiers.booleanModifiers || [],
    modifiers.smoothNormals
  );

  const geometry = csgResult.geometry;
  if (!geometry.attributes.normal) {
    geometry.computeVertexNormals();
  }
  geometry.computeBoundingBox();

  const audit = auditGeometryFor3DPrinting(
    geometry,
    dimensionsMm,
    modifiers,
    bedConfig,
    csgResult.appliedCount > 0
  );

  return {
    baseGeometry,
    geometry,
    audit,
    vertexCount: geometry.attributes.position.count,
    triangleCount: geometry.index ? geometry.index.count / 3 : geometry.attributes.position.count / 3,
    booleanError: csgResult.error,
  };
}

/**
 * 1. Watertight Volumetric Solid Geometry
 * Front surface + flat build plate base + perimeter side skirt.
 * Creates a zero-hole manifold solid.
 */
function buildVolumetricSolidGeometry(
  depthData: DepthAnalysisResult,
  dimensionsMm: { width: number; depth: number; height: number },
  modifiers: ModifierStackState
): THREE.BufferGeometry {
  const { width: resX, height: resY, depthBuffer, silhouetteMask } = depthData;

  // Decimation step: 1 (full), 2 (half), etc.
  const step = Math.max(1, Math.round(1 / Math.max(0.2, modifiers.decimateRatio)));
  const gridW = Math.floor(resX / step);
  const gridH = Math.floor(resY / step);

  const halfW = dimensionsMm.width / 2;
  const halfH = dimensionsMm.height / 2;
  const baseOffsetZ = Math.max(1.5, modifiers.solidifyBaseHeightMm);
  const depthZ = dimensionsMm.depth * modifiers.depthScale;
  const sym = modifiers.symmetryAxis;

  // Determine dominant half for X or Y reflection so off-center subjects reflect cleanly
  let usePositiveX = true;
  let usePositiveY = true;
  if (sym === 'x' || sym === 'y') {
    let posXMass = 0;
    let negXMass = 0;
    let posYMass = 0;
    let negYMass = 0;
    for (let gy = 0; gy < gridH; gy++) {
      const origY = Math.min(resY - 1, gy * step);
      for (let gx = 0; gx < gridW; gx++) {
        const origX = Math.min(resX - 1, gx * step);
        const idx = origY * resX + origX;
        const mass = silhouetteMask[idx] === 1 ? depthBuffer[idx] + 0.1 : 0;
        if (gx >= gridW / 2) posXMass += mass;
        else negXMass += mass;
        if (gy < gridH / 2) posYMass += mass;
        else negYMass += mass;
      }
    }
    usePositiveX = posXMass >= negXMass * 0.65;
    usePositiveY = posYMass >= negYMass * 0.65;
  }

  // For Z symmetry, compute max relief so mirrored double-sided mesh sits at Z >= 0
  const halfSkirt = Math.max(0.75, baseOffsetZ * 0.5);
  let maxHalfRelief = 0;
  if (sym === 'z') {
    for (let gy = 0; gy < gridH; gy++) {
      const origY = Math.min(resY - 1, gy * step);
      for (let gx = 0; gx < gridW; gx++) {
        const origX = Math.min(resX - 1, gx * step);
        const origIdx = origY * resX + origX;
        const dVal = silhouetteMask[origIdx] === 1 ? depthBuffer[origIdx] : 0.05;
        const hr = dVal * depthZ * 0.5;
        if (hr > maxHalfRelief) maxHalfRelief = hr;
      }
    }
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Map to store grid vertex index for front and back surfaces
  // Key: `${gx}_${gy}`
  const frontIndexMap = new Map<string, number>();
  const backIndexMap = new Map<string, number>();

  let vertCounter = 0;

  // Add front and back vertices for all active grid cells
  for (let gy = 0; gy < gridH; gy++) {
    const v = 1 - gy / (gridH - 1);
    const posY = (v - 0.5) * dimensionsMm.height;

    for (let gx = 0; gx < gridW; gx++) {
      const u = gx / (gridW - 1);
      const posX = (u - 0.5) * dimensionsMm.width;

      let sampleGx = gx;
      let sampleGy = gy;
      if (sym === 'x') {
        sampleGx = usePositiveX ? Math.max(gx, gridW - 1 - gx) : Math.min(gx, gridW - 1 - gx);
      } else if (sym === 'y') {
        sampleGy = usePositiveY ? Math.min(gy, gridH - 1 - gy) : Math.max(gy, gridH - 1 - gy);
      }

      const origY = Math.min(resY - 1, sampleGy * step);
      const origX = Math.min(resX - 1, sampleGx * step);
      const origIdx = origY * resX + origX;
      const isFg = silhouetteMask[origIdx] === 1;

      // Depth value with base offset (or bilateral Z reflection)
      const dVal = isFg ? depthBuffer[origIdx] : 0.05;
      let frontZ = baseOffsetZ + dVal * depthZ;
      let backZ = 0.0; // Flat build plate base

      if (sym === 'z') {
        const halfRelief = dVal * depthZ * 0.5;
        const centerZ = halfSkirt + maxHalfRelief;
        frontZ = centerZ + halfSkirt + halfRelief;
        backZ = centerZ - (halfSkirt + halfRelief);
      }

      // Front vertex
      const fIdx = vertCounter++;
      positions.push(posX, posY, frontZ);
      uvs.push(u, v);
      frontIndexMap.set(`${gx}_${gy}`, fIdx);

      // Back vertex
      const bIdx = vertCounter++;
      positions.push(posX, posY, backZ);
      uvs.push(u, v);
      backIndexMap.set(`${gx}_${gy}`, bIdx);
    }
  }

  // Connect front and back grid quads
  for (let gy = 0; gy < gridH - 1; gy++) {
    for (let gx = 0; gx < gridW - 1; gx++) {
      const origY = Math.min(resY - 1, gy * step);
      const origX = Math.min(resX - 1, gx * step);
      const origIdx = origY * resX + origX;

      // Front quad (2 triangles, counter-clockwise facing forward +Z)
      const f00 = frontIndexMap.get(`${gx}_${gy}`)!;
      const f10 = frontIndexMap.get(`${gx + 1}_${gy}`)!;
      const f01 = frontIndexMap.get(`${gx}_${gy + 1}`)!;
      const f11 = frontIndexMap.get(`${gx + 1}_${gy + 1}`)!;

      indices.push(f00, f10, f11);
      indices.push(f00, f11, f01);

      // Back quad (2 triangles, clockwise facing backwards -Z towards build plate)
      const b00 = backIndexMap.get(`${gx}_${gy}`)!;
      const b10 = backIndexMap.get(`${gx + 1}_${gy}`)!;
      const b01 = backIndexMap.get(`${gx}_${gy + 1}`)!;
      const b11 = backIndexMap.get(`${gx + 1}_${gy + 1}`)!;

      indices.push(b00, b11, b10);
      indices.push(b00, b01, b11);
    }
  }

  // Perimeter Side Skirt (Watertight seam closing front and back)
  // Top boundary (gy = 0)
  for (let gx = 0; gx < gridW - 1; gx++) {
    const fA = frontIndexMap.get(`${gx}_0`)!;
    const fB = frontIndexMap.get(`${gx + 1}_0`)!;
    const bA = backIndexMap.get(`${gx}_0`)!;
    const bB = backIndexMap.get(`${gx + 1}_0`)!;
    indices.push(fA, bA, bB);
    indices.push(fA, bB, fB);
  }

  // Bottom boundary (gy = gridH - 1)
  for (let gx = 0; gx < gridW - 1; gx++) {
    const fA = frontIndexMap.get(`${gx}_${gridH - 1}`)!;
    const fB = frontIndexMap.get(`${gx + 1}_${gridH - 1}`)!;
    const bA = backIndexMap.get(`${gx}_${gridH - 1}`)!;
    const bB = backIndexMap.get(`${gx + 1}_${gridH - 1}`)!;
    indices.push(fA, fB, bB);
    indices.push(fA, bB, bA);
  }

  // Left boundary (gx = 0)
  for (let gy = 0; gy < gridH - 1; gy++) {
    const fA = frontIndexMap.get(`0_${gy}`)!;
    const fB = frontIndexMap.get(`0_${gy + 1}`)!;
    const bA = backIndexMap.get(`0_${gy}`)!;
    const bB = backIndexMap.get(`0_${gy + 1}`)!;
    indices.push(fA, fB, bB);
    indices.push(fA, bB, bA);
  }

  // Right boundary (gx = gridW - 1)
  for (let gy = 0; gy < gridH - 1; gy++) {
    const fA = frontIndexMap.get(`${gridW - 1}_${gy}`)!;
    const fB = frontIndexMap.get(`${gridW - 1}_${gy + 1}`)!;
    const bA = backIndexMap.get(`${gridW - 1}_${gy}`)!;
    const bB = backIndexMap.get(`${gridW - 1}_${gy + 1}`)!;
    indices.push(fA, bA, bB);
    indices.push(fA, bB, fB);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  return geometry;
}

/**
 * 2. Revolved Lathe Solid Geometry (Vases, Goblets, Cylindrical parts)
 */
function buildRevolvedLatheGeometry(
  depthData: DepthAnalysisResult,
  dimensionsMm: { width: number; depth: number; height: number },
  modifiers: ModifierStackState
): THREE.BufferGeometry {
  const { height: resY, depthBuffer, width: resX, silhouetteMask } = depthData;
  const radialSegments = Math.max(18, Math.round(36 * modifiers.decimateRatio));
  const heightSegments = Math.max(20, Math.round(50 * modifiers.decimateRatio));

  const points: THREE.Vector2[] = [];
  const maxRadiusMm = Math.max(dimensionsMm.width, dimensionsMm.depth) / 2;

  // Sample silhouette contour along height
  for (let j = 0; j <= heightSegments; j++) {
    const sampleJ =
      modifiers.symmetryAxis === 'y'
        ? Math.max(j, heightSegments - j)
        : j;
    const v = j / heightSegments;
    const sampleV = sampleJ / heightSegments;
    const sampleY = Math.min(resY - 1, Math.floor((1 - sampleV) * (resY - 1)));
    const yMm = (v - 0.5) * dimensionsMm.height;

    // Scan horizontal line from center outward to find contour radius
    const midX = Math.floor(resX / 2);
    let rightExtent = 0;

    for (let x = midX; x < resX; x++) {
      const idx = sampleY * resX + x;
      if (silhouetteMask[idx] === 1 || depthBuffer[idx] > 0.15) {
        rightExtent = (x - midX) / (resX / 2);
      }
    }

    const radiusFactor = Math.max(0.12, rightExtent);
    const rMm = radiusFactor * maxRadiusMm;
    points.push(new THREE.Vector2(rMm, yMm));
  }

  // Ensure bottom is sealed with a flat build plate contact
  points.unshift(new THREE.Vector2(0.001, -dimensionsMm.height / 2));
  // Ensure top is closed
  points.push(new THREE.Vector2(0.001, dimensionsMm.height / 2));

  const latheGeom = new THREE.LatheGeometry(points, radialSegments);
  return latheGeom;
}

/**
 * 3. Sculpted Relief Solid Geometry (Coins, Medallions, Plaques)
 */
function buildSculptedReliefGeometry(
  depthData: DepthAnalysisResult,
  dimensionsMm: { width: number; depth: number; height: number },
  modifiers: ModifierStackState
): THREE.BufferGeometry {
  const { width: resX, height: resY, depthBuffer } = depthData;
  const segments = Math.max(32, Math.round(64 * modifiers.decimateRatio));

  const radius = Math.min(dimensionsMm.width, dimensionsMm.height) / 2;
  const baseHeight = Math.max(2.0, modifiers.solidifyBaseHeightMm);
  const reliefDepth = dimensionsMm.depth * modifiers.depthScale;

  // Base cylinder
  const cylinder = new THREE.CylinderGeometry(radius, radius, baseHeight, segments, 1, false);
  const posAttr = cylinder.attributes.position;
  const sym = modifiers.symmetryAxis;

  // Displace cap vertices according to depth data & symmetry plane
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);

    const sx = sym === 'x' ? Math.abs(x) : x;
    const sz = sym === 'y' ? Math.abs(z) : z;

    const u = Math.min(1, Math.max(0, (sx / radius) * 0.5 + 0.5));
    const v = Math.min(1, Math.max(0, (sz / radius) * 0.5 + 0.5));

    const px = Math.min(resX - 1, Math.floor(u * resX));
    const py = Math.min(resY - 1, Math.floor((1 - v) * resY));
    const depthVal = depthBuffer[py * resX + px];

    if (y > 0) {
      const topRelief = sym === 'z' ? depthVal * reliefDepth * 0.5 : depthVal * reliefDepth;
      posAttr.setY(i, baseHeight / 2 + topRelief);
    } else if (sym === 'z') {
      // Mirror relief onto opposite cap
      posAttr.setY(i, -(baseHeight / 2 + depthVal * reliefDepth * 0.5));
    } else {
      // Flat bottom build plate
      posAttr.setY(i, -baseHeight / 2);
    }
  }

  posAttr.needsUpdate = true;
  return cylinder;
}

/**
 * Physical 3D Print Audit and Manifold Topology Analysis
 */
export function auditGeometryFor3DPrinting(
  geometry: THREE.BufferGeometry,
  dimensionsMm: { width: number; depth: number; height: number },
  _modifiers: ModifierStackState,
  bedConfig: PrinterBedConfig,
  useBoundingBoxDims = false
): PrintAuditResult {
  const posAttr = geometry.attributes.position;
  const indexAttr = geometry.index;

  const triCount = indexAttr ? indexAttr.count / 3 : posAttr.count / 3;

  // Map every vertex index to a canonical spatial vertex ID so split/creased vertices
  // from CSG operations share topological edges properly.
  const canonIds = new Int32Array(posAttr.count);
  const posKeyToId = new Map<string, number>();
  let nextCanonId = 0;
  for (let v = 0; v < posAttr.count; v++) {
    const qx = Math.round(posAttr.getX(v) * 1000);
    const qy = Math.round(posAttr.getY(v) * 1000);
    const qz = Math.round(posAttr.getZ(v) * 1000);
    const key = `${qx}_${qy}_${qz}`;
    let cid = posKeyToId.get(key);
    if (cid === undefined) {
      cid = nextCanonId++;
      posKeyToId.set(key, cid);
    }
    canonIds[v] = cid;
  }

  // 1. Compute Manifold Edge Count & Volume via signed tetrahedra
  const edgeMap = new Map<string, number>();
  let signedVolumeSum = 0;
  let totalSurfaceArea = 0;
  let overhangCount = 0;
  let flatBaseArea = 0;
  let maxOverhangAngleDeg = 0;

  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const pC = new THREE.Vector3();
  const edge1 = new THREE.Vector3();
  const edge2 = new THREE.Vector3();
  const normal = new THREE.Vector3();

  // Vector pointing down along gravity / build plate normal
  const downVec = new THREE.Vector3(0, 0, -1);

  for (let i = 0; i < triCount; i++) {
    const i0 = indexAttr ? indexAttr.getX(i * 3) : i * 3;
    const i1 = indexAttr ? indexAttr.getX(i * 3 + 1) : i * 3 + 1;
    const i2 = indexAttr ? indexAttr.getX(i * 3 + 2) : i * 3 + 2;

    pA.fromBufferAttribute(posAttr, i0);
    pB.fromBufferAttribute(posAttr, i1);
    pC.fromBufferAttribute(posAttr, i2);

    // Signed tetrahedron volume
    signedVolumeSum += pA.dot(edge1.crossVectors(pB, pC)) / 6.0;

    // Triangle Area
    edge1.subVectors(pB, pA);
    edge2.subVectors(pC, pA);
    normal.crossVectors(edge1, edge2);
    const triArea = normal.length() * 0.5;
    totalSurfaceArea += triArea;
    normal.normalize();

    // Check bottom flat build plate area (normal pointing down)
    if (normal.z < -0.95 && Math.abs(pA.z) < 0.5 && Math.abs(pB.z) < 0.5 && Math.abs(pC.z) < 0.5) {
      flatBaseArea += triArea;
    }

    // Overhang check: angle with downwards vertical
    const dotDown = normal.dot(downVec);
    if (dotDown > 0.05) {
      const angleRad = Math.acos(Math.min(1, Math.max(-1, dotDown)));
      const angleDeg = (angleRad * 180) / Math.PI;
      const overhangAngle = 90 - angleDeg;
      if (overhangAngle > 45) {
        overhangCount++;
      }
      if (overhangAngle > maxOverhangAngleDeg) {
        maxOverhangAngleDeg = Math.round(overhangAngle);
      }
    }

    // Edge manifold tracking via canonical spatial vertices
    const c0 = canonIds[i0];
    const c1 = canonIds[i1];
    const c2 = canonIds[i2];
    if (c0 !== c1) addEdge(edgeMap, c0, c1);
    if (c1 !== c2) addEdge(edgeMap, c1, c2);
    if (c2 !== c0) addEdge(edgeMap, c2, c0);
  }

  // Count non-manifold edges (edges that don't have exactly 2 shared faces)
  let nonManifoldEdges = 0;
  edgeMap.forEach((count) => {
    if (count !== 2) {
      nonManifoldEdges++;
    }
  });

  const volumeMm3 = Math.abs(signedVolumeSum);
  const volumeCm3 = volumeMm3 / 1000;

  // PLA density ~1.24 g/cm3 with 20% infill and 3 perimeters
  const effectiveInfill = 0.22;
  const estimatedWeightGrams = Math.max(1, Math.round(volumeCm3 * 1.24 * effectiveInfill * 10) / 10);

  geometry.computeBoundingBox();
  const bbox = geometry.boundingBox;
  const dimX =
    useBoundingBoxDims && bbox
      ? Math.round((bbox.max.x - bbox.min.x) * 10) / 10
      : dimensionsMm.width;
  const dimY =
    useBoundingBoxDims && bbox
      ? Math.round((bbox.max.z - bbox.min.z) * 10) / 10
      : dimensionsMm.depth;
  const dimZ =
    useBoundingBoxDims && bbox
      ? Math.round((bbox.max.y - bbox.min.y) * 10) / 10
      : dimensionsMm.height;

  // Print time estimation: ~45 min per 20mm height + volume rate
  const estimatedPrintTimeHours = Math.max(
    0.5,
    Math.round(((dimZ / 20) * 0.75 + volumeCm3 * 0.08) * 10) / 10
  );

  // PLA cost ~ $20 / 1000g
  const costEstimateUsd = Math.round(estimatedWeightGrams * 0.02 * 100) / 100;

  // Bed fit test
  const fitsOnBed =
    dimX <= bedConfig.widthMm &&
    dimY <= bedConfig.depthMm &&
    dimZ <= bedConfig.heightMm;

  return {
    isManifold: nonManifoldEdges === 0,
    nonManifoldEdges,
    volumeMm3: Math.round(volumeMm3),
    surfaceAreaMm2: Math.round(totalSurfaceArea),
    overhangTrianglesCount: overhangCount,
    overhangPercentage: triCount > 0 ? Math.round((overhangCount / triCount) * 100) : 0,
    maxOverhangAngleDeg,
    flatBaseAreaMm2: Math.round(flatBaseArea),
    estimatedWeightGrams,
    estimatedPrintTimeHours,
    costEstimateUsd,
    dimensionsMm: {
      x: dimX,
      y: dimY,
      z: dimZ,
    },
    fitsOnBed,
  };
}

function addEdge(map: Map<string, number>, v1: number, v2: number) {
  const k = v1 < v2 ? `${v1}_${v2}` : `${v2}_${v1}`;
  map.set(k, (map.get(k) || 0) + 1);
}
