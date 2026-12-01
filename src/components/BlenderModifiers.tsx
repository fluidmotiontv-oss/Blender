import React, { useState } from 'react';
import {
  BooleanOperation,
  BooleanPrimitive,
  BooleanPrimitiveShape,
  ModifierStackState,
  PrintAuditResult,
  ReconstructedModelData,
  SymmetryAxis,
  VertexPaintState,
} from '../types';
import {
  Sliders,
  Layers,
  Sparkles,
  Scissors,
  Maximize,
  CheckCircle2,
  RotateCcw,
  Zap,
  Paintbrush,
  Pipette,
  PaintBucket,
  Eraser,
  FlipHorizontal2,
  Combine,
  Box,
  Circle,
  Cylinder,
  Eye,
  EyeOff,
  Trash2,
  Power,
  Lock,
  AlertTriangle,
} from 'lucide-react';

interface BlenderModifiersProps {
  modifiers: ModifierStackState;
  setModifiers: (
    next: ModifierStackState | ((prev: ModifierStackState) => ModifierStackState),
    label?: string,
    commitImmediate?: boolean
  ) => void;
  audit: PrintAuditResult | null;
  onApplyModifiers: () => void;
  onResetModifiers: () => void;
  vertexPaint: VertexPaintState;
  setVertexPaint: React.Dispatch<React.SetStateAction<VertexPaintState>>;
  modelMaterial?: ReconstructedModelData['material'];
  onFillVertexColor: (colorHex: string) => void;
  onResetVertexPaint: () => void;
  modelDimensionsMm?: { width: number; depth: number; height: number };
  booleanError?: string | null;
}

const BRUSH_SWATCHES = [
  '#e87d0d',
  '#e11d48',
  '#2563eb',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#f8fafc',
  '#1e293b',
];

