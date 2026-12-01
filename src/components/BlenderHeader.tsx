import React, { useState } from 'react';
import { WorkspaceTab, EditorMode } from '../types';
import {
  Download,
  Image as ImageIcon,
  Sparkles,
  Printer,
  Sliders,
  Share2,
  Box,
  Layers,
  Undo2,
  Redo2,
  Menu,
  X,
} from 'lucide-react';

interface BlenderHeaderProps {
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  editorMode: EditorMode;
  setEditorMode: (mode: EditorMode) => void;
  onOpenPhotoLab: () => void;
  onExportOBJ: () => void;
  onExportSTL: () => void;
  onExportMTL: () => void;
  onResetScene: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  undoLabel: string | null;
  redoLabel: string | null;
}

export const BlenderHeader: React.FC<BlenderHeaderProps> = ({
  activeTab,
  setActiveTab,
  editorMode,
  setEditorMode,
  onOpenPhotoLab,
  onExportOBJ,
  onExportSTL,
  onExportMTL,
  onResetScene,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  undoLabel,
  redoLabel,
}) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const toggleMenu = (menuName: string) => {
    setActiveMenu(activeMenu === menuName ? null : menuName);
  };

  const closeMenu = () => setActiveMenu(null);

  return (
    <header className="w-full bg-[#1e1e1e] border-b border-[#323232] text-xs text-neutral-300 select-none z-40 shrink-0">
      {/* Top Application Bar: Logo, File Menus, Scene Info, Quick Exports */}
      <div className="flex items-center justify-between gap-2 px-2 sm:px-3 py-1.5 border-b border-[#2a2a2a]">
        <div className="flex items-center space-x-2 md:space-x-4 min-w-0">
          {/* Mobile Consolidated Menu Button (< md) */}
          <div className="relative md:hidden">
            <button
              type="button"
              onClick={() => toggleMenu('mobile')}
              aria-label="Open App Menu"
              className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded border transition ${
                activeMenu === 'mobile'
                  ? 'bg-[#3e3e3e] border-[#e87d0d] text-white'
                  : 'bg-[#282828] border-[#3e3e3e] text-neutral-200 hover:bg-[#323232]'
              }`}
            >
              {activeMenu === 'mobile' ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            {activeMenu === 'mobile' && (
              <>
                <div className="fixed inset-0 z-40 bg-black/40" onClick={closeMenu} />
                <div className="absolute left-0 mt-1.5 w-64 max-w-[85vw] bg-[#282828] border border-[#3e3e3e] shadow-2xl rounded-lg py-1.5 z-50 text-neutral-200">
                  <div className="px-3 py-1.5 border-b border-[#3a3a3a]">
                    <label className="text-[10px] uppercase tracking-wider text-neutral-400 block mb-1">
                      Editor Mode
                    </label>
                    <select
                      value={editorMode}
                      onChange={(e) => {
                        setEditorMode(e.target.value as EditorMode);
                        closeMenu();
                      }}
                      className="w-full bg-[#1e1e1e] border border-[#444] rounded px-2 py-1.5 text-white font-medium focus:outline-none"
                    >
                      <option value="object">Object Mode</option>
                      <option value="edit">Edit Mesh Mode</option>
                      <option value="sculpt">Sculpt Mode</option>
                      <option value="print_audit">Print Audit Mode</option>
                    </select>
                  </div>

                  <button
                    onClick={() => {
                      onOpenPhotoLab();
                      closeMenu();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#e87d0d] hover:text-white flex items-center justify-between"
                  >
                    <span>Import 2D Photo...</span>
                    <ImageIcon className="w-3.5 h-3.5 text-blue-400" />
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('modifiers');
                      closeMenu();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#e87d0d] hover:text-white"
                  >
                    Edit Modifier Stack
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('printing');
                      closeMenu();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#e87d0d] hover:text-white"
                  >
                    3D Print Toolbox
                  </button>
                  <div className="h-px bg-[#3e3e3e] my-1" />
                  <button
                    onClick={() => {
                      onExportOBJ();
                      closeMenu();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#e87d0d] hover:text-white flex items-center justify-between"
                  >
                    <span>Export Wavefront (.obj)</span>
                    <span className="text-[10px] text-neutral-400">OBJ</span>
                  </button>
                  <button
                    onClick={() => {
                      onExportSTL();
                      closeMenu();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#e87d0d] hover:text-white flex items-center justify-between"
                  >
                    <span>Export 3D Print (.stl)</span>
                    <span className="text-[10px] text-neutral-400">STL</span>
                  </button>
                  <button
                    onClick={() => {
                      onExportMTL();
                      closeMenu();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#e87d0d] hover:text-white flex items-center justify-between"
                  >
                    <span>Export Material (.mtl)</span>
                    <span className="text-[10px] text-neutral-400">MTL</span>
                  </button>
                  <div className="h-px bg-[#3e3e3e] my-1" />
                  <button
                    onClick={() => {
                      onResetScene();
                      closeMenu();
                    }}
                    className="w-full text-left px-3 py-2 text-rose-300 hover:bg-red-600 hover:text-white"
                  >
                    Reset Viewport Scene
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Blender Stylized Brand Icon */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 min-w-0">
            <svg
              className="w-5 h-5 text-[#e87d0d] shrink-0"
              viewBox="0 0 100 100"
              fill="currentColor"
            >
              <circle cx="50" cy="50" r="22" fill="#e87d0d" />
              <circle cx="50" cy="50" r="10" fill="#2563eb" />
              <path
                d="M 50 15 L 50 28 M 50 72 L 50 85 M 15 50 L 28 50 M 72 50 L 85 50"
                stroke="#e87d0d"
                strokeWidth="8"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-bold text-white tracking-wide text-xs sm:text-sm flex items-center space-x-1 truncate">
              <span>Blender</span>
              <span className="text-[#e87d0d] hidden sm:inline">AI Studio</span>
              <span className="text-[#e87d0d] sm:hidden">AI</span>
            </span>
          </div>

          {/* Desktop Dropdown Menus: File, Edit, 3D Print */}
          <nav className="hidden md:flex items-center space-x-1 relative">
            {/* File Menu */}
            <div className="relative">
              <button
                onClick={() => toggleMenu('file')}
                className={`px-2 py-0.5 rounded transition ${
                  activeMenu === 'file' ? 'bg-[#3e3e3e] text-white' : 'hover:bg-[#2c2c2c]'
                }`}
              >
                File
              </button>
              {activeMenu === 'file' && (
                <div
                  className="absolute left-0 mt-1 w-52 bg-[#282828] border border-[#3e3e3e] shadow-2xl rounded py-1 z-50 text-neutral-200"
                  onClick={closeMenu}
                >
                  <button
                    onClick={onOpenPhotoLab}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#e87d0d] hover:text-white flex items-center justify-between"
                  >
                    <span>Import 2D Photo...</span>
                    <span className="text-[10px] text-neutral-400">Ctrl+O</span>
                  </button>
                  <div className="h-px bg-[#3e3e3e] my-1" />
                  <button
                    onClick={onExportOBJ}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#e87d0d] hover:text-white flex items-center justify-between"
                  >
                    <span>Export Wavefront (.obj)</span>
                    <span className="text-[10px] text-neutral-400">OBJ</span>
                  </button>
                  <button
                    onClick={onExportSTL}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#e87d0d] hover:text-white flex items-center justify-between"
                  >
                    <span>Export 3D Print (.stl)</span>
                    <span className="text-[10px] text-neutral-400">STL</span>
                  </button>
                  <button
                    onClick={onExportMTL}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#e87d0d] hover:text-white flex items-center justify-between"
                  >
                    <span>Export Material (.mtl)</span>
                    <span className="text-[10px] text-neutral-400">MTL</span>
                  </button>
                  <div className="h-px bg-[#3e3e3e] my-1" />
                  <button
                    onClick={onResetScene}
                    className="w-full text-left px-3 py-1.5 hover:bg-red-600 hover:text-white"
                  >
                    Reset Viewport Scene
                  </button>
                </div>
              )}
            </div>

            {/* Edit Menu */}
            <div className="relative">
              <button
                onClick={() => toggleMenu('edit')}
                className={`px-2 py-0.5 rounded transition ${
                  activeMenu === 'edit' ? 'bg-[#3e3e3e] text-white' : 'hover:bg-[#2c2c2c]'
                }`}
              >
                Edit
              </button>
              {activeMenu === 'edit' && (
                <div
                  className="absolute left-0 mt-1 w-64 bg-[#282828] border border-[#3e3e3e] shadow-2xl rounded py-1 z-50 text-neutral-200"
                  onClick={closeMenu}
                >
                  <button
                    onClick={onUndo}
                    disabled={!canUndo}
                    className={`w-full text-left px-3 py-1.5 flex items-center justify-between ${
                      canUndo
                        ? 'hover:bg-[#e87d0d] hover:text-white'
                        : 'text-neutral-500 cursor-not-allowed'
                    }`}
                  >
                    <span className="truncate pr-2">
                      Undo{undoLabel ? `: ${undoLabel}` : ''}
                    </span>
                    <span className="text-[10px] text-neutral-400 shrink-0">Ctrl+Z</span>
                  </button>
                  <button
                    onClick={onRedo}
                    disabled={!canRedo}
                    className={`w-full text-left px-3 py-1.5 flex items-center justify-between ${
                      canRedo
                        ? 'hover:bg-[#e87d0d] hover:text-white'
                        : 'text-neutral-500 cursor-not-allowed'
                    }`}
                  >
                    <span className="truncate pr-2">
                      Redo{redoLabel ? `: ${redoLabel}` : ''}
                    </span>
                    <span className="text-[10px] text-neutral-400 shrink-0">Ctrl+Y</span>
                  </button>
                  <div className="h-px bg-[#3e3e3e] my-1" />
                  <button
                    onClick={() => setActiveTab('modifiers')}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#e87d0d] hover:text-white"
                  >
                    Edit Modifier Stack
                  </button>
                  <button
                    onClick={() => setActiveTab('reconstruction')}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#e87d0d] hover:text-white"
                  >
                    Reconstruction Settings
                  </button>
                </div>
              )}
            </div>

            {/* 3D Print Menu */}
            <div className="relative">
              <button
                onClick={() => toggleMenu('print')}
                className={`px-2 py-0.5 rounded transition ${
                  activeMenu === 'print' ? 'bg-[#3e3e3e] text-white' : 'hover:bg-[#2c2c2c]'
                }`}
              >
                3D Print
              </button>
              {activeMenu === 'print' && (
                <div
                  className="absolute left-0 mt-1 w-52 bg-[#282828] border border-[#3e3e3e] shadow-2xl rounded py-1 z-50 text-neutral-200"
                  onClick={closeMenu}
                >
                  <button
                    onClick={() => setActiveTab('printing')}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#e87d0d] hover:text-white"
                  >
                    Open 3D Print Toolbox
                  </button>
                  <button
                    onClick={onExportSTL}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#e87d0d] hover:text-white"
                  >
                    Export Sliced Model (.stl)
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
          {/* Command History Undo / Redo */}
          <div className="flex items-center bg-[#282828] border border-[#3e3e3e] rounded overflow-hidden">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              title={canUndo ? `Undo: ${undoLabel} (Ctrl+Z)` : 'Nothing to Undo (Ctrl+Z)'}
              aria-label="Undo"
              className={`min-w-[34px] min-h-[34px] sm:min-w-0 sm:min-h-0 px-2 py-1 flex items-center justify-center space-x-1 transition border-r border-[#3e3e3e] ${
                canUndo
                  ? 'text-neutral-200 hover:bg-[#383838] hover:text-white'
                  : 'text-neutral-600 cursor-not-allowed'
              }`}
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Undo</span>
            </button>
            <button
              onClick={onRedo}
              disabled={!canRedo}
              title={canRedo ? `Redo: ${redoLabel} (Ctrl+Shift+Z)` : 'Nothing to Redo (Ctrl+Shift+Z)'}
              aria-label="Redo"
              className={`min-w-[34px] min-h-[34px] sm:min-w-0 sm:min-h-0 px-2 py-1 flex items-center justify-center space-x-1 transition ${
                canRedo
                  ? 'text-neutral-200 hover:bg-[#383838] hover:text-white'
                  : 'text-neutral-600 cursor-not-allowed'
              }`}
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Redo</span>
            </button>
          </div>

          {/* Desktop Mode Selector */}
          <div className="hidden lg:flex items-center space-x-1 bg-[#282828] border border-[#3e3e3e] px-2 py-0.5 rounded text-xs">
            <span className="text-neutral-400">Mode:</span>
            <select
              value={editorMode}
              onChange={(e) => setEditorMode(e.target.value as EditorMode)}
              className="bg-transparent text-white font-medium focus:outline-none cursor-pointer"
            >
              <option value="object" className="bg-[#282828]">Object Mode</option>
              <option value="edit" className="bg-[#282828]">Edit Mesh Mode</option>
              <option value="sculpt" className="bg-[#282828]">Sculpt Mode</option>
              <option value="print_audit" className="bg-[#282828]">Print Audit Mode</option>
            </select>
          </div>

          <button
            onClick={onOpenPhotoLab}
            className="min-h-[34px] sm:min-h-0 flex items-center space-x-1 bg-[#2563eb] hover:bg-[#1d4ed8] text-white px-2 sm:px-2.5 py-1 rounded transition shadow font-medium"
            title="AI Photo Lab"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Generate from Photo</span>
            <span className="md:hidden">Photo</span>
          </button>

          <button
            onClick={onExportOBJ}
            className="min-h-[34px] sm:min-h-0 flex items-center space-x-1 bg-[#e87d0d] hover:bg-[#d06e08] text-white px-2 py-1 rounded transition shadow font-medium"
            title="Download Wavefront OBJ + MTL"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>OBJ</span>
          </button>

          <button
            onClick={onExportSTL}
            className="min-h-[34px] sm:min-h-0 flex items-center space-x-1 bg-[#10b981] hover:bg-[#059669] text-white px-2 py-1 rounded transition shadow font-medium"
            title="Download 3D Print Binary STL"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span>STL</span>
          </button>
        </div>
      </div>

      {/* Workspace Navigation Tabs (Blender style) */}
      <div className="flex items-center px-2 py-1 bg-[#232323] overflow-x-auto no-scrollbar space-x-1">
        <button
          onClick={() => setActiveTab('viewport')}
          className={`px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-t text-xs font-medium transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'viewport'
              ? 'bg-[#323232] text-white border-b-2 border-[#e87d0d]'
              : 'text-neutral-400 hover:text-white hover:bg-[#2a2a2a]'
          }`}
        >
          <Box className="w-3.5 h-3.5 text-[#e87d0d]" />
          <span className="sm:hidden">3D View</span>
          <span className="hidden sm:inline">3D Viewport</span>
        </button>

        <button
          onClick={() => setActiveTab('reconstruction')}
          className={`px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-t text-xs font-medium transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'reconstruction'
              ? 'bg-[#323232] text-white border-b-2 border-[#e87d0d]'
              : 'text-neutral-400 hover:text-white hover:bg-[#2a2a2a]'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5 text-blue-400" />
          <span className="sm:hidden">Photo Lab</span>
          <span className="hidden sm:inline">AI Photo Lab &amp; Depth</span>
        </button>

        <button
          onClick={() => setActiveTab('modifiers')}
          className={`px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-t text-xs font-medium transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'modifiers'
              ? 'bg-[#323232] text-white border-b-2 border-[#e87d0d]'
              : 'text-neutral-400 hover:text-white hover:bg-[#2a2a2a]'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-purple-400" />
          <span className="sm:hidden">Modifiers</span>
          <span className="hidden sm:inline">Modifiers &amp; Geometry</span>
        </button>

        <button
          onClick={() => setActiveTab('printing')}
          className={`px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-t text-xs font-medium transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'printing'
              ? 'bg-[#323232] text-white border-b-2 border-[#e87d0d]'
              : 'text-neutral-400 hover:text-white hover:bg-[#2a2a2a]'
          }`}
        >
          <Printer className="w-3.5 h-3.5 text-emerald-400" />
          <span className="sm:hidden">3D Print</span>
          <span className="hidden sm:inline">3D Print Slicer &amp; Audit</span>
        </button>

        <button
          onClick={() => setActiveTab('compositing')}
          className={`px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-t text-xs font-medium transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'compositing'
              ? 'bg-[#323232] text-white border-b-2 border-[#e87d0d]'
              : 'text-neutral-400 hover:text-white hover:bg-[#2a2a2a]'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-amber-400" />
          <span className="sm:hidden">Composite</span>
          <span className="hidden sm:inline">Compositing &amp; Multi-Pass</span>
        </button>

        <button
          onClick={() => setActiveTab('export')}
          className={`px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-t text-xs font-medium transition flex items-center space-x-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'export'
              ? 'bg-[#323232] text-white border-b-2 border-[#e87d0d]'
              : 'text-neutral-400 hover:text-white hover:bg-[#2a2a2a]'
          }`}
        >
          <Share2 className="w-3.5 h-3.5 text-cyan-400" />
          <span className="sm:hidden">Export</span>
          <span className="hidden sm:inline">Asset Integration Hub</span>
        </button>
      </div>
    </header>
  );
};

