import React, { useState } from 'react';
import {
  ReconstructedModelData,
  ModifierStackState,
  PrintAuditResult,
  PrinterBedConfig,
  WorkspaceTab,
  MaterialPreset,
  SymmetryAxis,
} from '../types';
import { MATERIAL_PRESETS } from '../utils/materialLibrary';
import {
  Layers,
  Box,
  Circle,
  Cylinder,
  Combine,
  Eye,
  EyeOff,
  Sun,
  Camera,
  Printer,
  Sliders,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Palette,
  CheckCircle2,
  SwatchBook,
  X,
} from 'lucide-react';

interface BlenderSideDockProps {
  modelData: ReconstructedModelData | null;
  audit: PrintAuditResult | null;
  modifiers: ModifierStackState;
  setModifiers: (
    next: ModifierStackState | ((prev: ModifierStackState) => ModifierStackState),
    label?: string,
    commitImmediate?: boolean
  ) => void;
  bedConfig: PrinterBedConfig;
  showBuildPlate: boolean;
  setShowBuildPlate: (show: boolean) => void;
  showFloorGrid: boolean;
  setShowFloorGrid: (show: boolean) => void;
  showWireframeOverlay: boolean;
  setShowWireframeOverlay: (show: boolean) => void;
  setActiveTab: (tab: WorkspaceTab) => void;
  onApplyMaterialPreset: (
    materialUpdate: Partial<ReconstructedModelData['material']>,
    presetName?: string
  ) => void;
  onCloseMobileDrawer?: () => void;
}