export const BlenderModifiers: React.FC<BlenderModifiersProps> = ({
  modifiers,
  setModifiers,
  audit,
  onApplyModifiers,
  onResetModifiers,
  vertexPaint,
  setVertexPaint,
  modelMaterial,
  onFillVertexColor,
  onResetVertexPaint,
  modelDimensionsMm,
  booleanError,
}) => {
  const [expandedRotationId, setExpandedRotationId] = useState<string | null>(null);
  const booleanList = modifiers.booleanModifiers || [];

  const handleAddPrimitive = (shape: BooleanPrimitiveShape) => {
    const count = booleanList.filter((b) => b.shape === shape).length + 1;
    const shapeLabel = shape.charAt(0).toUpperCase() + shape.slice(1);
    const defaultZ = Math.round((modelDimensionsMm?.depth ?? 60) * 0.45);
    const baseSize = Math.max(
      20,
      Math.min(50, Math.round((modelDimensionsMm?.width ?? 80) * 0.45))
    );

    const newPrim: BooleanPrimitive = {
      id: `bool_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `${shapeLabel} ${count}`,
      shape,
      operation: 'union',
      enabled: true,
      visibleInViewport: true,
      uniformScale: shape === 'sphere',
      positionMm: {
        x: 0,
        y: 0,
        z: defaultZ,
      },
      dimensionsMm: {
        sizeX: baseSize,
        sizeY: baseSize,
        sizeZ: shape === 'cylinder' ? Math.round(baseSize * 1.35) : baseSize,
      },
      rotationDeg: {
        x: 0,
        y: 0,
        z: 0,
      },
    };

    setModifiers(
      (prev) => ({
        ...prev,
        booleanModifiers: [...(prev.booleanModifiers || []), newPrim],
      }),
      `Modifiers: Add Boolean ${shapeLabel}`,
      true
    );
  };

  const updatePrimitive = (
    id: string,
    updater: (prim: BooleanPrimitive) => BooleanPrimitive,
    label: string,
    commitImmediate: boolean
  ) => {
    setModifiers(
      (prev) => ({
        ...prev,
        booleanModifiers: (prev.booleanModifiers || []).map((p) =>
          p.id === id ? updater(p) : p
        ),
      }),
      label,
      commitImmediate
    );
  };

  const handleRemovePrimitive = (id: string, name: string) => {
    setModifiers(
      (prev) => ({
        ...prev,
        booleanModifiers: (prev.booleanModifiers || []).filter((p) => p.id !== id),
      }),
      `Modifiers: Remove ${name}`,
      true
    );
  };

  const handleClearBooleans = () => {
    setModifiers(
      (prev) => ({
        ...prev,
        booleanModifiers: [],
      }),
      'Modifiers: Clear All Booleans',
      true
    );
  };

  return (
    <div className="w-full h-full bg-[#1e1e1e] text-neutral-200 overflow-y-auto p-4 select-none">
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#282828] border border-[#3e3e3e] p-4 rounded-xl">
          <div>
            <div className="flex items-center space-x-2 text-[#e87d0d] font-semibold text-xs mb-1">
              <Sliders className="w-3.5 h-3.5" />
              <span>Blender Modifier Stack &amp; Vertex Paint</span>
            </div>
            <h2 className="text-base font-bold text-white">Modifiers &amp; Surface Paint</h2>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              Paint mesh vertices directly in the 3D viewport or tune parametric modifiers.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onResetModifiers}
              className="px-2.5 py-1.5 bg-[#333] hover:bg-[#444] text-neutral-300 rounded text-xs flex items-center space-x-1 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              onClick={onApplyModifiers}
              className="px-3 py-1.5 bg-[#e87d0d] hover:bg-[#d06e08] text-white rounded text-xs font-semibold shadow flex items-center space-x-1 transition"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Rebuild</span>
            </button>
          </div>
        </div>

        {/* Vertex Painting Tool */}
        <div className="bg-[#282828] border border-[#3e3e3e] rounded-xl p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#383838] pb-2.5">
            <div className="flex items-center space-x-2">
              <Paintbrush className="w-4 h-4 text-[#e87d0d]" />
              <span className="font-semibold text-sm text-white">Vertex Painting Tool</span>
            </div>

            <button
              onClick={() =>
                setVertexPaint((prev) => ({
                  ...prev,
                  enabled: !prev.enabled,
                }))
              }
              className={`min-h-[36px] px-3 py-1 rounded text-xs font-semibold transition flex items-center space-x-1.5 ${
                vertexPaint.enabled
                  ? 'bg-[#e87d0d] text-white shadow'
                  : 'bg-[#333] hover:bg-[#444] text-neutral-300'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              <span>{vertexPaint.enabled ? 'Brush Active' : 'Enable Brush'}</span>
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {/* Tool Mode: Brush vs Eyedropper */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() =>
                  setVertexPaint((prev) => ({
                    ...prev,
                    enabled: true,
                    toolMode: 'brush',
                  }))
                }
                className={`px-2.5 py-1.5 rounded flex items-center justify-center space-x-1.5 border transition ${
                  vertexPaint.enabled && vertexPaint.toolMode === 'brush'
                    ? 'bg-[#3b4554] border-amber-500/70 text-white font-medium'
                    : 'bg-[#222] border-[#383838] text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Paintbrush className="w-3.5 h-3.5" />
                <span>Paint Brush</span>
              </button>

              <button
                onClick={() =>
                  setVertexPaint((prev) => ({
                    ...prev,
                    enabled: true,
                    toolMode: 'eyedropper',
                  }))
                }
                className={`px-2.5 py-1.5 rounded flex items-center justify-center space-x-1.5 border transition ${
                  vertexPaint.enabled && vertexPaint.toolMode === 'eyedropper'
                    ? 'bg-[#243b4a] border-sky-400/70 text-sky-200 font-medium'
                    : 'bg-[#222] border-[#383838] text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Pipette className="w-3.5 h-3.5" />
                <span>Eyedropper</span>
              </button>
            </div>

            {/* Brush Color Picker & Swatches */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Brush Color</span>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    value={vertexPaint.brushColor}
                    onChange={(e) =>
                      setVertexPaint((prev) => ({
                        ...prev,
                        brushColor: e.target.value,
                      }))
                    }
                    className="w-7 h-6 rounded bg-transparent border border-[#444] cursor-pointer"
                    title="Pick Vertex Brush Color"
                  />
                  <span className="font-mono text-white uppercase">{vertexPaint.brushColor}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                {BRUSH_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    onClick={() =>
                      setVertexPaint((prev) => ({
                        ...prev,
                        enabled: true,
                        toolMode: 'brush',
                        brushColor: swatch,
                      }))
                    }
                    className={`w-8 h-8 sm:w-6 sm:h-6 rounded border transition ${
                      vertexPaint.brushColor.toLowerCase() === swatch.toLowerCase()
                        ? 'border-white scale-110 ring-1 ring-[#e87d0d]'
                        : 'border-[#444] hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch }}
                    title={`Select ${swatch}`}
                  />
                ))}
              </div>
            </div>

            {/* Brush Radius (mm) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Brush Radius</span>
                <span className="font-mono text-white">{vertexPaint.brushRadiusMm} mm</span>
              </div>
              <input
                type="range"
                min="3"
                max="45"
                step="1"
                value={vertexPaint.brushRadiusMm}
                onChange={(e) =>
                  setVertexPaint((prev) => ({
                    ...prev,
                    brushRadiusMm: parseInt(e.target.value, 10),
                  }))
                }
                className="w-full accent-[#e87d0d] cursor-pointer"
              />
            </div>

            {/* Brush Strength */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Brush Strength (Opacity)</span>
                <span className="font-mono text-white">
                  {Math.round(vertexPaint.brushStrength * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.05"
                max="1.0"
                step="0.05"
                value={vertexPaint.brushStrength}
                onChange={(e) =>
                  setVertexPaint((prev) => ({
                    ...prev,
                    brushStrength: parseFloat(e.target.value),
                  }))
                }
                className="w-full accent-[#e87d0d] cursor-pointer"
              />
            </div>

            {/* Falloff + Flood Fill / Reset */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-neutral-400">Brush Falloff</span>
              <div className="flex space-x-1">
                {(['smooth', 'sharp'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() =>
                      setVertexPaint((prev) => ({
                        ...prev,
                        falloff: mode,
                      }))
                    }
                    className={`px-2.5 py-1 rounded capitalize text-[11px] transition ${
                      vertexPaint.falloff === mode
                        ? 'bg-[#e87d0d] text-white font-medium'
                        : 'bg-[#333] text-neutral-300 hover:bg-[#444]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => onFillVertexColor(vertexPaint.brushColor)}
                className="px-2.5 py-1.5 bg-[#333] hover:bg-[#444] text-neutral-200 rounded flex items-center justify-center space-x-1.5 transition"
              >
                <PaintBucket className="w-3.5 h-3.5 text-amber-400" />
                <span>Flood Fill Mesh</span>
              </button>
              <button
                onClick={onResetVertexPaint}
                className="px-2.5 py-1.5 bg-[#333] hover:bg-[#444] text-neutral-300 rounded flex items-center justify-center space-x-1.5 transition"
              >
                <Eraser className="w-3.5 h-3.5 text-rose-400" />
                <span>Reset Paint</span>
              </button>
            </div>

            {/* Model Material Color Sync Status */}
            {modelMaterial && (
              <div className="flex items-center justify-between bg-[#202020] border border-[#353535] px-2.5 py-2 rounded text-[11px]">
                <div className="flex items-center space-x-2">
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-white/30"
                    style={{ backgroundColor: modelMaterial.baseColor }}
                  />
                  <span className="text-neutral-400">Material Color:</span>
                  <span className="font-mono text-white uppercase">{modelMaterial.baseColor}</span>
                </div>
                <span
                  className={`font-medium ${
                    modelMaterial.vertexColorsEnabled ? 'text-emerald-400' : 'text-neutral-500'
                  }`}
                >
                  {modelMaterial.vertexColorsEnabled ? 'Vertex RGB On' : 'Base Color'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Live Topology Stat Cards */}
        {audit && (
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-[#242424] border border-[#383838] p-3 rounded-lg">
              <span className="text-[10px] text-neutral-400 block uppercase tracking-wider">
                Total Volume
              </span>
              <span className="text-lg font-bold text-white font-mono">
                {(audit.volumeMm3 / 1000).toFixed(1)} cm³
              </span>
              <span className="text-[10px] text-neutral-400 block mt-0.5">
                {audit.volumeMm3.toLocaleString()} mm³
              </span>
            </div>

            <div className="bg-[#242424] border border-[#383838] p-3 rounded-lg">
              <span className="text-[10px] text-neutral-400 block uppercase tracking-wider">
                Surface Area
              </span>
              <span className="text-lg font-bold text-white font-mono">
                {(audit.surfaceAreaMm2 / 100).toFixed(1)} cm²
              </span>
              <span className="text-[10px] text-neutral-400 block mt-0.5">
                {audit.surfaceAreaMm2.toLocaleString()} mm²
              </span>
            </div>

            <div className="bg-[#242424] border border-[#383838] p-3 rounded-lg">
              <span className="text-[10px] text-neutral-400 block uppercase tracking-wider">
                Manifold State
              </span>
              <div className="flex items-center space-x-1.5 mt-1">
                {audit.isManifold ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span className="font-bold text-emerald-400 text-sm">Watertight</span>
                  </>
                ) : (
                  <span className="font-bold text-red-400 text-sm">
                    {audit.nonManifoldEdges} non-manifold edges
                  </span>
                )}
              </div>
              <span className="text-[10px] text-neutral-400 block mt-0.5">
                0 holes, printable solid
              </span>
            </div>

            <div className="bg-[#242424] border border-[#383838] p-3 rounded-lg">
              <span className="text-[10px] text-neutral-400 block uppercase tracking-wider">
                Filament &amp; Time
              </span>
              <span className="text-lg font-bold text-[#e87d0d] font-mono">
                {audit.estimatedWeightGrams}g PLA
              </span>
              <span className="text-[10px] text-neutral-400 block mt-0.5">
                ~{audit.estimatedPrintTimeHours}h print time
              </span>
            </div>
          </div>
        )}

        {/* Stack of Modifiers */}
        <div className="space-y-4">
          {/* Boolean Modifier (CSG Operations with Scene Primitives) */}
          <div className="bg-[#282828] border border-[#3e3e3e] rounded-xl p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#383838] pb-2.5">
              <div className="flex items-center space-x-2">
                <Combine className="w-4 h-4 text-[#e87d0d]" />
                <span className="font-semibold text-sm text-white">Boolean Modifier (CSG)</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-[11px] font-mono text-neutral-400">
                  {booleanList.filter((b) => b.enabled).length}/{booleanList.length} Active
                </span>
                {booleanList.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearBooleans}
                    className="px-2 py-1 bg-[#333] hover:bg-rose-950/70 hover:text-rose-300 text-neutral-400 rounded text-[11px] transition"
                  >
                    Clear All
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-neutral-400">
                Add primitive shapes to the 3D scene and combine, carve, or intersect them with the generated mesh.
              </p>

              {/* Add Primitive to Scene Buttons */}
              <div className="space-y-1.5">
                <span className="text-[11px] text-neutral-400 font-medium block">
                  Add Primitive to Scene
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddPrimitive('cube')}
                    className="min-h-[40px] px-2 py-2 bg-[#222] hover:bg-[#323232] border border-[#3c3c3c] hover:border-[#e87d0d]/70 rounded-lg flex items-center justify-center space-x-1 text-neutral-200 font-medium transition text-[11px] sm:text-xs"
                  >
                    <Box className="w-3.5 h-3.5 text-[#e87d0d] shrink-0" />
                    <span>+ Cube</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddPrimitive('sphere')}
                    className="min-h-[40px] px-2 py-2 bg-[#222] hover:bg-[#323232] border border-[#3c3c3c] hover:border-[#e87d0d]/70 rounded-lg flex items-center justify-center space-x-1 text-neutral-200 font-medium transition text-[11px] sm:text-xs"
                  >
                    <Circle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>+ Sphere</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddPrimitive('cylinder')}
                    className="min-h-[40px] px-2 py-2 bg-[#222] hover:bg-[#323232] border border-[#3c3c3c] hover:border-[#e87d0d]/70 rounded-lg flex items-center justify-center space-x-1 text-neutral-200 font-medium transition text-[11px] sm:text-xs"
                  >
                    <Cylinder className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>+ Cyl</span>
                  </button>
                </div>
              </div>

              {booleanError && (
                <div className="flex items-start space-x-2 bg-rose-950/50 border border-rose-500/40 text-rose-200 px-3 py-2 rounded-lg text-[11px]">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{booleanError}</span>
                </div>
              )}

              {booleanList.length === 0 ? (
                <div className="bg-[#202020] border border-dashed border-[#3a3a3a] rounded-lg px-3 py-3 text-[11px] text-neutral-400 text-center">
                  No boolean primitives in scene. Add a Cube, Sphere, or Cylinder above to perform Union, Difference, or Intersect operations.
                </div>
              ) : (
                <div className="space-y-3">
                  {booleanList.map((prim) => {
                    const isRotationOpen = expandedRotationId === prim.id;
                    const opBadgeClass =
                      prim.operation === 'union'
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                        : prim.operation === 'difference'
                        ? 'bg-rose-950/60 text-rose-300 border-rose-500/40'
                        : 'bg-sky-950/60 text-sky-300 border-sky-500/40';

                    return (
                      <div
                        key={prim.id}
                        className={`rounded-lg border p-3 space-y-3 transition ${
                          prim.enabled
                            ? 'bg-[#212121] border-[#3d3d3d]'
                            : 'bg-[#1c1c1c] border-[#2e2e2e] opacity-75'
                        }`}
                      >
                        {/* Primitive Header */}
                        <div className="flex items-center justify-between gap-2 border-b border-[#323232] pb-2">
                          <div className="flex items-center space-x-2 min-w-0">
                            {prim.shape === 'cube' && (
                              <Box className="w-3.5 h-3.5 text-[#e87d0d] shrink-0" />
                            )}
                            {prim.shape === 'sphere' && (
                              <Circle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            )}
                            {prim.shape === 'cylinder' && (
                              <Cylinder className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            )}
                            <span className="font-semibold text-white truncate">{prim.name}</span>
                            <span
                              className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border ${opBadgeClass}`}
                            >
                              {prim.operation}
                            </span>
                          </div>

                          <div className="flex items-center space-x-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                updatePrimitive(
                                  prim.id,
                                  (p) => ({ ...p, enabled: !p.enabled }),
                                  `Modifiers: ${prim.enabled ? 'Disable' : 'Enable'} ${prim.name}`,
                                  true
                                )
                              }
                              title={prim.enabled ? 'Disable Boolean Operation' : 'Enable Boolean Operation'}
                              aria-pressed={prim.enabled}
                              className={`p-1.5 rounded transition ${
                                prim.enabled
                                  ? 'bg-[#e87d0d] text-white'
                                  : 'bg-[#2f2f2f] text-neutral-400 hover:text-white'
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                updatePrimitive(
                                  prim.id,
                                  (p) => ({ ...p, visibleInViewport: !p.visibleInViewport }),
                                  `Modifiers: ${prim.visibleInViewport ? 'Hide' : 'Show'} ${prim.name} Overlay`,
                                  true
                                )
                              }
                              title={
                                prim.visibleInViewport
                                  ? 'Hide Primitive Helper in Viewport'
                                  : 'Show Primitive Helper in Viewport'
                              }
                              aria-pressed={prim.visibleInViewport}
                              className={`p-1.5 rounded transition ${
                                prim.visibleInViewport
                                  ? 'bg-[#323b46] text-cyan-300'
                                  : 'bg-[#2f2f2f] text-neutral-500 hover:text-neutral-200'
                              }`}
                            >
                              {prim.visibleInViewport ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemovePrimitive(prim.id, prim.name)}
                              title={`Remove ${prim.name}`}
                              className="p-1.5 rounded bg-[#2f2f2f] hover:bg-rose-950/70 text-neutral-400 hover:text-rose-300 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Operation Mode: Union, Difference, Intersect */}
                        <div className="space-y-1">
                          <span className="text-[11px] text-neutral-400 block">Boolean Operation</span>
                          <div
                            className="grid grid-cols-3 gap-1.5"
                            role="group"
                            aria-label={`${prim.name} Boolean Operation`}
                          >
                            {(
                              [
                                {
                                  id: 'union',
                                  label: 'Union',
                                  activeClass:
                                    'border-emerald-500/80 bg-emerald-950/60 text-emerald-200 font-semibold',
                                },
                                {
                                  id: 'difference',
                                  label: 'Difference',
                                  activeClass:
                                    'border-rose-500/80 bg-rose-950/60 text-rose-200 font-semibold',
                                },
                                {
                                  id: 'intersect',
                                  label: 'Intersect',
                                  activeClass:
                                    'border-sky-500/80 bg-sky-950/60 text-sky-200 font-semibold',
                                },
                              ] as { id: BooleanOperation; label: string; activeClass: string }[]
                            ).map((op) => {
                              const isOpActive = prim.operation === op.id;
                              return (
                                <button
                                  key={op.id}
                                  type="button"
                                  aria-pressed={isOpActive}
                                  onClick={() =>
                                    updatePrimitive(
                                      prim.id,
                                      (p) => ({ ...p, operation: op.id, enabled: true }),
                                      `Modifiers: ${prim.name} ${op.label}`,
                                      true
                                    )
                                  }
                                  className={`py-1.5 px-2 rounded border text-[11px] transition ${
                                    isOpActive
                                      ? op.activeClass
                                      : 'border-[#353535] bg-[#282828] text-neutral-400 hover:text-neutral-200 hover:bg-[#313131]'
                                  }`}
                                >
                                  {op.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Shape Switcher */}
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-neutral-400">Primitive Shape</span>
                          <div className="flex space-x-1">
                            {(['cube', 'sphere', 'cylinder'] as BooleanPrimitiveShape[]).map((sh) => (
                              <button
                                key={sh}
                                type="button"
                                onClick={() =>
                                  updatePrimitive(
                                    prim.id,
                                    (p) => ({ ...p, shape: sh }),
                                    `Modifiers: Change ${prim.name} to ${sh}`,
                                    true
                                  )
                                }
                                className={`px-2 py-0.5 rounded capitalize text-[11px] transition ${
                                  prim.shape === sh
                                    ? 'bg-[#e87d0d] text-white font-medium'
                                    : 'bg-[#2d2d2d] text-neutral-400 hover:text-neutral-200'
                                }`}
                              >
                                {sh}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Position (X, Y, Z mm) */}
                        <div className="space-y-1.5 pt-1 border-t border-[#2e2e2e]">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-neutral-400">Position (mm)</span>
                            <button
                              type="button"
                              onClick={() =>
                                updatePrimitive(
                                  prim.id,
                                  (p) => ({
                                    ...p,
                                    positionMm: {
                                      x: 0,
                                      y: 0,
                                      z: Math.round((modelDimensionsMm?.depth ?? 60) * 0.45),
                                    },
                                    rotationDeg: { x: 0, y: 0, z: 0 },
                                  }),
                                  `Modifiers: Center ${prim.name}`,
                                  true
                                )
                              }
                              className="text-[10px] text-[#e87d0d] hover:underline"
                            >
                              Center on Model
                            </button>
                          </div>

                          {(
                            [
                              { key: 'x', label: 'X', color: 'text-red-400', min: -100, max: 100 },
                              { key: 'y', label: 'Y', color: 'text-green-400', min: -100, max: 100 },
                              { key: 'z', label: 'Z', color: 'text-blue-400', min: -30, max: 140 },
                            ] as const
                          ).map((axis) => (
                            <div key={axis.key} className="flex items-center space-x-2">
                              <span className={`font-mono font-bold w-4 ${axis.color}`}>
                                {axis.label}
                              </span>
                              <input
                                type="range"
                                min={axis.min}
                                max={axis.max}
                                step="1"
                                value={prim.positionMm[axis.key]}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  updatePrimitive(
                                    prim.id,
                                    (p) => ({
                                      ...p,
                                      positionMm: { ...p.positionMm, [axis.key]: val },
                                    }),
                                    `Modifiers: Move ${prim.name} ${axis.label}`,
                                    false
                                  );
                                }}
                                className="flex-1 accent-[#e87d0d] cursor-pointer"
                              />
                              <span className="font-mono text-[11px] text-white w-12 text-right">
                                {prim.positionMm[axis.key]} mm
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Dimensions (Size X, Y, Z mm) */}
                        <div className="space-y-1.5 pt-1 border-t border-[#2e2e2e]">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-neutral-400">Size (mm)</span>
                            <button
                              type="button"
                              onClick={() =>
                                updatePrimitive(
                                  prim.id,
                                  (p) => ({ ...p, uniformScale: !p.uniformScale }),
                                  `Modifiers: Toggle Uniform Size (${prim.name})`,
                                  true
                                )
                              }
                              className={`flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] transition ${
                                prim.uniformScale
                                  ? 'bg-[#e87d0d]/20 text-[#e87d0d] border border-[#e87d0d]/50'
                                  : 'bg-[#2d2d2d] text-neutral-400 hover:text-neutral-200'
                              }`}
                            >
                              <Lock className="w-2.5 h-2.5" />
                              <span>{prim.uniformScale ? 'Uniform' : 'Free XYZ'}</span>
                            </button>
                          </div>

                          {prim.uniformScale ? (
                            <div className="flex items-center space-x-2">
                              <span className="font-mono font-bold w-4 text-amber-400">S</span>
                              <input
                                type="range"
                                min="6"
                                max="150"
                                step="1"
                                value={prim.dimensionsMm.sizeX}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  updatePrimitive(
                                    prim.id,
                                    (p) => ({
                                      ...p,
                                      dimensionsMm: { sizeX: val, sizeY: val, sizeZ: val },
                                    }),
                                    `Modifiers: Resize ${prim.name}`,
                                    false
                                  );
                                }}
                                className="flex-1 accent-[#e87d0d] cursor-pointer"
                              />
                              <span className="font-mono text-[11px] text-white w-12 text-right">
                                {prim.dimensionsMm.sizeX} mm
                              </span>
                            </div>
                          ) : (
                            (
                              [
                                { key: 'sizeX', label: 'W', color: 'text-red-400' },
                                { key: 'sizeY', label: 'D', color: 'text-green-400' },
                                { key: 'sizeZ', label: 'H', color: 'text-blue-400' },
                              ] as const
                            ).map((dim) => (
                              <div key={dim.key} className="flex items-center space-x-2">
                                <span className={`font-mono font-bold w-4 ${dim.color}`}>
                                  {dim.label}
                                </span>
                                <input
                                  type="range"
                                  min="6"
                                  max="150"
                                  step="1"
                                  value={prim.dimensionsMm[dim.key]}
                                  onChange={(e) => {
                                    const val = parseFloat(e.target.value);
                                    updatePrimitive(
                                      prim.id,
                                      (p) => ({
                                        ...p,
                                        dimensionsMm: { ...p.dimensionsMm, [dim.key]: val },
                                      }),
                                      `Modifiers: Resize ${prim.name} ${dim.label}`,
                                      false
                                    );
                                  }}
                                  className="flex-1 accent-[#e87d0d] cursor-pointer"
                                />
                                <span className="font-mono text-[11px] text-white w-12 text-right">
                                  {prim.dimensionsMm[dim.key]} mm
                                </span>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Optional Rotation Foldout */}
                        <div className="pt-1 border-t border-[#2e2e2e]">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedRotationId(isRotationOpen ? null : prim.id)
                            }
                            className="w-full flex items-center justify-between text-[11px] text-neutral-400 hover:text-neutral-200"
                          >
                            <span>Rotation (Degrees)</span>
                            <span className="font-mono text-[10px]">
                              {prim.rotationDeg.x}° / {prim.rotationDeg.y}° / {prim.rotationDeg.z}°
                            </span>
                          </button>

                          {isRotationOpen && (
                            <div className="space-y-1.5 pt-2">
                              {(['x', 'y', 'z'] as const).map((axis) => (
                                <div key={axis} className="flex items-center space-x-2">
                                  <span className="font-mono uppercase text-neutral-400 w-4">
                                    {axis}
                                  </span>
                                  <input
                                    type="range"
                                    min="-180"
                                    max="180"
                                    step="5"
                                    value={prim.rotationDeg[axis]}
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value);
                                      updatePrimitive(
                                        prim.id,
                                        (p) => ({
                                          ...p,
                                          rotationDeg: { ...p.rotationDeg, [axis]: val },
                                        }),
                                        `Modifiers: Rotate ${prim.name} ${axis.toUpperCase()}`,
                                        false
                                      );
                                    }}
                                    className="flex-1 accent-[#e87d0d] cursor-pointer"
                                  />
                                  <span className="font-mono text-[11px] text-white w-12 text-right">
                                    {prim.rotationDeg[axis]}°
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 0. Symmetry Axis (Mirror Reflection) */}
          <div className="bg-[#282828] border border-[#3e3e3e] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#383838] pb-2">
              <div className="flex items-center space-x-2">
                <FlipHorizontal2 className="w-4 h-4 text-cyan-400" />
                <span className="font-semibold text-sm text-white">Symmetry Axis (Mirror Reflect)</span>
              </div>
              <span className="text-xs font-mono text-neutral-400 uppercase">
                {modifiers.symmetryAxis === 'none' ? 'Off' : `${modifiers.symmetryAxis}-Plane`}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <p className="text-neutral-400">
                Reflects the generated mesh across the selected origin plane to repair irregular or asymmetric 2D-to-3D reconstructions.
              </p>

              <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Symmetry Axis">
                {(
                  [
                    { id: 'none', label: 'None', accent: 'border-[#e87d0d] bg-[#332b24] text-white' },
                    { id: 'x', label: 'X', accent: 'border-red-500/80 bg-red-950/50 text-red-300' },
                    { id: 'y', label: 'Y', accent: 'border-emerald-500/80 bg-emerald-950/50 text-emerald-300' },
                    { id: 'z', label: 'Z', accent: 'border-sky-500/80 bg-sky-950/50 text-sky-300' },
                  ] as { id: SymmetryAxis; label: string; accent: string }[]
                ).map((axis) => {
                  const isSelected = modifiers.symmetryAxis === axis.id;
                  return (
                    <button
                      key={axis.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        setModifiers(
                          { ...modifiers, symmetryAxis: axis.id },
                          `Modifiers: Symmetry Axis (${axis.label})`,
                          true
                        )
                      }
                      className={`min-h-[38px] py-2 px-2 rounded border font-mono font-semibold transition ${
                        isSelected
                          ? axis.accent
                          : 'border-[#383838] bg-[#202020] text-neutral-400 hover:bg-[#323232] hover:text-neutral-200'
                      }`}
                    >
                      {axis.label}
                    </button>
                  );
                })}
              </div>

              <div className="text-[11px] font-mono text-neutral-400 bg-[#202020] border border-[#343434] px-2.5 py-1.5 rounded">
                {modifiers.symmetryAxis === 'x' && 'Active Plane: YZ (X = 0) · Mirrors Left ↔ Right'}
                {modifiers.symmetryAxis === 'y' && 'Active Plane: XZ (Y = 0) · Mirrors Front ↔ Back'}
                {modifiers.symmetryAxis === 'z' && 'Active Plane: XY (Z Mid) · Mirrors Relief Top ↔ Bottom'}
                {modifiers.symmetryAxis === 'none' && 'Symmetry Off · Preserves original asymmetric depth'}
              </div>
            </div>
          </div>

          {/* 1. Decimate Modifier (LOD control) */}
          <div className="bg-[#282828] border border-[#383838] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#383838] pb-2">
              <div className="flex items-center space-x-2">
                <Scissors className="w-4 h-4 text-amber-400" />
                <span className="font-semibold text-sm text-white">Decimate Modifier (LOD / Poly Count)</span>
              </div>
              <span className="text-xs font-mono text-neutral-400">
                Resolution: {Math.round(modifiers.decimateRatio * 100)}%
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-neutral-400">
                Reduces triangle count for real-time game engines (Unreal, Unity) or maximizes density for ultra-high-detail 3D printing.
              </p>
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  min="0.2"
                  max="1.0"
                  step="0.05"
                  value={modifiers.decimateRatio}
                  onChange={(e) =>
                    setModifiers(
                      { ...modifiers, decimateRatio: parseFloat(e.target.value) },
                      'Modifiers: Decimate LOD',
                      false
                    )
                  }
                  className="flex-1 accent-[#e87d0d] cursor-pointer"
                />
                <span className="font-mono text-white text-xs w-12 text-right">
                  {(modifiers.decimateRatio * 100).toFixed(0)}%
                </span>
              </div>
              <div className="flex space-x-2 pt-1">
                <button
                  onClick={() =>
                    setModifiers(
                      { ...modifiers, decimateRatio: 0.25 },
                      'Modifiers: Decimate Game LOD (25%)',
                      true
                    )
                  }
                  className="px-2 py-1 bg-[#333] hover:bg-[#444] rounded text-[11px]"
                >
                  Game LOD (25%)
                </button>
                <button
                  onClick={() =>
                    setModifiers(
                      { ...modifiers, decimateRatio: 0.5 },
                      'Modifiers: Decimate Balanced (50%)',
                      true
                    )
                  }
                  className="px-2 py-1 bg-[#333] hover:bg-[#444] rounded text-[11px]"
                >
                  Balanced (50%)
                </button>
                <button
                  onClick={() =>
                    setModifiers(
                      { ...modifiers, decimateRatio: 1.0 },
                      'Modifiers: Decimate Full Detail (100%)',
                      true
                    )
                  }
                  className="px-2 py-1 bg-[#333] hover:bg-[#444] rounded text-[11px]"
                >
                  Full Detail (100%)
                </button>
              </div>
            </div>
          </div>

          {/* 2. Displace / Depth Scale Modifier */}
          <div className="bg-[#282828] border border-[#383838] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#383838] pb-2">
              <div className="flex items-center space-x-2">
                <Maximize className="w-4 h-4 text-blue-400" />
                <span className="font-semibold text-sm text-white">Displacement / Depth Extrusion Scale</span>
              </div>
              <span className="text-xs font-mono text-neutral-400">
                Scale: {modifiers.depthScale.toFixed(2)}x
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-neutral-400">
                Controls the physical relief depth and Z-axis volumetric extrusion from the 2D photo.
              </p>
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  min="0.2"
                  max="2.5"
                  step="0.05"
                  value={modifiers.depthScale}
                  onChange={(e) =>
                    setModifiers(
                      { ...modifiers, depthScale: parseFloat(e.target.value) },
                      'Modifiers: Depth Extrusion Scale',
                      false
                    )
                  }
                  className="flex-1 accent-[#e87d0d] cursor-pointer"
                />
                <span className="font-mono text-white text-xs w-12 text-right">
                  {modifiers.depthScale.toFixed(2)}x
                </span>
              </div>
            </div>
          </div>

          {/* 3. Solidify Base / Watertight Bed Skirt */}
          <div className="bg-[#282828] border border-[#383838] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#383838] pb-2">
              <div className="flex items-center space-x-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold text-sm text-white">Solidify Base / Bed Plate Adhesion</span>
              </div>
              <span className="text-xs font-mono text-neutral-400">
                Height: {modifiers.solidifyBaseHeightMm.toFixed(1)} mm
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-neutral-400">
                Adds a solid, flat perimeter base skirt so the 3D print adheres securely to the build plate without warping or detachment.
              </p>
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  min="1.0"
                  max="15.0"
                  step="0.5"
                  value={modifiers.solidifyBaseHeightMm}
                  onChange={(e) =>
                    setModifiers(
                      { ...modifiers, solidifyBaseHeightMm: parseFloat(e.target.value) },
                      'Modifiers: Solidify Base Height',
                      false
                    )
                  }
                  className="flex-1 accent-[#e87d0d] cursor-pointer"
                />
                <span className="font-mono text-white text-xs w-12 text-right">
                  {modifiers.solidifyBaseHeightMm.toFixed(1)} mm
                </span>
              </div>
            </div>
          </div>

          {/* 4. Smooth Shading & Edge Chamfer */}
          <div className="bg-[#282828] border border-[#383838] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#383838] pb-2">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span className="font-semibold text-sm text-white">Shade Smooth &amp; Normal Calculation</span>
              </div>
              <span className="text-xs font-mono text-neutral-400">
                {modifiers.smoothNormals ? 'Auto-Smooth Active' : 'Flat Shading'}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-center space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={modifiers.smoothNormals}
                  onChange={(e) =>
                    setModifiers(
                      { ...modifiers, smoothNormals: e.target.checked },
                      `Modifiers: Shade ${e.target.checked ? 'Smooth' : 'Flat'}`,
                      true
                    )
                  }
                  className="rounded border-[#444] text-[#e87d0d] focus:ring-0"
                />
                <span className="text-neutral-200">
                  Enable Blender Shade Auto Smooth (Calculates vertex normal gradients across adjacent faces)
                </span>
              </label>

              <label className="flex items-center space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={modifiers.makeWatertight}
                  onChange={(e) =>
                    setModifiers(
                      { ...modifiers, makeWatertight: e.target.checked },
                      `Modifiers: Watertight ${e.target.checked ? 'Enabled' : 'Disabled'}`,
                      true
                    )
                  }
                  className="rounded border-[#444] text-[#e87d0d] focus:ring-0"
                />
                <span className="text-neutral-200">
                  Enforce Watertight Manifold Topology (Guarantees zero non-manifold edges for slicers)
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
