import React from 'react';
import {
  CompositingSettings,
  EnvironmentHdriPreset,
  LightingPreset,
  ViewportShading,
  ReconstructedModelData,
} from '../types';
import { ENVIRONMENT_HDRI_OPTIONS } from '../utils/environmentHdri';
import {
  Layers,
  Sun,
  Download,
  Contrast,
  Globe,
} from 'lucide-react';

export const LIGHTING_PRESETS: Record<
  Exclude<LightingPreset, 'custom'>,
  {
    label: string;
    keyLightMultiplier: number;
    rimLightMultiplier: number;
    ambientFillMultiplier: number;
  }
> = {
  studio_softbox: {
    label: 'Studio Softbox',
    keyLightMultiplier: 1.4,
    rimLightMultiplier: 1.1,
    ambientFillMultiplier: 1.1,
  },
  dramatic_rim: {
    label: 'Dramatic Rim',
    keyLightMultiplier: 0.75,
    rimLightMultiplier: 2.35,
    ambientFillMultiplier: 0.35,
  },
  natural_daylight: {
    label: 'Natural Daylight',
    keyLightMultiplier: 1.85,
    rimLightMultiplier: 0.65,
    ambientFillMultiplier: 1.45,
  },
};

interface BlenderCompositingProps {
  compositing: CompositingSettings;
  setCompositing: (
    next: CompositingSettings | ((prev: CompositingSettings) => CompositingSettings),
    label?: string,
    commitImmediate?: boolean
  ) => void;
  shading: ViewportShading;
  setShading: (shading: ViewportShading) => void;
  modelData: ReconstructedModelData | null;
  depthMapUrl?: string;
  normalMapUrl?: string;
  onExportPass: (passName: string) => void;
}

