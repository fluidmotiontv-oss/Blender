import React, { useState, useEffect } from 'react';
import { PrintAuditResult, PrinterBedConfig, SlicerState, PrinterBedPreset } from '../types';
import { PRINTER_BEDS } from '../utils/printerBeds';
import {
  Printer,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  Download,
  Layers,
  Settings,
  Scale,
  Clock,
  DollarSign,
  Maximize2,
  Box,
} from 'lucide-react';

interface BlenderPrintToolboxProps {
  audit: PrintAuditResult | null;
  bedConfig: PrinterBedConfig;
  setBedConfig: (config: PrinterBedConfig) => void;
  slicerState: SlicerState;
  setSlicerState: React.Dispatch<React.SetStateAction<SlicerState>>;
  onExportSTL: () => void;
  onSetShadingToOverhangs: () => void;
  onSetShadingToSlicer: () => void;
}

export const BlenderPrintToolbox: React.FC<BlenderPrintToolboxProps> = ({
  audit,
  bedConfig,
  setBedConfig,
  slicerState,
  setSlicerState,
  onExportSTL,
  onSetShadingToOverhangs,
  onSetShadingToSlicer,
}) => {
  const [isPlayingSlice, setIsPlayingSlice] = useState(false);
  const [filamentType, setFilamentType] = useState<'PLA' | 'PETG' | 'ABS' | 'TPU'>('PLA');

  // Compute total layers based on object height and layer height
  const totalLayers = audit
    ? Math.max(1, Math.round(audit.dimensionsMm.z / slicerState.layerHeightMm))
    : 500;

  useEffect(() => {
    setSlicerState((prev) => ({
      ...prev,
      totalLayers,
      activeLayer: Math.min(prev.activeLayer, totalLayers),
    }));
  }, [totalLayers, setSlicerState]);

  // Animation loop for slicing preview
  useEffect(() => {
    if (!isPlayingSlice) return;

    const interval = setInterval(() => {
      setSlicerState((prev) => {
        const next = prev.activeLayer + 2;
        if (next > prev.totalLayers) {
          return { ...prev, activeLayer: 1 };
        }
        return { ...prev, activeLayer: next };
      });
    }, 50);

    return () => clearInterval(interval);
  }, [isPlayingSlice, setSlicerState]);

  const handleBedChange = (preset: PrinterBedPreset) => {
    setBedConfig(PRINTER_BEDS[preset]);
  };

  const currentHeightMm = (slicerState.activeLayer * slicerState.layerHeightMm).toFixed(2);
  const maxModelHeightMm = audit ? audit.dimensionsMm.z.toFixed(1) : '100.0';

  return (
    <div className="w-full h-full bg-[#1e1e1e] text-neutral-200 overflow-y-auto p-4 md:p-6 select-none">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between bg-[#282828] border border-[#3e3e3e] p-4 rounded-xl shadow-lg">
          <div>
            <div className="flex items-center space-x-2 text-emerald-400 font-semibold text-sm mb-1">
              <Printer className="w-4 h-4" />
              <span>Additive Manufacturing (3D Printing) Pre-Flight Slicer</span>
            </div>
            <h2 className="text-xl font-bold text-white">Watertight Audit &amp; Toolpath Slicer</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Future-proofed verification for seamless 3D printing on Bambu Lab, Prusa, Creality, and resin printers.
            </p>
          </div>

          <div className="mt-4 md:mt-0 flex flex-wrap items-center gap-2">
            <button
              onClick={onSetShadingToOverhangs}
              className="px-3 py-2 bg-[#333] hover:bg-[#444] text-amber-300 rounded-lg text-xs font-medium flex items-center space-x-1.5 transition border border-[#444]"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Overhang Heatmap</span>
            </button>
            <button
              onClick={onExportSTL}
              className="px-4 py-2 bg-[#10b981] hover:bg-[#059669] text-white rounded-lg text-xs font-semibold shadow-lg flex items-center space-x-1.5 transition"
            >
              <Download className="w-4 h-4" />
              <span>Export Sliced STL</span>
            </button>
          </div>
        </div>

        {/* Audit Metrics Cards */}
        {audit ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {/* Manifold Card */}
            <div className="bg-[#242424] border border-[#383838] p-3.5 rounded-xl">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider">
                  Topology Integrity
                </span>
                {audit.isManifold ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                )}
              </div>
              <span className={`text-base font-bold ${audit.isManifold ? 'text-emerald-400' : 'text-red-400'}`}>
                {audit.isManifold ? 'Watertight Manifold' : 'Non-Manifold Edges'}
              </span>
              <span className="text-[11px] text-neutral-400 block mt-1">
                {audit.nonManifoldEdges} open boundaries
              </span>
            </div>

            {/* Overhang Ratio */}
            <div className="bg-[#242424] border border-[#383838] p-3.5 rounded-xl">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider">
                  Overhang &gt; 45°
                </span>
                <span className="text-[11px] text-amber-400 font-mono font-bold">
                  {audit.overhangPercentage}%
                </span>
              </div>
              <span className="text-base font-bold text-white font-mono">
                {audit.overhangTrianglesCount.toLocaleString()} Triangles
              </span>
              <span className="text-[11px] text-neutral-400 block mt-1">
                Max overhang: {audit.maxOverhangAngleDeg}°
              </span>
            </div>

            {/* Print Time & Weight */}
            <div className="bg-[#242424] border border-[#383838] p-3.5 rounded-xl">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider">
                  Est. Material
                </span>
                <Scale className="w-4 h-4 text-cyan-400" />
              </div>
              <span className="text-base font-bold text-cyan-400 font-mono">
                {audit.estimatedWeightGrams} grams
              </span>
              <span className="text-[11px] text-neutral-400 block mt-1">
                ~${audit.costEstimateUsd.toFixed(2)} USD in {filamentType}
              </span>
            </div>

            {/* Print Time & Bed Fit */}
            <div className="bg-[#242424] border border-[#383838] p-3.5 rounded-xl">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider">
                  Est. Print Time
                </span>
                <Clock className="w-4 h-4 text-[#e87d0d]" />
              </div>
              <span className="text-base font-bold text-[#e87d0d] font-mono">
                ~{audit.estimatedPrintTimeHours} Hours
              </span>
              <span className="text-[11px] text-neutral-400 block mt-1">
                {audit.fitsOnBed ? 'Fits on selected bed' : 'Exceeds bed bounds!'}
              </span>
            </div>
          </div>
        ) : null}

        {/* Interactive Slicer Layer-by-Layer Simulator */}
        <div className="bg-[#282828] border border-[#383838] rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#383838] pb-3">
            <div className="flex items-center space-x-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              <div>
                <h3 className="font-semibold text-white text-sm">Interactive Layer Slicer Toolpath Simulation</h3>
                <span className="text-xs text-neutral-400">
                  Inspect the physical nozzle path and infill cross-section at every Z-layer.
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  onSetShadingToSlicer();
                  setIsPlayingSlice(!isPlayingSlice);
                }}
                className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center space-x-1.5 transition ${
                  isPlayingSlice
                    ? 'bg-amber-600 text-white'
                    : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                }`}
              >
                {isPlayingSlice ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlayingSlice ? 'Pause Slicing' : 'Simulate Print'}</span>
              </button>

              <button
                onClick={onSetShadingToSlicer}
                className="px-3 py-1.5 bg-[#333] hover:bg-[#444] text-neutral-200 rounded text-xs transition"
              >
                Focus Viewport
              </button>
            </div>
          </div>

          {/* Layer Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2">
                <span className="text-neutral-400">Active Layer:</span>
                <span className="font-mono text-cyan-400 font-bold text-sm">
                  {slicerState.activeLayer} / {slicerState.totalLayers}
                </span>
              </div>
              <div className="flex items-center space-x-2 text-neutral-400 font-mono">
                <span>Z-Height:</span>
                <span className="text-white font-bold">{currentHeightMm} mm</span>
                <span>/ {maxModelHeightMm} mm</span>
              </div>
            </div>

            <input
              type="range"
              min="1"
              max={slicerState.totalLayers}
              value={slicerState.activeLayer}
              onChange={(e) => {
                onSetShadingToSlicer();
                setSlicerState({ ...slicerState, activeLayer: parseInt(e.target.value) || 1 });
              }}
              className="w-full accent-cyan-400 cursor-pointer h-2 bg-[#1c1c1c] rounded-lg"
            />
          </div>

          {/* Slicer Settings: Layer Height, Infill Pattern, Wall Count */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 text-xs">
            <div>
              <span className="text-[10px] text-neutral-400 block mb-1">Layer Height (mm)</span>
              <select
                value={slicerState.layerHeightMm}
                onChange={(e) =>
                  setSlicerState({ ...slicerState, layerHeightMm: parseFloat(e.target.value) })
                }
                className="w-full bg-[#1c1c1c] border border-[#3e3e3e] px-2.5 py-1.5 rounded text-white font-mono"
              >
                <option value={0.12}>0.12 mm (Fine / Detail)</option>
                <option value={0.16}>0.16 mm (Optimal)</option>
                <option value={0.2}>0.20 mm (Standard FDM)</option>
                <option value={0.28}>0.28 mm (Draft / Fast)</option>
              </select>
            </div>

            <div>
              <span className="text-[10px] text-neutral-400 block mb-1">Infill Density</span>
              <select
                value={slicerState.infillDensity}
                onChange={(e) =>
                  setSlicerState({ ...slicerState, infillDensity: parseInt(e.target.value) })
                }
                className="w-full bg-[#1c1c1c] border border-[#3e3e3e] px-2.5 py-1.5 rounded text-white font-mono"
              >
                <option value={10}>10% (Lightweight)</option>
                <option value={18}>18% (Standard Structural)</option>
                <option value={30}>30% (High Strength)</option>
                <option value={100}>100% (Solid Resin / Solid Part)</option>
              </select>
            </div>

            <div>
              <span className="text-[10px] text-neutral-400 block mb-1">Infill Pattern</span>
              <select
                value={slicerState.infillPattern}
                onChange={(e) =>
                  setSlicerState({
                    ...slicerState,
                    infillPattern: e.target.value as SlicerState['infillPattern'],
                  })
                }
                className="w-full bg-[#1c1c1c] border border-[#3e3e3e] px-2.5 py-1.5 rounded text-white capitalize font-mono"
              >
                <option value="gyroid">Gyroid (Isotropic Strength)</option>
                <option value="grid">Grid (Fast standard)</option>
                <option value="honeycomb">Honeycomb (Aesthetic)</option>
                <option value="lines">Lines (Linear)</option>
              </select>
            </div>

            <div>
              <span className="text-[10px] text-neutral-400 block mb-1">Perimeter Wall Loops</span>
              <select
                value={slicerState.wallCount}
                onChange={(e) =>
                  setSlicerState({ ...slicerState, wallCount: parseInt(e.target.value) })
                }
                className="w-full bg-[#1c1c1c] border border-[#3e3e3e] px-2.5 py-1.5 rounded text-white font-mono"
              >
                <option value={2}>2 Walls (0.8 mm)</option>
                <option value={3}>3 Walls (1.2 mm - Recommended)</option>
                <option value={4}>4 Walls (1.6 mm - Heavy Duty)</option>
              </select>
            </div>
          </div>
        </div>

        {/* 3D Printer Bed Configuration */}
        <div className="bg-[#282828] border border-[#383838] rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#383838] pb-3">
            <div className="flex items-center space-x-2">
              <Box className="w-5 h-5 text-[#e87d0d] shrink-0" />
              <div>
                <h3 className="font-semibold text-white text-sm">3D Printer Build Volume &amp; Bed Plate</h3>
                <span className="text-xs text-neutral-400">
                  Verify dimensional clearance for your specific 3D printer hardware.
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-neutral-400">Filament:</span>
              {(['PLA', 'PETG', 'ABS', 'TPU'] as const).map((mat) => (
                <button
                  key={mat}
                  onClick={() => setFilamentType(mat)}
                  className={`px-2 py-0.5 rounded font-mono ${
                    filamentType === mat ? 'bg-[#e87d0d] text-white font-bold' : 'bg-[#333] text-neutral-300'
                  }`}
                >
                  {mat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 text-xs">
            {(Object.keys(PRINTER_BEDS) as PrinterBedPreset[]).map((presetKey) => {
              const bed = PRINTER_BEDS[presetKey];
              const isSelected = bedConfig.id === presetKey;
              return (
                <button
                  key={presetKey}
                  onClick={() => handleBedChange(presetKey)}
                  className={`p-3 rounded-lg border text-left transition ${
                    isSelected
                      ? 'border-[#e87d0d] bg-[#332b24]'
                      : 'border-[#383838] bg-[#222] hover:bg-[#2a2a2a]'
                  }`}
                >
                  <span className="font-semibold text-white block truncate">{bed.name}</span>
                  <span className="text-[11px] font-mono text-neutral-400 block mt-1">
                    {bed.widthMm} × {bed.depthMm} × {bed.heightMm} mm
                  </span>
                  <span className="text-[10px] text-[#e87d0d] uppercase tracking-wider block mt-1">
                    {bed.bedType.toUpperCase()} BED
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
