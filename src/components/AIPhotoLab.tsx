import React, { useState, useRef } from 'react';
import { PRESET_PHOTOS } from '../utils/presets';
import { PresetPhoto, ReconstructedModelData, ReconstructionSettings } from '../types';
import { DepthAnalysisResult } from '../utils/depthEstimator';
import {
  Upload,
  Sparkles,
  CheckCircle,
  RefreshCw,
} from 'lucide-react';

interface AIPhotoLabProps {
  currentModel: ReconstructedModelData | null;
  currentDepth: DepthAnalysisResult | null;
  reconstructionSettings: ReconstructionSettings;
  setReconstructionSettings: (
    next: ReconstructionSettings | ((prev: ReconstructionSettings) => ReconstructionSettings),
    label?: string,
    commitImmediate?: boolean
  ) => void;
  onRunReconstruction: (
    imageSrc: string,
    geometryType: 'volumetric_mesh' | 'revolved_lathe' | 'sculpted_relief',
    dimensionsMm: { width: number; depth: number; height: number },
    userPrompt: string
  ) => Promise<void>;
  isProcessing: boolean;
  statusMessage: string;
}

export const AIPhotoLab: React.FC<AIPhotoLabProps> = ({
  currentModel,
  currentDepth,
  reconstructionSettings,
  setReconstructionSettings,
  onRunReconstruction,
  isProcessing,
  statusMessage,
}) => {
  const { selectedPresetId, activeImageSrc, geometryType, dimensionsMm, userPrompt } =
    reconstructionSettings;
  const [activeInspectionTab, setActiveInspectionTab] = useState<'photo' | 'depth' | 'normals' | 'ai_notes'>('photo');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSelectPreset = (preset: PresetPhoto) => {
    setReconstructionSettings(
      {
        ...reconstructionSettings,
        selectedPresetId: preset.id,
        activeImageSrc: preset.dataUrl,
        geometryType: preset.recommendedType,
        dimensionsMm: {
          width: preset.defaultDimensionsMm.width,
          depth: preset.defaultDimensionsMm.depth,
          height: preset.defaultDimensionsMm.height,
        },
      },
      `Reconstruction Preset: ${preset.title}`,
      true
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setReconstructionSettings(
          {
            ...reconstructionSettings,
            activeImageSrc: result,
            selectedPresetId: 'custom',
          },
          `Reconstruction: Upload ${file.name}`,
          true
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setReconstructionSettings(
          {
            ...reconstructionSettings,
            activeImageSrc: result,
            selectedPresetId: 'custom',
          },
          `Reconstruction: Drop ${file.name}`,
          true
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const handleStartGenerate = () => {
    if (!activeImageSrc || isProcessing) return;
    onRunReconstruction(activeImageSrc, geometryType, dimensionsMm, userPrompt);
  };

  return (
    <div className="w-full h-full bg-[#1e1e1e] text-neutral-200 overflow-y-auto p-4 md:p-6 select-none">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between bg-gradient-to-r from-[#29221b] via-[#24252a] to-[#1c222b] border border-[#3e3e3e] p-4 rounded-xl shadow-lg">
          <div>
            <div className="flex items-center space-x-2 text-[#e87d0d] font-semibold text-sm mb-1">
              <Sparkles className="w-4 h-4" />
              <span>AI Photogrammetric 3D Reconstruction Lab</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-white">
              Generate Watertight 3D Models from 2D Photos
            </h1>
            <p className="text-xs text-neutral-400 mt-1 max-w-2xl">
              Upload any 2D photograph or pick a preset. Gemini AI analyzes volumetric contours, symmetry, depth profiles, and surface normals to synthesize printable OBJ/STL solids.
            </p>
          </div>

          <button
            onClick={handleStartGenerate}
            disabled={isProcessing}
            className={`mt-4 md:mt-0 flex items-center justify-center space-x-2 px-6 py-3 rounded-lg font-semibold shadow-lg transition ${
              isProcessing
                ? 'bg-neutral-700 text-neutral-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-[#e87d0d] to-[#ff9500] hover:from-[#d06e08] hover:to-[#e68600] text-white'
            }`}
          >
            {isProcessing ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>Reconstructing 3D Mesh...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Reconstruct 3D Model</span>
              </>
            )}
          </button>
        </div>

        {/* Status Notification if Processing */}
        {isProcessing && (
          <div className="bg-[#2a2318] border border-[#e87d0d]/40 rounded-lg p-3 flex items-center space-x-3 text-xs text-amber-200">
            <RefreshCw className="w-4 h-4 animate-spin text-[#e87d0d]" />
            <span>{statusMessage || 'Analyzing depth layers and compiling watertight solid mesh...'}</span>
          </div>
        )}

        {/* Main Grid: Left = Presets & Upload, Right = Inspection & Parameters */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Preset Gallery & File Dropzone (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Presets Header */}
            <div className="bg-[#282828] border border-[#383838] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Select 2D Photo Preset
                </span>
                <span className="text-[11px] text-[#e87d0d]">6 Ready Presets</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PRESET_PHOTOS.map((preset) => {
                  const isSelected = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => handleSelectPreset(preset)}
                      className={`relative flex flex-col items-center p-2 rounded-lg border text-left transition ${
                        isSelected
                          ? 'border-[#e87d0d] bg-[#332b24]'
                          : 'border-[#383838] bg-[#222222] hover:bg-[#2c2c2c]'
                      }`}
                    >
                      <img
                        src={preset.dataUrl}
                        alt={preset.title}
                        className="w-16 h-16 rounded object-cover mb-1.5 shadow"
                      />
                      <span className="text-[11px] font-medium text-white line-clamp-1 text-center">
                        {preset.title}
                      </span>
                      <span className="text-[9px] text-neutral-400 text-center">
                        {preset.category}
                      </span>
                      {isSelected && (
                        <div className="absolute top-1 right-1 w-3.5 h-3.5 bg-[#e87d0d] rounded-full flex items-center justify-center">
                          <CheckCircle className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Upload Custom Photo Dropzone */}
              <div className="pt-2 border-t border-[#383838]">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-[#444] hover:border-[#e87d0d] rounded-lg p-4 text-center cursor-pointer transition bg-[#202020] hover:bg-[#252525]"
                >
                  <Upload className="w-6 h-6 text-neutral-400 mx-auto mb-1" />
                  <span className="text-xs font-medium text-neutral-200 block">
                    Upload Your Own 2D Photo
                  </span>
                  <span className="text-[10px] text-neutral-400 block mt-0.5">
                    Drag and drop or browse (PNG, JPG, WEBP)
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </div>
            </div>

            {/* Reconstruction Parameters */}
            <div className="bg-[#282828] border border-[#383838] rounded-xl p-4 space-y-4 text-xs">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block">
                Reconstruction Geometry Settings
              </span>

              {/* Geometry Type */}
              <div className="space-y-1.5">
                <label className="text-neutral-300 font-medium">Reconstruction Topology</label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() =>
                      setReconstructionSettings(
                        { ...reconstructionSettings, geometryType: 'volumetric_mesh' },
                        'Reconstruction Topology: Volumetric Solid',
                        true
                      )
                    }
                    className={`min-h-[38px] py-1.5 px-1.5 sm:px-2 rounded border text-center font-medium text-[11px] sm:text-xs ${
                      geometryType === 'volumetric_mesh'
                        ? 'border-[#e87d0d] bg-[#3a2f24] text-white'
                        : 'border-[#383838] bg-[#222] text-neutral-400 hover:text-white'
                    }`}
                  >
                    Volumetric
                  </button>
                  <button
                    onClick={() =>
                      setReconstructionSettings(
                        { ...reconstructionSettings, geometryType: 'revolved_lathe' },
                        'Reconstruction Topology: Radial Lathe',
                        true
                      )
                    }
                    className={`min-h-[38px] py-1.5 px-1.5 sm:px-2 rounded border text-center font-medium text-[11px] sm:text-xs ${
                      geometryType === 'revolved_lathe'
                        ? 'border-[#e87d0d] bg-[#3a2f24] text-white'
                        : 'border-[#383838] bg-[#222] text-neutral-400 hover:text-white'
                    }`}
                  >
                    Radial Lathe
                  </button>
                  <button
                    onClick={() =>
                      setReconstructionSettings(
                        { ...reconstructionSettings, geometryType: 'sculpted_relief' },
                        'Reconstruction Topology: Medallion / Relief',
                        true
                      )
                    }
                    className={`min-h-[38px] py-1.5 px-1.5 sm:px-2 rounded border text-center font-medium text-[11px] sm:text-xs ${
                      geometryType === 'sculpted_relief'
                        ? 'border-[#e87d0d] bg-[#3a2f24] text-white'
                        : 'border-[#383838] bg-[#222] text-neutral-400 hover:text-white'
                    }`}
                  >
                    Relief
                  </button>
                </div>
              </div>

              {/* Physical Dimensions (mm) */}
              <div className="space-y-2">
                <label className="text-neutral-300 font-medium flex items-center justify-between">
                  <span>Physical Target Dimensions (mm)</span>
                  <span className="text-neutral-400 text-[10px]">1 unit = 1 mm</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-[10px] text-neutral-400 block mb-0.5">Width X (mm)</span>
                    <input
                      type="number"
                      min="20"
                      max="300"
                      value={dimensionsMm.width}
                      onChange={(e) =>
                        setReconstructionSettings(
                          {
                            ...reconstructionSettings,
                            dimensionsMm: {
                              ...dimensionsMm,
                              width: Number(e.target.value) || 50,
                            },
                          },
                          'Reconstruction: Target Width X',
                          false
                        )
                      }
                      className="w-full bg-[#1c1c1c] border border-[#3e3e3e] px-2 py-1 rounded text-white font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-400 block mb-0.5">Depth Y (mm)</span>
                    <input
                      type="number"
                      min="10"
                      max="300"
                      value={dimensionsMm.depth}
                      onChange={(e) =>
                        setReconstructionSettings(
                          {
                            ...reconstructionSettings,
                            dimensionsMm: {
                              ...dimensionsMm,
                              depth: Number(e.target.value) || 50,
                            },
                          },
                          'Reconstruction: Target Depth Y',
                          false
                        )
                      }
                      className="w-full bg-[#1c1c1c] border border-[#3e3e3e] px-2 py-1 rounded text-white font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-400 block mb-0.5">Height Z (mm)</span>
                    <input
                      type="number"
                      min="20"
                      max="400"
                      value={dimensionsMm.height}
                      onChange={(e) =>
                        setReconstructionSettings(
                          {
                            ...reconstructionSettings,
                            dimensionsMm: {
                              ...dimensionsMm,
                              height: Number(e.target.value) || 50,
                            },
                          },
                          'Reconstruction: Target Height Z',
                          false
                        )
                      }
                      className="w-full bg-[#1c1c1c] border border-[#3e3e3e] px-2 py-1 rounded text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Optional Prompt instructions for AI */}
              <div className="space-y-1.5">
                <label className="text-neutral-300 font-medium">AI Custom Directives (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Preserve sharp aerodynamic edges, flatten base for 3D printing"
                  value={userPrompt}
                  onChange={(e) =>
                    setReconstructionSettings(
                      { ...reconstructionSettings, userPrompt: e.target.value },
                      'Reconstruction: AI Directive',
                      false
                    )
                  }
                  className="w-full bg-[#1c1c1c] border border-[#3e3e3e] px-2.5 py-1.5 rounded text-neutral-200 placeholder-neutral-500 text-xs focus:border-[#e87d0d] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Multi-Pass Photo & Depth Inspection (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#282828] border border-[#383838] rounded-xl p-4 space-y-3">
              {/* Inspection Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#383838] pb-2">
                <div className="flex items-center space-x-1 overflow-x-auto no-scrollbar max-w-full">
                  <button
                    onClick={() => setActiveInspectionTab('photo')}
                    className={`px-3 py-1.5 rounded text-xs font-medium transition whitespace-nowrap shrink-0 ${
                      activeInspectionTab === 'photo'
                        ? 'bg-[#e87d0d] text-white'
                        : 'text-neutral-400 hover:text-white hover:bg-[#333]'
                    }`}
                  >
                    2D Source Photo
                  </button>
                  <button
                    onClick={() => setActiveInspectionTab('depth')}
                    className={`px-3 py-1.5 rounded text-xs font-medium transition whitespace-nowrap shrink-0 ${
                      activeInspectionTab === 'depth'
                        ? 'bg-[#e87d0d] text-white'
                        : 'text-neutral-400 hover:text-white hover:bg-[#333]'
                    }`}
                  >
                    Depth Map (Z)
                  </button>
                  <button
                    onClick={() => setActiveInspectionTab('normals')}
                    className={`px-3 py-1.5 rounded text-xs font-medium transition whitespace-nowrap shrink-0 ${
                      activeInspectionTab === 'normals'
                        ? 'bg-[#e87d0d] text-white'
                        : 'text-neutral-400 hover:text-white hover:bg-[#333]'
                    }`}
                  >
                    Surface Normal Map
                  </button>
                  <button
                    onClick={() => setActiveInspectionTab('ai_notes')}
                    className={`px-3 py-1.5 rounded text-xs font-medium transition whitespace-nowrap shrink-0 ${
                      activeInspectionTab === 'ai_notes'
                        ? 'bg-[#e87d0d] text-white'
                        : 'text-neutral-400 hover:text-white hover:bg-[#333]'
                    }`}
                  >
                    AI Spatial Audit
                  </button>
                </div>

                <span className="text-[11px] text-neutral-400 font-mono shrink-0">
                  {currentDepth ? `${currentDepth.width}×${currentDepth.height} Res` : 'Ready'}
                </span>
              </div>

              {/* Preview Window */}
              <div className="relative aspect-square max-h-[380px] w-full bg-[#181818] rounded-lg border border-[#333] flex items-center justify-center overflow-hidden">
                {activeInspectionTab === 'photo' && (
                  <img
                    src={activeImageSrc}
                    alt="Active Source Photo"
                    className="max-h-full max-w-full object-contain"
                  />
                )}

                {activeInspectionTab === 'depth' && currentDepth?.depthMapUrl && (
                  <img
                    src={currentDepth.depthMapUrl}
                    alt="Estimated Depth Map"
                    className="max-h-full max-w-full object-contain filter invert-0"
                  />
                )}

                {activeInspectionTab === 'normals' && currentDepth?.normalMapUrl && (
                  <img
                    src={currentDepth.normalMapUrl}
                    alt="Estimated Surface Normal Map"
                    className="max-h-full max-w-full object-contain"
                  />
                )}

                {activeInspectionTab === 'ai_notes' && (
                  <div className="w-full h-full p-4 overflow-y-auto text-xs space-y-3 text-neutral-300">
                    <div className="bg-[#202020] p-3 rounded border border-[#333]">
                      <span className="font-semibold text-white block mb-1">Geometric Profile</span>
                      <p>{currentModel?.description || 'Run reconstruction to inspect geometric features.'}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-[#202020] p-2.5 rounded border border-[#333]">
                        <span className="text-[10px] text-neutral-400 block">Symmetry Axis</span>
                        <span className="font-medium text-[#e87d0d] capitalize">
                          {currentModel?.symmetry || 'Bilateral'}
                        </span>
                      </div>
                      <div className="bg-[#202020] p-2.5 rounded border border-[#333]">
                        <span className="text-[10px] text-neutral-400 block">Overhang Risk</span>
                        <span className="font-medium text-emerald-400 capitalize">
                          {currentModel?.printability.overhangRisk || 'Low'}
                        </span>
                      </div>
                    </div>

                    <div className="bg-[#202020] p-3 rounded border border-[#333]">
                      <span className="font-semibold text-white block mb-1">
                        Additive Manufacturing (3D Print) Orientation
                      </span>
                      <p className="text-neutral-300">
                        {currentModel?.printability.recommendedOrientation ||
                          'Place flat base on build plate with Z-axis vertical.'}
                      </p>
                    </div>

                    <div className="bg-[#202020] p-3 rounded border border-[#333]">
                      <span className="font-semibold text-white block mb-1">Engineering Analysis Notes</span>
                      <p className="text-neutral-300">
                        {currentModel?.analysisNotes ||
                          'Reconstruction generates zero non-manifold edges with solid back-plate for direct slicing.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Feature Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#383838] text-[11px] text-neutral-400">
                <div className="flex items-center space-x-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Watertight Solid</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>OBJ &amp; STL Ready</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Compositing Passes</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