export const BlenderCompositing: React.FC<BlenderCompositingProps> = ({
  compositing,
  setCompositing,
  shading,
  setShading,
  modelData,
  depthMapUrl,
  normalMapUrl,
  onExportPass,
}) => {
  const passes = [
    {
      id: 'rendered',
      shading: 'rendered' as ViewportShading,
      title: 'Combined Beauty Pass',
      desc: 'Full PBR lighting, studio reflections, and contact shadows.',
      color: 'text-amber-400',
    },
    {
      id: 'depth',
      shading: 'depth' as ViewportShading,
      title: 'Camera Z-Depth Pass',
      desc: 'Linear distance from camera plane for depth of field and fog.',
      color: 'text-blue-400',
    },
    {
      id: 'normals',
      shading: 'normals' as ViewportShading,
      title: 'Surface Normal Pass',
      desc: 'RGB normal vectors (X=R, Y=G, Z=B) for post-relighting.',
      color: 'text-emerald-400',
    },
    {
      id: 'solid',
      shading: 'solid' as ViewportShading,
      title: 'Ambient Occlusion / Clay',
      desc: 'Geometric surface contact shadows and surface cavity creases.',
      color: 'text-neutral-300',
    },
    {
      id: 'matcap',
      shading: 'matcap' as ViewportShading,
      title: 'MatCap Red Wax Pass',
      desc: 'Spherical surface reflection map for curvature inspection.',
      color: 'text-red-400',
    },
    {
      id: 'wireframe',
      shading: 'wireframe' as ViewportShading,
      title: 'Wireframe Topology Pass',
      desc: 'Clean polygon quad/tri edge overlay for technical showcases.',
      color: 'text-cyan-400',
    },
  ];

  return (
    <div className="w-full h-full bg-[#1e1e1e] text-neutral-200 overflow-y-auto p-4 md:p-6 select-none">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between bg-[#282828] border border-[#3e3e3e] p-4 rounded-xl shadow-lg">
          <div>
            <div className="flex items-center space-x-2 text-amber-400 font-semibold text-sm mb-1">
              <Layers className="w-4 h-4" />
              <span>Blender Compositor &amp; Multi-Pass Node Engine</span>
            </div>
            <h2 className="text-xl font-bold text-white">Multi-Pass Render Compositing &amp; Grading</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Extract separate beauty, depth, normal, AO, and wireframe passes for seamless integration into Nuke, After Effects, and Blender.
            </p>
          </div>

          <button
            onClick={() => onExportPass('all_passes')}
            className="mt-4 md:mt-0 flex items-center space-x-2 px-4 py-2 bg-[#e87d0d] hover:bg-[#d06e08] text-white rounded-lg text-xs font-semibold shadow transition"
          >
            <Download className="w-4 h-4" />
            <span>Export Pass Bundle</span>
          </button>
        </div>

        {/* Multi-Pass Gallery Selector */}
        <div className="bg-[#282828] border border-[#383838] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#383838] pb-3">
            <h3 className="font-semibold text-white text-sm">Select Active Viewport Compositing Pass</h3>
            <span className="text-xs text-neutral-400">Click pass to inspect in 3D Viewport</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {passes.map((p) => {
              const isActive = shading === p.shading;
              return (
                <div
                  key={p.id}
                  onClick={() => setShading(p.shading)}
                  className={`p-3.5 rounded-lg border text-left cursor-pointer transition flex flex-col justify-between ${
                    isActive
                      ? 'border-[#e87d0d] bg-[#332b24] shadow-md'
                      : 'border-[#383838] bg-[#222] hover:bg-[#2a2a2a]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className={`font-semibold text-xs ${p.color}`}>{p.title}</span>
                      {isActive && (
                        <span className="px-1.5 py-0.5 bg-[#e87d0d] text-white rounded text-[9px] font-bold uppercase">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-400 leading-relaxed">{p.desc}</p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#333] flex items-center justify-between">
                    <span className="text-[10px] text-neutral-500 font-mono capitalize">
                      {p.id} Mode
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onExportPass(p.id);
                      }}
                      className="text-[10px] text-neutral-300 hover:text-white flex items-center space-x-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Post-Processing Grading & Lighting Nodes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Color & Contrast Grading */}
          <div className="bg-[#282828] border border-[#383838] rounded-xl p-5 space-y-4 text-xs">
            <div className="flex items-center space-x-2 border-b border-[#383838] pb-2">
              <Contrast className="w-4 h-4 text-amber-400" />
              <h4 className="font-semibold text-white">Color Balance &amp; Exposure Grade</h4>
            </div>

            {/* Exposure */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-neutral-300">Exposure (EV)</span>
                <span className="font-mono text-white">{compositing.exposure.toFixed(2)} EV</span>
              </div>
              <input
                type="range"
                min="-1.5"
                max="1.5"
                step="0.05"
                value={compositing.exposure}
                onChange={(e) =>
                  setCompositing(
                    { ...compositing, exposure: parseFloat(e.target.value) },
                    'Compositing: Exposure EV',
                    false
                  )
                }
                className="w-full accent-[#e87d0d] cursor-pointer"
              />
            </div>

            {/* Contrast */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-neutral-300">Contrast Curve</span>
                <span className="font-mono text-white">{compositing.contrast.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.7"
                max="1.6"
                step="0.05"
                value={compositing.contrast}
                onChange={(e) =>
                  setCompositing(
                    { ...compositing, contrast: parseFloat(e.target.value) },
                    'Compositing: Contrast Curve',
                    false
                  )
                }
                className="w-full accent-[#e87d0d] cursor-pointer"
              />
            </div>

            {/* Color Grade Preset */}
            <div className="space-y-1.5 pt-2">
              <span className="text-neutral-300 block">Look-Up Table (LUT) Profile</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(['neutral', 'warm_filmic', 'cool_tech', 'cyberpunk', 'monochrome'] as const).map(
                  (lut) => (
                    <button
                      key={lut}
                      onClick={() =>
                        setCompositing(
                          { ...compositing, colorGrade: lut },
                          `Compositing LUT: ${lut.replace('_', ' ')}`,
                          true
                        )
                      }
                      className={`py-1.5 px-2 rounded border capitalize text-[11px] ${
                        compositing.colorGrade === lut
                          ? 'border-[#e87d0d] bg-[#3a2f24] text-white font-medium'
                          : 'border-[#383838] bg-[#222] text-neutral-400 hover:text-white'
                      }`}
                    >
                      {lut.replace('_', ' ')}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          {/* 3-Point Lighting Studio Balance */}
          <div className="bg-[#282828] border border-[#383838] rounded-xl p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between border-b border-[#383838] pb-2 gap-2.5">
              <div className="flex items-center space-x-2">
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                <h4 className="font-semibold text-white">3-Point Studio Lighting Rig</h4>
              </div>

              <div className="flex items-center space-x-2">
                <label htmlFor="lighting-preset-select" className="text-[11px] text-neutral-400">
                  Preset:
                </label>
                <select
                  id="lighting-preset-select"
                  aria-label="Lighting Preset"
                  value={compositing.lightingPreset}
                  onChange={(e) => {
                    const selected = e.target.value as LightingPreset;
                    if (selected === 'custom') return;
                    const presetValues = LIGHTING_PRESETS[selected];
                    setCompositing(
                      {
                        ...compositing,
                        lightingPreset: selected,
                        keyLightMultiplier: presetValues.keyLightMultiplier,
                        rimLightMultiplier: presetValues.rimLightMultiplier,
                        ambientFillMultiplier: presetValues.ambientFillMultiplier,
                      },
                      `Lighting Preset: ${presetValues.label}`,
                      true
                    );
                  }}
                  className="bg-[#1c1c1c] border border-[#3e3e3e] hover:border-[#e87d0d] text-white rounded px-2.5 py-1 text-xs font-medium focus:outline-none focus:border-[#e87d0d] cursor-pointer"
                >
                  <option value="studio_softbox">Studio Softbox</option>
                  <option value="dramatic_rim">Dramatic Rim</option>
                  <option value="natural_daylight">Natural Daylight</option>
                  {compositing.lightingPreset === 'custom' && (
                    <option value="custom" disabled>
                      Custom (Manual)
                    </option>
                  )}
                </select>
              </div>
            </div>

            {/* Environment HDRI Selector */}
            <div className="bg-[#222] border border-[#363636] rounded-lg p-3 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="environment-hdri-select"
                  className="flex items-center space-x-1.5 text-neutral-200 font-medium"
                >
                  <Globe className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Environment HDRI</span>
                </label>

                <select
                  id="environment-hdri-select"
                  aria-label="Environment HDRI"
                  value={compositing.environmentHdri}
                  onChange={(e) => {
                    const selected = e.target.value as EnvironmentHdriPreset;
                    const opt = ENVIRONMENT_HDRI_OPTIONS.find((o) => o.id === selected);
                    setCompositing(
                      {
                        ...compositing,
                        environmentHdri: selected,
                      },
                      `Environment HDRI: ${opt?.label || selected}`,
                      true
                    );
                  }}
                  className="bg-[#1c1c1c] border border-[#3e3e3e] hover:border-[#e87d0d] text-white rounded px-2.5 py-1 text-xs font-medium focus:outline-none focus:border-[#e87d0d] cursor-pointer"
                >
                  {ENVIRONMENT_HDRI_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[11px] text-neutral-400">
                {
                  ENVIRONMENT_HDRI_OPTIONS.find((o) => o.id === compositing.environmentHdri)
                    ?.description
                }
              </p>
            </div>

            {/* Key Light */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-neutral-300">Key Warm Light Intensity</span>
                <span className="font-mono text-white">
                  {compositing.keyLightMultiplier.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min="0.2"
                max="2.5"
                step="0.05"
                value={compositing.keyLightMultiplier}
                onChange={(e) =>
                  setCompositing(
                    {
                      ...compositing,
                      lightingPreset: 'custom',
                      keyLightMultiplier: parseFloat(e.target.value),
                    },
                    'Compositing: Key Light Intensity',
                    false
                  )
                }
                className="w-full accent-[#e87d0d] cursor-pointer"
              />
            </div>

            {/* Rim Light */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-neutral-300">Rim Cool Light Silhouette</span>
                <span className="font-mono text-white">
                  {compositing.rimLightMultiplier.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min="0.2"
                max="2.5"
                step="0.05"
                value={compositing.rimLightMultiplier}
                onChange={(e) =>
                  setCompositing(
                    {
                      ...compositing,
                      lightingPreset: 'custom',
                      rimLightMultiplier: parseFloat(e.target.value),
                    },
                    'Compositing: Rim Light Silhouette',
                    false
                  )
                }
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* Ambient Fill */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-neutral-300">Ambient Studio Fill Light</span>
                <span className="font-mono text-white">
                  {compositing.ambientFillMultiplier.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min="0.2"
                max="2.0"
                step="0.05"
                value={compositing.ambientFillMultiplier}
                onChange={(e) =>
                  setCompositing(
                    {
                      ...compositing,
                      lightingPreset: 'custom',
                      ambientFillMultiplier: parseFloat(e.target.value),
                    },
                    'Compositing: Ambient Fill Light',
                    false
                  )
                }
                className="w-full accent-purple-400 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
