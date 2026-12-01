import React from 'react';
import { PrintAuditResult, EditorMode, RulerMeasurement } from '../types';
import { Ruler, X } from 'lucide-react';

interface BlenderStatusBarProps {
  vertexCount: number;
  triangleCount: number;
  audit: PrintAuditResult | null;
  editorMode: EditorMode;
  statusMessage?: string;
  rulerMeasurement?: RulerMeasurement;
  rulerEnabled?: boolean;
  onClearRuler?: () => void;
}

export const BlenderStatusBar: React.FC<BlenderStatusBarProps> = ({
  vertexCount,
  triangleCount,
  audit,
  editorMode,
  statusMessage,
  rulerMeasurement,
  rulerEnabled,
  onClearRuler,
}) => {
  const hasDistance =
    rulerMeasurement?.distanceMm !== null && rulerMeasurement?.distanceMm !== undefined;

  return (
    <footer className="w-full bg-[#181818] border-t border-[#2e2e2e] px-2 sm:px-3 py-1 flex items-center justify-between gap-2 text-[11px] font-mono text-neutral-400 select-none z-30 shrink-0">
      {/* Left: Mode & Notification Toast */}
      <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
        <div className="flex items-center space-x-1 text-white font-sans font-medium shrink-0">
          <span className="w-2 h-2 rounded-full bg-[#e87d0d]" />
          <span className="capitalize">{editorMode.replace('_', ' ')}</span>
        </div>

        <span className="text-neutral-600 hidden sm:inline">|</span>

        {statusMessage ? (
          <span className="text-[#e87d0d] truncate">{statusMessage}</span>
        ) : (
          <span className="text-neutral-500 truncate hidden sm:inline">
            {audit?.isManifold
              ? 'Topology: 100% Watertight Manifold Solid (Ready for 3D Print / Compositing)'
              : 'Topology Audit Active'}
          </span>
        )}
      </div>

      {/* Right: Ruler Readout + Blender Stats (Verts, Faces, Memory, Units) */}
      <div className="flex items-center space-x-2 sm:space-x-3 text-neutral-400 shrink-0">
        {(hasDistance || (rulerEnabled && rulerMeasurement?.pointA)) && (
          <>
            <div
              className="flex items-center space-x-1 sm:space-x-1.5 bg-[#1a2c35] border border-cyan-500/50 text-cyan-300 px-1.5 sm:px-2 py-0.5 rounded"
              title={
                rulerMeasurement?.deltaMm
                  ? `ΔX: ${rulerMeasurement.deltaMm.x.toFixed(2)} mm · ΔY: ${rulerMeasurement.deltaMm.y.toFixed(2)} mm · ΔZ: ${rulerMeasurement.deltaMm.z.toFixed(2)} mm`
                  : '3D Ruler Measurement'
              }
            >
              <Ruler className="w-3 h-3 text-cyan-400 shrink-0" />
              {hasDistance ? (
                <span>
                  <span className="hidden sm:inline">Dist: </span>
                  <strong className="text-white">
                    {rulerMeasurement!.distanceMm!.toFixed(2)} mm
                  </strong>
                  {rulerMeasurement?.deltaMm && (
                    <span className="hidden lg:inline text-cyan-400/80 ml-1.5">
                      (ΔX {rulerMeasurement.deltaMm.x.toFixed(1)} · ΔY{' '}
                      {rulerMeasurement.deltaMm.y.toFixed(1)} · ΔZ{' '}
                      {rulerMeasurement.deltaMm.z.toFixed(1)})
                    </span>
                  )}
                </span>
              ) : (
                <span>
                  <span className="sm:hidden">Pt A set</span>
                  <span className="hidden sm:inline">Ruler: Point A set (click Point B)</span>
                </span>
              )}
              {onClearRuler && (
                <button
                  type="button"
                  onClick={onClearRuler}
                  className="text-cyan-400 hover:text-white ml-1"
                  title="Clear Ruler Measurement"
                  aria-label="Clear Ruler Measurement"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <span className="text-neutral-600 hidden sm:inline">|</span>
          </>
        )}

        <span className="hidden sm:inline">
          Verts: <span className="text-white">{vertexCount.toLocaleString()}</span>
        </span>
        <span className="hidden sm:inline">
          Tris: <span className="text-white">{triangleCount.toLocaleString()}</span>
        </span>
        <span className="text-neutral-600 hidden sm:inline">|</span>
        <span>
          Vol:{' '}
          <span className="text-cyan-400">
            {audit ? `${(audit.volumeMm3 / 1000).toFixed(1)} cm³` : '--'}
          </span>
        </span>
        <span className="text-neutral-600 hidden sm:inline">|</span>
        <span className="text-[#e87d0d] hidden sm:inline">Scale: 1.0 mm</span>
        <span className="text-neutral-600 hidden md:inline">|</span>
        <span className="text-neutral-500 hidden md:inline">Blender AI 4.2 LTS</span>
      </div>
    </footer>
  );
};
