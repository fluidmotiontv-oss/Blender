import * as THREE from 'three';
import { ReconstructedModelData, PrintAuditResult } from '../types';

/**
 * Downloads a text or binary blob to user disk
 */
export function downloadFile(content: string | Uint8Array | Blob, filename: string, mimeType: string) {
  let blob: Blob;
  if (content instanceof Blob) {
    blob = content;
  } else if (content instanceof Uint8Array) {
    blob = new Blob([content as any], { type: mimeType });
  } else {
    blob = new Blob([content], { type: mimeType });
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Exports Three.js BufferGeometry to Wavefront .OBJ format
 */
export function exportToOBJ(
  geometry: THREE.BufferGeometry,
  modelName: string,
  includeMtl = true
): string {
  const cleanName = modelName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'Model_3D';
  const posAttr = geometry.attributes.position;
  const normAttr = geometry.attributes.normal;
  const uvAttr = geometry.attributes.uv;
  const colorAttr = geometry.attributes.color;
  const indexAttr = geometry.index;

  const lines: string[] = [
    `# Blender 3D AI Studio OBJ Exporter`,
    `# Model: ${cleanName}`,
    `# Vertices: ${posAttr.count}`,
    `# Timestamp: ${new Date().toISOString()}`,
    ``,
  ];

  if (includeMtl) {
    lines.push(`mtllib ${cleanName}.mtl`);
  }

  lines.push(`o ${cleanName}`);
  lines.push(``);

  // Vertices (with optional vertex colors r g b supported by Blender 4.x+)
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    if (colorAttr) {
      const r = colorAttr.getX(i);
      const g = colorAttr.getY(i);
      const b = colorAttr.getZ(i);
      lines.push(
        `v ${x.toFixed(4)} ${y.toFixed(4)} ${z.toFixed(4)} ${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)}`
      );
    } else {
      lines.push(`v ${x.toFixed(4)} ${y.toFixed(4)} ${z.toFixed(4)}`);
    }
  }

  // Texture coordinates
  if (uvAttr) {
    lines.push(``);
    for (let i = 0; i < uvAttr.count; i++) {
      const u = uvAttr.getX(i);
      const v = uvAttr.getY(i);
      lines.push(`vt ${u.toFixed(4)} ${v.toFixed(4)}`);
    }
  }

  // Normals
  if (normAttr) {
    lines.push(``);
    for (let i = 0; i < normAttr.count; i++) {
      const nx = normAttr.getX(i);
      const ny = normAttr.getY(i);
      const nz = normAttr.getZ(i);
      lines.push(`vn ${nx.toFixed(4)} ${ny.toFixed(4)} ${nz.toFixed(4)}`);
    }
  }

  lines.push(``);
  if (includeMtl) {
    lines.push(`usemtl ${cleanName}_Material`);
  }
  lines.push(`s 1`);

  // Faces (1-indexed)
  const hasUV = !!uvAttr;
  const hasNorm = !!normAttr;

  const triCount = indexAttr ? indexAttr.count / 3 : posAttr.count / 3;

  for (let i = 0; i < triCount; i++) {
    const i0 = (indexAttr ? indexAttr.getX(i * 3) : i * 3) + 1;
    const i1 = (indexAttr ? indexAttr.getX(i * 3 + 1) : i * 3 + 1) + 1;
    const i2 = (indexAttr ? indexAttr.getX(i * 3 + 2) : i * 3 + 2) + 1;

    if (hasUV && hasNorm) {
      lines.push(`f ${i0}/${i0}/${i0} ${i1}/${i1}/${i1} ${i2}/${i2}/${i2}`);
    } else if (hasNorm) {
      lines.push(`f ${i0}//${i0} ${i1}//${i1} ${i2}//${i2}`);
    } else {
      lines.push(`f ${i0} ${i1} ${i2}`);
    }
  }

  return lines.join('\n');
}

/**
 * Exports Material Library (.MTL)
 */
export function exportToMTL(
  modelName: string,
  materialSpecs: { baseColor: string; roughness: number; metalness: number }
): string {
  const cleanName = modelName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'Model_3D';
  const c = new THREE.Color(materialSpecs.baseColor);

  return [
    `# Blender 3D AI Studio Material Library`,
    `# Material Name: ${cleanName}_Material`,
    ``,
    `newmtl ${cleanName}_Material`,
    `Ka 0.2000 0.2000 0.2000`,
    `Kd ${c.r.toFixed(4)} ${c.g.toFixed(4)} ${c.b.toFixed(4)}`,
    `Ks ${(1.0 - materialSpecs.roughness).toFixed(4)} ${(1.0 - materialSpecs.roughness).toFixed(4)} ${(1.0 - materialSpecs.roughness).toFixed(4)}`,
    `Ns ${(100 * (1.0 - materialSpecs.roughness)).toFixed(2)}`,
    `d 1.0000`,
    `illum 2`,
    `# PBR Physical extensions`,
    `Pr ${materialSpecs.roughness.toFixed(4)}`,
    `Pm ${materialSpecs.metalness.toFixed(4)}`,
  ].join('\n');
}

/**
 * Exports Standard Binary STL (preferred for 3D printing slicers)
 */
export function exportToSTLBinary(
  geometry: THREE.BufferGeometry,
  modelName: string
): Uint8Array {
  const posAttr = geometry.attributes.position;
  const indexAttr = geometry.index;
  const triCount = indexAttr ? indexAttr.count / 3 : posAttr.count / 3;

  // Header 80 bytes + 4 bytes triCount + 50 bytes per triangle
  const bufferSize = 84 + triCount * 50;
  const buffer = new ArrayBuffer(bufferSize);
  const dataView = new DataView(buffer);

  // 80-byte header
  const headerStr = `BlenderAI 3D STL Binary Export: ${modelName}`.slice(0, 80);
  for (let i = 0; i < 80; i++) {
    dataView.setUint8(i, i < headerStr.length ? headerStr.charCodeAt(i) : 32);
  }

  // 4-byte unsigned int triangle count (Little Endian)
  dataView.setUint32(80, triCount, true);

  let offset = 84;
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const pC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i < triCount; i++) {
    const i0 = indexAttr ? indexAttr.getX(i * 3) : i * 3;
    const i1 = indexAttr ? indexAttr.getX(i * 3 + 1) : i * 3 + 1;
    const i2 = indexAttr ? indexAttr.getX(i * 3 + 2) : i * 3 + 2;

    pA.fromBufferAttribute(posAttr, i0);
    pB.fromBufferAttribute(posAttr, i1);
    pC.fromBufferAttribute(posAttr, i2);

    // Compute facet normal
    e1.subVectors(pB, pA);
    e2.subVectors(pC, pA);
    normal.crossVectors(e1, e2).normalize();

    // Normal (3 x float32)
    dataView.setFloat32(offset, normal.x, true);
    dataView.setFloat32(offset + 4, normal.y, true);
    dataView.setFloat32(offset + 8, normal.z, true);
    offset += 12;

    // Vertex 1
    dataView.setFloat32(offset, pA.x, true);
    dataView.setFloat32(offset + 4, pA.y, true);
    dataView.setFloat32(offset + 8, pA.z, true);
    offset += 12;

    // Vertex 2
    dataView.setFloat32(offset, pB.x, true);
    dataView.setFloat32(offset + 4, pB.y, true);
    dataView.setFloat32(offset + 8, pB.z, true);
    offset += 12;

    // Vertex 3
    dataView.setFloat32(offset, pC.x, true);
    dataView.setFloat32(offset + 4, pC.y, true);
    dataView.setFloat32(offset + 8, pC.z, true);
    offset += 12;

    // Attribute byte count (uint16)
    dataView.setUint16(offset, 0, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

/**
 * Exports Comprehensive Asset Manifest for Game Engines (Unreal, Unity, Godot) & Blender
 */
export function exportAssetManifest(
  modelData: ReconstructedModelData,
  audit: PrintAuditResult
): string {
  const manifest = {
    schemaVersion: '1.0.0',
    assetName: modelData.name,
    category: modelData.category,
    authoringDCC: 'Blender 3D AI Studio',
    units: 'millimeters',
    coordinateSystem: 'Right-Handed Z-Up (Blender / Unreal Standard)',
    scale: 1.0,
    dimensionsMm: modelData.dimensionsMm,
    geometry: {
      type: modelData.geometryType,
      isWatertightManifold: audit.isManifold,
      nonManifoldEdgeCount: audit.nonManifoldEdges,
      surfaceAreaMm2: audit.surfaceAreaMm2,
      volumeMm3: audit.volumeMm3,
    },
    materialPbr: modelData.material,
    threeDPrintingSpecs: {
      isPrintReady: audit.isManifold && audit.fitsOnBed,
      recommendedOrientation: modelData.printability.recommendedOrientation,
      minWallThicknessMm: modelData.printability.minWallThicknessMm,
      estimatedWeightGrams: audit.estimatedWeightGrams,
      estimatedPrintTimeHours: audit.estimatedPrintTimeHours,
      overhangPercentage: audit.overhangPercentage,
      recommendedInfillPercent: modelData.printability.recommendedInfillPercent,
    },
    gameEngineIntegration: {
      unrealEngine5: {
        naniteCompatible: true,
        collisionMeshType: 'Convex Hull / Auto UCX',
        lumenRoughnessSupport: true,
        importScale: 1.0,
      },
      unity: {
        meshCompression: 'Medium',
        readWriteEnabled: false,
        importScale: 0.001, // Convert mm to meters
      },
      godot4: {
        generateColliders: 'Convex',
        importScale: 0.001,
      },
    },
    compositingPassesAvailable: [
      'Combined Beauty',
      'Camera Z-Depth',
      'Tangent/World Surface Normals',
      'Ambient Occlusion / Cavity',
      'Wireframe Topology',
      'MatCap Clay & Red Wax',
      'Silhouette Alpha Mask',
    ],
  };

  return JSON.stringify(manifest, null, 2);
}