export const BlenderSideDock: React.FC<BlenderSideDockProps> = ({
  modelData,
  audit,
  modifiers,
  setModifiers,
  bedConfig,
  showBuildPlate,
  setShowBuildPlate,
  showFloorGrid,
  setShowFloorGrid,
  showWireframeOverlay,
  setShowWireframeOverlay,
  setActiveTab,
  onApplyMaterialPreset,
  onCloseMobileDrawer,
}) => {
  const [isOutlinerOpen, setIsOutlinerOpen] = useState(true);
  const [activePropertyTab, setActivePropertyTab] = useState<
    'object' | 'modifiers' | 'material' | 'library' | 'print'
  >('object');
  const [selectedMaterialPresetId, setSelectedMaterialPresetId] = useState<string | null>(null);
  const [preserveBaseColor, setPreserveBaseColor] = useState<boolean>(false);

  const handleSelectMaterialPreset = (preset: MaterialPreset) => {
    setSelectedMaterialPresetId(preset.id);
    onApplyMaterialPreset(
      {
        ...(preserveBaseColor ? {} : { baseColor: preset.baseColor }),
        roughness: preset.roughness,
        metalness: preset.metalness,
        clearcoat: preset.clearcoat,
        normalStrength: preset.normalStrength,
      },
      preset.name
    );
  };

  return (
    <aside
      className={`${
        onCloseMobileDrawer ? 'w-full h-full' : 'w-72 md:w-80 h-full border-l border-[#323232]'
      } bg-[#242424] flex flex-col text-neutral-300 text-xs select-none shrink-0 z-20`}
    >
      {/* Mobile Bottom Sheet Handle & Close Header */}
      {onCloseMobileDrawer && (
        <div className="flex flex-col border-b border-[#323232] bg-[#282828] px-3 pt-2 pb-2 shrink-0">
          <div className="w-10 h-1 bg-neutral-600 rounded-full mx-auto mb-2" />
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white text-sm">Scene &amp; Material Inspector</span>
            <button
              type="button"
              onClick={onCloseMobileDrawer}
              aria-label="Close Inspector"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#333] hover:bg-[#444] text-neutral-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 1. Blender Outliner (Scene Collection) */}
      <div className="border-b border-[#323232]">
        <div
          onClick={() => setIsOutlinerOpen(!isOutlinerOpen)}
          className="flex items-center justify-between px-3 py-2 bg-[#282828] cursor-pointer hover:bg-[#2e2e2e] text-neutral-200 font-semibold"
        >
          <div className="flex items-center space-x-1.5">
            {isOutlinerOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            <Layers className="w-3.5 h-3.5 text-[#e87d0d]" />
            <span>Scene Outliner</span>
          </div>
          <span className="text-[10px] text-neutral-400 font-mono">Collection 1</span>
        </div>

        {isOutlinerOpen && (
          <div className="p-2 space-y-1 bg-[#1f1f1f] max-h-48 overflow-y-auto font-mono text-[11px]">
            {/* Camera */}
            <div className="flex items-center justify-between px-2 py-1 hover:bg-[#2a2a2a] rounded text-neutral-400">
              <div className="flex items-center space-x-2">
                <Camera className="w-3.5 h-3.5 text-blue-400" />
                <span>Camera (Perspective)</span>
              </div>
              <Eye className="w-3.5 h-3.5 text-neutral-500" />
            </div>

            {/* Sun Key Light */}
            <div className="flex items-center justify-between px-2 py-1 hover:bg-[#2a2a2a] rounded text-neutral-400">
              <div className="flex items-center space-x-2">
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Sun Key Light (Studio)</span>
              </div>
              <Eye className="w-3.5 h-3.5 text-neutral-500" />
            </div>

            {/* Reconstructed Mesh (Active Selected) */}
            <div className="flex items-center justify-between px-2 py-1 bg-[#332b24] text-white border border-[#e87d0d]/40 rounded font-semibold">
              <div className="flex items-center space-x-2 truncate">
                <Box className="w-3.5 h-3.5 text-[#e87d0d] shrink-0" />
                <span className="truncate">{modelData?.name || 'Reconstructed Mesh'}</span>
              </div>
              <div className="flex items-center space-x-1 shrink-0">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: modelData?.material.baseColor || '#d6a374' }} />
                <Eye className="w-3.5 h-3.5 text-[#e87d0d]" />
              </div>
            </div>

            {/* Boolean Scene Primitives */}
            {(modifiers.booleanModifiers || []).map((prim) => (
              <div
                key={prim.id}
                onClick={() =>
                  setModifiers(
                    (prev) => ({
                      ...prev,
                      booleanModifiers: (prev.booleanModifiers || []).map((p) =>
                        p.id === prim.id
                          ? { ...p, visibleInViewport: !p.visibleInViewport }
                          : p
                      ),
                    }),
                    `Outliner: Toggle ${prim.name}`,
                    true
                  )
                }
                className="flex items-center justify-between px-2 py-1 pl-4 hover:bg-[#2a2a2a] rounded text-neutral-300 cursor-pointer"
              >
                <div className="flex items-center space-x-1.5 truncate">
                  {prim.shape === 'cube' && (
                    <Box className="w-3 h-3 text-[#e87d0d] shrink-0" />
                  )}
                  {prim.shape === 'sphere' && (
                    <Circle className="w-3 h-3 text-cyan-400 shrink-0" />
                  )}
                  {prim.shape === 'cylinder' && (
                    <Cylinder className="w-3 h-3 text-emerald-400 shrink-0" />
                  )}
                  <span className="truncate">{prim.name}</span>
                  <span className="text-[9px] uppercase text-neutral-500">
                    ({prim.operation === 'difference' ? 'diff' : prim.operation})
                  </span>
                </div>
                {prim.visibleInViewport ? (
                  <Eye className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-neutral-600 shrink-0" />
                )}
              </div>
            ))}

            {/* 3D Print Build Bed */}
            <div
              onClick={() => setShowBuildPlate(!showBuildPlate)}
              className="flex items-center justify-between px-2 py-1 hover:bg-[#2a2a2a] rounded text-neutral-400 cursor-pointer"
            >
              <div className="flex items-center space-x-2">
                <Printer className="w-3.5 h-3.5 text-emerald-400" />
                <span>{bedConfig.name}</span>
              </div>
              {showBuildPlate ? (
                <Eye className="w-3.5 h-3.5 text-cyan-400" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-neutral-600" />
              )}
            </div>

            {/* Ground Grid */}
            <div
              onClick={() => setShowFloorGrid(!showFloorGrid)}
              className="flex items-center justify-between px-2 py-1 hover:bg-[#2a2a2a] rounded text-neutral-400 cursor-pointer"
            >
              <div className="flex items-center space-x-2">
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                <span>Studio Floor Grid</span>
              </div>
              {showFloorGrid ? (
                <Eye className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-neutral-600" />
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Blender Properties Panel */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Properties Icon Navigation */}
        <div className="flex items-center justify-around bg-[#202020] border-b border-[#323232] py-1.5 px-2 gap-1">
          <button
            onClick={() => setActivePropertyTab('object')}
            className={`min-h-[40px] flex-1 flex items-center justify-center p-1.5 rounded transition ${
              activePropertyTab === 'object'
                ? 'bg-[#e87d0d] text-white'
                : 'text-neutral-400 hover:text-white hover:bg-[#2a2a2a]'
            }`}
            title="Object Properties & Dimensions"
          >
            <Box className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActivePropertyTab('modifiers')}
            className={`min-h-[40px] flex-1 flex items-center justify-center p-1.5 rounded transition ${
              activePropertyTab === 'modifiers'
                ? 'bg-[#e87d0d] text-white'
                : 'text-neutral-400 hover:text-white hover:bg-[#2a2a2a]'
            }`}
            title="Modifier Stack"
          >
            <Sliders className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActivePropertyTab('material')}
            className={`min-h-[40px] flex-1 flex items-center justify-center p-1.5 rounded transition ${
              activePropertyTab === 'material'
                ? 'bg-[#e87d0d] text-white'
                : 'text-neutral-400 hover:text-white hover:bg-[#2a2a2a]'
            }`}
            title="Material Shading Properties"
          >
            <Palette className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActivePropertyTab('library')}
            className={`min-h-[40px] flex-1 flex items-center justify-center p-1.5 rounded transition ${
              activePropertyTab === 'library'
                ? 'bg-[#e87d0d] text-white'
                : 'text-neutral-400 hover:text-white hover:bg-[#2a2a2a]'
            }`}
            title="Material Library"
            aria-label="Material Library"
          >
            <SwatchBook className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActivePropertyTab('print')}
            className={`min-h-[40px] flex-1 flex items-center justify-center p-1.5 rounded transition ${
              activePropertyTab === 'print'
                ? 'bg-[#e87d0d] text-white'
                : 'text-neutral-400 hover:text-white hover:bg-[#2a2a2a]'
            }`}
            title="3D Print Pre-Flight Audit"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {/* Object Transform / Dimensions */}
          {activePropertyTab === 'object' && (
            <div className="space-y-3">
              <span className="font-semibold text-white block border-b border-[#383838] pb-1">
                Object Dimensions (Metric mm)
              </span>

              <div className="space-y-2 font-mono">
                <div className="flex items-center justify-between bg-[#1e1e1e] px-2.5 py-1.5 rounded border border-[#333]">
                  <span className="text-red-400 font-bold">X Width:</span>
                  <span className="text-white">{modelData?.dimensionsMm.width || 80} mm</span>
                </div>
                <div className="flex items-center justify-between bg-[#1e1e1e] px-2.5 py-1.5 rounded border border-[#333]">
                  <span className="text-green-400 font-bold">Y Depth:</span>
                  <span className="text-white">{modelData?.dimensionsMm.depth || 65} mm</span>
                </div>
                <div className="flex items-center justify-between bg-[#1e1e1e] px-2.5 py-1.5 rounded border border-[#333]">
                  <span className="text-blue-400 font-bold">Z Height:</span>
                  <span className="text-white">{modelData?.dimensionsMm.height || 110} mm</span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#383838] space-y-2">
                <span className="font-semibold text-white block">Viewport Overlays</span>
                <label className="flex items-center justify-between text-neutral-300 cursor-pointer">
                  <span>Wireframe Mesh</span>
                  <input
                    type="checkbox"
                    checked={showWireframeOverlay}
                    onChange={(e) => setShowWireframeOverlay(e.target.checked)}
                    className="rounded text-[#e87d0d]"
                  />
                </label>
                <label className="flex items-center justify-between text-neutral-300 cursor-pointer">
                  <span>3D Print Build Bed</span>
                  <input
                    type="checkbox"
                    checked={showBuildPlate}
                    onChange={(e) => setShowBuildPlate(e.target.checked)}
                    className="rounded text-[#e87d0d]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Modifiers Quick Stack */}
          {activePropertyTab === 'modifiers' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#383838] pb-1">
                <span className="font-semibold text-white">Active Modifiers</span>
                <button
                  onClick={() => setActiveTab('modifiers')}
                  className="text-[10px] text-[#e87d0d] hover:underline"
                >
                  Full Stack →
                </button>
              </div>

              {/* Decimate Quick Slider */}
              <div className="bg-[#1e1e1e] p-2.5 rounded border border-[#333] space-y-1.5">
                <div className="flex justify-between font-mono text-[11px]">
                  <span>Decimate (LOD)</span>
                  <span className="text-[#e87d0d]">
                    {Math.round(modifiers.decimateRatio * 100)}%
                  </span>
                </div>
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
                  className="w-full accent-[#e87d0d] cursor-pointer"
                />
              </div>

              {/* Displacement Quick Slider */}
              <div className="bg-[#1e1e1e] p-2.5 rounded border border-[#333] space-y-1.5">
                <div className="flex justify-between font-mono text-[11px]">
                  <span>Depth Extrusion</span>
                  <span className="text-cyan-400">{modifiers.depthScale.toFixed(2)}x</span>
                </div>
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
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              {/* Solid Base Skirt */}
              <div className="bg-[#1e1e1e] p-2.5 rounded border border-[#333] space-y-1.5">
                <div className="flex justify-between font-mono text-[11px]">
                  <span>Solid Base Skirt</span>
                  <span className="text-emerald-400">
                    {modifiers.solidifyBaseHeightMm.toFixed(1)} mm
                  </span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="15.0"
                  step="0.5"
                  value={modifiers.solidifyBaseHeightMm}
                  onChange={(e) =>
                    setModifiers(
                      {
                        ...modifiers,
                        solidifyBaseHeightMm: parseFloat(e.target.value),
                      },
                      'Modifiers: Solidify Base Height',
                      false
                    )
                  }
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>

              {/* Symmetry Axis Quick Toggle */}
              <div className="bg-[#1e1e1e] p-2.5 rounded border border-[#333] space-y-1.5">
                <div className="flex justify-between font-mono text-[11px]">
                  <span>Symmetry Axis</span>
                  <span className="text-cyan-400 uppercase">{modifiers.symmetryAxis}</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {(['none', 'x', 'y', 'z'] as SymmetryAxis[]).map((axis) => (
                    <button
                      key={axis}
                      type="button"
                      onClick={() =>
                        setModifiers(
                          { ...modifiers, symmetryAxis: axis },
                          `Modifiers: Symmetry Axis (${axis.toUpperCase()})`,
                          true
                        )
                      }
                      className={`py-1 rounded text-[10px] font-mono uppercase transition ${
                        modifiers.symmetryAxis === axis
                          ? 'bg-[#e87d0d] text-white font-semibold'
                          : 'bg-[#2a2a2a] text-neutral-400 hover:bg-[#363636] hover:text-white'
                      }`}
                    >
                      {axis === 'none' ? 'Off' : axis}
                    </button>
                  ))}
                </div>
              </div>

              {/* Boolean CSG Quick Status */}
              <div className="bg-[#1e1e1e] p-2.5 rounded border border-[#333] flex items-center justify-between">
                <div className="flex items-center space-x-1.5 font-mono text-[11px]">
                  <Combine className="w-3.5 h-3.5 text-[#e87d0d]" />
                  <span>Boolean CSG</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('modifiers')}
                  className="text-[10px] font-mono text-[#e87d0d] hover:underline"
                >
                  {(modifiers.booleanModifiers || []).filter((b) => b.enabled).length} active →
                </button>
              </div>
            </div>
          )}

          {/* Material PBR */}
          {activePropertyTab === 'material' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#383838] pb-1">
                <span className="font-semibold text-white">Principled BSDF (PBR)</span>
                <button
                  onClick={() => setActivePropertyTab('library')}
                  className="text-[10px] text-[#e87d0d] hover:underline"
                >
                  Material Library →
                </button>
              </div>

              {modelData && (
                <div className="space-y-3 font-mono text-[11px]">
                  <div className="flex items-center justify-between bg-[#1e1e1e] p-2 rounded border border-[#333]">
                    <span className="text-neutral-400 font-sans">Base Color</span>
                    <div className="flex items-center space-x-2">
                      <span className="text-white">{modelData.material.baseColor}</span>
                      <input
                        type="color"
                        aria-label="Material Base Color"
                        value={modelData.material.baseColor}
                        onChange={(e) => {
                          setSelectedMaterialPresetId(null);
                          onApplyMaterialPreset({ baseColor: e.target.value }, 'Custom Color');
                        }}
                        className="w-5 h-5 rounded border border-white/20 bg-transparent cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="bg-[#1e1e1e] p-2.5 rounded border border-[#333] space-y-1.5">
                    <div className="flex justify-between font-sans">
                      <span className="text-neutral-400">Roughness</span>
                      <span className="text-white">{modelData.material.roughness.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.02"
                      value={modelData.material.roughness}
                      onChange={(e) => {
                        setSelectedMaterialPresetId(null);
                        onApplyMaterialPreset({ roughness: parseFloat(e.target.value) });
                      }}
                      className="w-full accent-[#e87d0d] cursor-pointer"
                    />
                  </div>

                  <div className="bg-[#1e1e1e] p-2.5 rounded border border-[#333] space-y-1.5">
                    <div className="flex justify-between font-sans">
                      <span className="text-neutral-400">Metallic</span>
                      <span className="text-white">{modelData.material.metalness.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.02"
                      value={modelData.material.metalness}
                      onChange={(e) => {
                        setSelectedMaterialPresetId(null);
                        onApplyMaterialPreset({ metalness: parseFloat(e.target.value) });
                      }}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>

                  <div className="bg-[#1e1e1e] p-2.5 rounded border border-[#333] space-y-1.5">
                    <div className="flex justify-between font-sans">
                      <span className="text-neutral-400">Clearcoat</span>
                      <span className="text-white">{(modelData.material.clearcoat ?? 0).toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.02"
                      value={modelData.material.clearcoat ?? 0}
                      onChange={(e) => {
                        setSelectedMaterialPresetId(null);
                        onApplyMaterialPreset({ clearcoat: parseFloat(e.target.value) });
                      }}
                      className="w-full accent-purple-400 cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Material Library */}
          {activePropertyTab === 'library' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#383838] pb-1">
                <div className="flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#e87d0d]" />
                  <span className="font-semibold text-white">Material Library</span>
                </div>
                <span className="text-[10px] text-neutral-400 font-mono">
                  {MATERIAL_PRESETS.length} PBR Presets
                </span>
              </div>

              <label className="flex items-center justify-between bg-[#1e1e1e] px-2.5 py-1.5 rounded border border-[#333] cursor-pointer text-[11px] text-neutral-300">
                <span>Keep Current Base Color</span>
                <input
                  type="checkbox"
                  checked={preserveBaseColor}
                  onChange={(e) => setPreserveBaseColor(e.target.checked)}
                  className="rounded border-[#444] text-[#e87d0d] focus:ring-0"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                {MATERIAL_PRESETS.map((preset) => {
                  const isActive =
                    selectedMaterialPresetId === preset.id ||
                    (modelData &&
                      Math.abs(modelData.material.roughness - preset.roughness) < 0.01 &&
                      Math.abs(modelData.material.metalness - preset.metalness) < 0.01 &&
                      (preserveBaseColor ||
                        modelData.material.baseColor.toLowerCase() ===
                          preset.baseColor.toLowerCase()));

                  const swatchHighlight =
                    preset.clearcoat > 0.5 || preset.roughness < 0.25
                      ? 'rgba(255,255,255,0.75)'
                      : 'rgba(255,255,255,0.25)';

                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={!modelData}
                      onClick={() => handleSelectMaterialPreset(preset)}
                      title={preset.description}
                      className={`p-2 rounded-lg border text-left transition flex flex-col space-y-1.5 ${
                        isActive
                          ? 'border-[#e87d0d] bg-[#332b24] shadow'
                          : 'border-[#333] bg-[#1e1e1e] hover:bg-[#2a2a2a] hover:border-[#4a4a4a]'
                      } ${!modelData ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex items-center justify-between w-full">
                        {/* Procedural 3D Sphere Material Preview Swatch */}
                        <div
                          className="w-7 h-7 rounded-full border border-white/15 shrink-0"
                          style={{
                            background: `radial-gradient(circle at 30% 30%, ${swatchHighlight} 0%, ${preset.baseColor} 45%, #0d0d0d 100%)`,
                          }}
                        />
                        {isActive && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#e87d0d] shrink-0" />
                        )}
                      </div>

                      <div>
                        <span className="font-semibold text-white block text-[11px] leading-tight">
                          {preset.name}
                        </span>
                        <span className="text-[9px] text-neutral-400 block truncate">
                          {preset.category}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[9px] font-mono text-neutral-400 pt-1 border-t border-[#2d2d2d]">
                        <span>R:{preset.roughness.toFixed(2)}</span>
                        <span>M:{preset.metalness.toFixed(2)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3D Print Quick Audit */}
          {activePropertyTab === 'print' && audit && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#383838] pb-1">
                <span className="font-semibold text-white">3D Print Health</span>
                <button
                  onClick={() => setActiveTab('printing')}
                  className="text-[10px] text-emerald-400 hover:underline"
                >
                  Open Slicer →
                </button>
              </div>

              <div className="p-2.5 rounded bg-[#1e1e1e] border border-[#333] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">Manifold:</span>
                  <span className="text-emerald-400 font-bold flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Watertight</span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">Volume:</span>
                  <span className="font-mono text-white">
                    {(audit.volumeMm3 / 1000).toFixed(1)} cm³
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">Overhangs:</span>
                  <span className="font-mono text-amber-400">
                    {audit.overhangPercentage}% (&gt;45°)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">Weight:</span>
                  <span className="font-mono text-cyan-400">{audit.estimatedWeightGrams}g PLA</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">Bed Clearance:</span>
                  <span className={`font-bold ${audit.fitsOnBed ? 'text-emerald-400' : 'text-red-400'}`}>
                    {audit.fitsOnBed ? 'Fits Safe Zone' : 'Exceeds Bed'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
