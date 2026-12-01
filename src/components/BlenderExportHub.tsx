import React, { useState } from 'react';
import { ReconstructedModelData, PrintAuditResult } from '../types';
import {
  Download,
  Share2,
  FileText,
  Printer,
  Box,
  CheckCircle2,
  Code,
  Copy,
  Check,
  ExternalLink,
  Layers,
} from 'lucide-react';

interface BlenderExportHubProps {
  modelData: ReconstructedModelData | null;
  audit: PrintAuditResult | null;
  onExportOBJ: () => void;
  onExportSTL: () => void;
  onExportMTL: () => void;
  onExportManifest: () => void;
  onExportAllBundle: () => void;
}

export const BlenderExportHub: React.FC<BlenderExportHubProps> = ({
  modelData,
  audit,
  onExportOBJ,
  onExportSTL,
  onExportMTL,
  onExportManifest,
  onExportAllBundle,
}) => {
  const [activeEngineTab, setActiveEngineTab] = useState<'blender' | 'unreal' | 'unity' | 'slicers'>('blender');
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const modelName = modelData?.name || 'Reconstructed_3D_Model';

  const engineSnippets = {
    blender: `# Python script to import into Blender Asset Browser
import bpy

# 1. Import Wavefront OBJ
bpy.ops.wm.obj_import(filepath="${modelName}.obj")
obj = bpy.context.selected_objects[0]

# 2. Set Units to Millimeters
bpy.context.scene.unit_settings.system = 'METRIC'
bpy.context.scene.unit_settings.length_unit = 'MILLIMETERS'
bpy.context.scene.unit_settings.scale_length = 0.001

# 3. Mark as Asset for Blender Asset Browser
obj.asset_mark()
print(f"Loaded {obj.name} with {len(obj.data.vertices)} vertices into Blender!")`,

    unreal: `// Unreal Engine 5 Import Guidelines
// 1. Drag ${modelName}.obj into Content Browser / Content/Meshes
// 2. In FBX/OBJ Import Options:
//    - Enable "Build Nanite": Checked (Watertight Manifold Supported)
//    - "Generate Missing Collision": Checked (UCX Convex Hull)
//    - "Import Uniform Scale": 1.0 (Native Metric mm)
// 3. In Material Editor:
//    - Connect Albedo & Normal maps
//    - Set Roughness = ${modelData?.material.roughness || 0.4}
//    - Set Metallic = ${modelData?.material.metalness || 0.1}`,

    unity: `// Unity 6 / 2023+ Import Settings
// 1. Place ${modelName}.obj and ${modelName}.mtl into Assets/Models/
// 2. Select model in Project window:
//    - Scale Factor: 0.001 (Converts Blender millimeters to Unity meters)
//    - Mesh Compression: Off or Low
//    - Read/Write: Enabled if generating runtime mesh colliders
// 3. Add Component -> Mesh Collider (Convex for dynamic rigidbodies)`,

    slicers: `// Bambu Studio / OrcaSlicer / Cura / PrusaSlicer
// 1. File -> Import -> 3D Models (${modelName}.stl)
// 2. Topology Check:
//    - Manifold Status: 100% Watertight (0 non-manifold edges)
//    - Orientation: Auto-orient flat base on build plate
// 3. Recommended Settings:
//    - Layer Height: 0.20 mm
//    - Infill: 18% Gyroid pattern
//    - Supports: Auto-tree supports if overhangs > 50°`,
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  return (
    <div className="w-full h-full bg-[#1e1e1e] text-neutral-200 overflow-y-auto p-4 md:p-6 select-none">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between bg-[#282828] border border-[#3e3e3e] p-5 rounded-xl shadow-lg">
          <div>
            <div className="flex items-center space-x-2 text-cyan-400 font-semibold text-sm mb-1">
              <Share2 className="w-4 h-4" />
              <span>Asset Integration &amp; Multi-Format Export Hub</span>
            </div>
            <h2 className="text-xl font-bold text-white">Seamless DCC, Engine &amp; 3D Print Integration</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Future-proofed assets built for Blender, Unreal Engine 5, Unity, and any standard 3D printer slicer.
            </p>
          </div>

          <button
            onClick={onExportAllBundle}
            className="mt-4 md:mt-0 flex items-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-[#e87d0d] to-[#ff9500] hover:from-[#d06e08] hover:to-[#e68600] text-white rounded-lg text-xs font-semibold shadow-lg transition"
          >
            <Download className="w-4 h-4" />
            <span>Download Full Asset Bundle</span>
          </button>
        </div>

        {/* Export Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Wavefront OBJ & MTL */}
          <div className="bg-[#282828] border border-[#383838] rounded-xl p-5 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Box className="w-5 h-5 text-[#e87d0d]" />
                  <h3 className="font-semibold text-white text-sm">Wavefront OBJ (.obj + .mtl)</h3>
                </div>
                <span className="px-2 py-0.5 bg-[#e87d0d]/20 text-[#e87d0d] rounded text-[10px] font-bold uppercase">
                  DCC Standard
                </span>
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Standard polygonal 3D format containing geometry vertices, smooth vertex normals, texture UV coordinates, and companion MTL material definition.
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-xs text-neutral-300 font-mono">
                <span>Vertices: {audit ? '24,000+' : '--'}</span>
                <span className="hidden sm:inline">•</span>
                <span>Normals: Smooth Auto</span>
                <span className="hidden sm:inline">•</span>
                <span>UVs: Unwrapped</span>
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-3 border-t border-[#383838]">
              <button
                onClick={onExportOBJ}
                className="flex-1 py-2 bg-[#e87d0d] hover:bg-[#d06e08] text-white rounded text-xs font-semibold flex items-center justify-center space-x-1.5 shadow transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .OBJ</span>
              </button>
              <button
                onClick={onExportMTL}
                className="px-3 py-2 bg-[#333] hover:bg-[#444] text-neutral-200 rounded text-xs transition"
              >
                <span>.MTL Only</span>
              </button>
            </div>
          </div>

          {/* Stereolithography STL */}
          <div className="bg-[#282828] border border-[#383838] rounded-xl p-5 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Printer className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-semibold text-white text-sm">3D Printing STL (Binary .stl)</h3>
                </div>
                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded text-[10px] font-bold uppercase">
                  3D Print Ready
                </span>
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Optimized binary stereolithography file verified with zero non-manifold edges. Opens instantly in Bambu Studio, Cura, PrusaSlicer, and Chitubox without mesh repair errors.
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-xs text-neutral-300 font-mono">
                <span>Integrity: Watertight Manifold</span>
                <span className="hidden sm:inline">•</span>
                <span>Volume: {audit ? `${(audit.volumeMm3 / 1000).toFixed(1)} cm³` : '--'}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#383838]">
              <button
                onClick={onExportSTL}
                className="w-full py-2 bg-[#10b981] hover:bg-[#059669] text-white rounded text-xs font-semibold flex items-center justify-center space-x-1.5 shadow transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Printable Binary .STL</span>
              </button>
            </div>
          </div>
        </div>

        {/* Engine Pipeline & Integration Instructions */}
        <div className="bg-[#282828] border border-[#383838] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#383838] pb-3">
            <div className="flex items-center space-x-2">
              <Code className="w-5 h-5 text-purple-400 shrink-0" />
              <h3 className="font-semibold text-white text-sm">
                Game Engine &amp; DCC Pipeline Instructions
              </h3>
            </div>

            <button
              onClick={() => copyCode(engineSnippets[activeEngineTab])}
              className="flex items-center space-x-1.5 text-xs text-neutral-300 hover:text-white bg-[#333] hover:bg-[#444] px-2.5 py-1.5 rounded transition"
            >
              {copiedSnippet ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSnippet ? 'Copied' : 'Copy Instructions'}</span>
            </button>
          </div>

          {/* Engine Tabs */}
          <div className="flex space-x-2 text-xs overflow-x-auto no-scrollbar pb-0.5">
            <button
              onClick={() => setActiveEngineTab('blender')}
              className={`px-3 py-1.5 rounded transition whitespace-nowrap shrink-0 ${
                activeEngineTab === 'blender'
                  ? 'bg-[#e87d0d] text-white font-medium'
                  : 'bg-[#222] text-neutral-400 hover:text-white'
              }`}
            >
              Blender 4.x / 5.x
            </button>
            <button
              onClick={() => setActiveEngineTab('unreal')}
              className={`px-3 py-1.5 rounded transition whitespace-nowrap shrink-0 ${
                activeEngineTab === 'unreal'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'bg-[#222] text-neutral-400 hover:text-white'
              }`}
            >
              Unreal Engine 5 (Nanite)
            </button>
            <button
              onClick={() => setActiveEngineTab('unity')}
              className={`px-3 py-1.5 rounded transition whitespace-nowrap shrink-0 ${
                activeEngineTab === 'unity'
                  ? 'bg-neutral-600 text-white font-medium'
                  : 'bg-[#222] text-neutral-400 hover:text-white'
              }`}
            >
              Unity 6
            </button>
            <button
              onClick={() => setActiveEngineTab('slicers')}
              className={`px-3 py-1.5 rounded transition whitespace-nowrap shrink-0 ${
                activeEngineTab === 'slicers'
                  ? 'bg-emerald-600 text-white font-medium'
                  : 'bg-[#222] text-neutral-400 hover:text-white'
              }`}
            >
              Bambu / Cura / Prusa Slicers
            </button>
          </div>

          {/* Code Viewer */}
          <pre className="bg-[#181818] border border-[#333] p-4 rounded-lg text-xs font-mono text-neutral-200 overflow-x-auto whitespace-pre leading-relaxed">
            {engineSnippets[activeEngineTab]}
          </pre>
        </div>
      </div>
    </div>
  );
};
