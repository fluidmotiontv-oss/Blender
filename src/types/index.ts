export type ViewportShading =
  | 'wireframe'
  | 'solid'
  | 'matcap'
  | 'material'
  | 'rendered'
  | 'normals'
  | 'depth'
  | 'overhang_audit'
  | 'slicer';

export type MatCapType =
  | 'red_wax'
  | 'clay'
  | 'pearl'
  | 'chrome'
  | 'jade'
  | 'zebra';

export type WorkspaceTab =
  | 'viewport'
  | 'reconstruction'
  | 'modifiers'
  | 'printing'
  | 'compositing'
  | 'export';

export type EditorMode =
  | 'object'
  | 'edit'
  | 'sculpt'
  | 'print_audit';

export type PrinterBedPreset =
  | 'bambu_x1'
  | 'ender3'
  | 'prusa_mk4'
  | 'elegoo_saturn'
  | 'custom';

export interface PrinterBedConfig {
  id: PrinterBedPreset;
  name: string;
  widthMm: number;
  depthMm: number;
  heightMm: number;
  bedType: 'fdm' | 'sla';
}

export interface ReconstructedModelData {
  name: string;
  category: string;
  dimensionsMm: {
    width: number;
    depth: number;
    height: number;
  };
  description: string;
  geometryType: 'volumetric_mesh' | 'revolved_lathe' | 'sculpted_relief';
  symmetry: string;
  depthExtrusionFactor: number;
  bevelRadiusMm: number;
  material: {
    roughness: number;
    metalness: number;
    baseColor: string;
    clearcoat: number;
    normalStrength: number;
    vertexColorsEnabled?: boolean;
    paintedAverageColor?: string;
  };
  printability: {
    isWatertight: boolean;
    recommendedOrientation: string;
    overhangRisk: 'none' | 'low' | 'medium' | 'high';
    minWallThicknessMm: number;
    estimatedPrintTimeHours: number;
    estimatedFilamentGrams: number;
    recommendedInfillPercent: number;
  };
  compositing: {
    keyLightRatio: number;
    rimLightIntensity: number;
    depthFogDensity: number;
    recommendedLut: string;
  };
  analysisNotes: string;
  sourceImage: string; // Base64 or Data URL
  depthMapUrl?: string;
  normalMapUrl?: string;
}

export type SymmetryAxis = 'none' | 'x' | 'y' | 'z';

export type BooleanOperation = 'union' | 'difference' | 'intersect';

export type BooleanPrimitiveShape = 'cube' | 'sphere' | 'cylinder';

export interface BooleanPrimitive {
  id: string;
  name: string;
  shape: BooleanPrimitiveShape;
  operation: BooleanOperation;
  enabled: boolean;
  visibleInViewport: boolean;
  uniformScale?: boolean;
  positionMm: {
    x: number;
    y: number;
    z: number;
  };
  dimensionsMm: {
    sizeX: number;
    sizeY: number;
    sizeZ: number;
  };
  rotationDeg: {
    x: number;
    y: number;
    z: number;
  };
}

export interface ModifierStackState {
  subdivisionLevel: number; // 0, 1, 2
  decimateRatio: number; // 0.2 to 1.0 (1.0 = 100% full detail)
  depthScale: number; // 0.2 to 2.5
  smoothNormals: boolean;
  solidifyBaseHeightMm: number; // 1 to 20 mm
  makeWatertight: boolean;
  chamferRadiusMm: number;
  symmetryAxis: SymmetryAxis;
  booleanModifiers: BooleanPrimitive[];
}

export interface PrintAuditResult {
  isManifold: boolean;
  nonManifoldEdges: number;
  volumeMm3: number;
  surfaceAreaMm2: number;
  overhangTrianglesCount: number;
  overhangPercentage: number;
  maxOverhangAngleDeg: number;
  flatBaseAreaMm2: number;
  estimatedWeightGrams: number;
  estimatedPrintTimeHours: number;
  costEstimateUsd: number;
  dimensionsMm: {
    x: number;
    y: number;
    z: number;
  };
  fitsOnBed: boolean;
}

export interface SlicerState {
  activeLayer: number;
  totalLayers: number;
  layerHeightMm: number;
  infillDensity: number; // 10 to 100%
  infillPattern: 'grid' | 'gyroid' | 'lines' | 'honeycomb';
  wallCount: number;
  showToolpaths: boolean;
  animateNozzle: boolean;
}

export type LightingPreset =
  | 'studio_softbox'
  | 'dramatic_rim'
  | 'natural_daylight'
  | 'custom';

export type EnvironmentHdriPreset =
  | 'none'
  | 'studio'
  | 'city'
  | 'forest'
  | 'sunset';

export interface CompositingSettings {
  lightingPreset: LightingPreset;
  environmentHdri: EnvironmentHdriPreset;
  exposure: number; // -2 to +2
  contrast: number; // 0.5 to 1.8
  bloomStrength: number; // 0 to 1.5
  depthFogDensity: number; // 0 to 0.05
  vignette: number; // 0 to 1
  rimLightMultiplier: number; // 0.2 to 3.0
  keyLightMultiplier: number; // 0.2 to 3.0
  ambientFillMultiplier: number; // 0.1 to 2.0
  colorGrade: 'neutral' | 'warm_filmic' | 'cool_tech' | 'cyberpunk' | 'monochrome';
}

export interface ReconstructionSettings {
  selectedPresetId: string;
  activeImageSrc: string;
  geometryType: 'volumetric_mesh' | 'revolved_lathe' | 'sculpted_relief';
  dimensionsMm: {
    width: number;
    depth: number;
    height: number;
  };
  userPrompt: string;
}

export interface HistorySnapshot {
  label: string;
  modifiers: ModifierStackState;
  compositing: CompositingSettings;
  reconstruction: ReconstructionSettings;
}

export interface PresetPhoto {
  id: string;
  title: string;
  category: string;
  description: string;
  recommendedType: 'volumetric_mesh' | 'revolved_lathe' | 'sculpted_relief';
  dataUrl: string;
  defaultMaterial: {
    roughness: number;
    metalness: number;
    baseColor: string;
  };
  defaultDimensionsMm: {
    width: number;
    depth: number;
    height: number;
  };
}

export interface MaterialPreset {
  id: string;
  name: string;
  category: string;
  description: string;
  baseColor: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  normalStrength: number;
}

export interface VertexPaintState {
  enabled: boolean;
  brushColor: string;
  brushRadiusMm: number;
  brushStrength: number;
  falloff: 'smooth' | 'sharp';
  toolMode: 'brush' | 'eyedropper';
}

export interface RulerPoint {
  x: number;
  y: number;
  z: number;
}

export interface RulerMeasurement {
  pointA: RulerPoint | null;
  pointB: RulerPoint | null;
  distanceMm: number | null;
  deltaMm: {
    x: number;
    y: number;
    z: number;
  } | null;
}
