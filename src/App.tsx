import React, { useState, useEffect, useCallback, useRef } from 'react';
import * as THREE from 'three';
import {
  WorkspaceTab,
  EditorMode,
  ViewportShading,
  MatCapType,
  ReconstructedModelData,
  PrintAuditResult,
  PrinterBedConfig,
  SlicerState,
  VertexPaintState,
  RulerPoint,
  RulerMeasurement,
} from './types';
import { PRESET_PHOTOS } from './utils/presets';
import { PRINTER_BEDS } from './utils/printerBeds';
import { analyzePhotoDepth, DepthAnalysisResult } from './utils/depthEstimator';
import { generateReconstructedMesh, applyBooleansAndAudit } from './utils/meshGenerator';
import { fillAllVerticesWithColor } from './utils/vertexPainter';
import {
  exportToOBJ,
  exportToMTL,
  exportToSTLBinary,
  exportAssetManifest,
  downloadFile,
} from './utils/exporters';
import { useCommandHistory } from './hooks/useCommandHistory';

// Components
import { BlenderHeader } from './components/BlenderHeader';
import { BlenderViewport } from './components/BlenderViewport';
import { BlenderSideDock } from './components/BlenderSideDock';
import { BlenderStatusBar } from './components/BlenderStatusBar';
import { AIPhotoLab } from './components/AIPhotoLab';
import { BlenderModifiers } from './components/BlenderModifiers';
import { BlenderPrintToolbox } from './components/BlenderPrintToolbox';
import { BlenderCompositing } from './components/BlenderCompositing';
import { BlenderExportHub } from './components/BlenderExportHub';
import { Maximize2, Minimize2 } from 'lucide-react';

export default function App() {
  // Navigation & Workspace State
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('viewport');
  const [editorMode, setEditorMode] = useState<EditorMode>('object');
  const [shading, setShading] = useState<ViewportShading>('rendered');
  const [matcapType, setMatcapType] = useState<MatCapType>('red_wax');
  const [isMobileInspectorOpen, setIsMobileInspectorOpen] = useState<boolean>(false);
  const [isMobileModifiersViewportExpanded, setIsMobileModifiersViewportExpanded] = useState<boolean>(false);

  // Viewport toggles
  const [showBuildPlate, setShowBuildPlate] = useState<boolean>(true);
  const [showFloorGrid, setShowFloorGrid] = useState<boolean>(true);
  const [showWireframeOverlay, setShowWireframeOverlay] = useState<boolean>(false);

  // Status message
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // 3D Model & Topology State
  const [modelData, setModelData] = useState<ReconstructedModelData | null>(null);
  const [depthData, setDepthData] = useState<DepthAnalysisResult | null>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  const [audit, setAudit] = useState<PrintAuditResult | null>(null);
  const [vertexCount, setVertexCount] = useState<number>(0);
  const [triangleCount, setTriangleCount] = useState<number>(0);
  const [booleanError, setBooleanError] = useState<string | null>(null);
  const baseGeometryRef = useRef<THREE.BufferGeometry | null>(null);
  const lastBooleanKeyRef = useRef<string>('[]');

  // Printer Bed Config
  const [bedConfig, setBedConfig] = useState<PrinterBedConfig>(PRINTER_BEDS.bambu_x1);

  // Command History Stack (Modifiers, Compositing, Reconstruction Settings)
  const {
    modifiers,
    compositing,
    reconstruction: reconstructionSettings,
    updateModifiers: setModifiers,
    updateCompositing: setCompositing,
    updateReconstruction: setReconstructionSettings,
    undo,
    redo,
    canUndo,
    canRedo,
    undoLabel,
    redoLabel,
  } = useCommandHistory({
    modifiers: {
      subdivisionLevel: 1,
      decimateRatio: 1.0,
      depthScale: 0.85,
      smoothNormals: true,
      solidifyBaseHeightMm: 2.5,
      makeWatertight: true,
      chamferRadiusMm: 1.5,
      symmetryAxis: 'none',
      booleanModifiers: [],
    },
    compositing: {
      lightingPreset: 'studio_softbox',
      environmentHdri: 'studio',
      exposure: 0.1,
      contrast: 1.1,
      bloomStrength: 0.25,
      depthFogDensity: 0.015,
      vignette: 0.2,
      rimLightMultiplier: 1.1,
      keyLightMultiplier: 1.4,
      ambientFillMultiplier: 1.1,
      colorGrade: 'neutral',
    },
    reconstruction: {
      selectedPresetId: PRESET_PHOTOS[0].id,
      activeImageSrc: PRESET_PHOTOS[0].dataUrl,
      geometryType: PRESET_PHOTOS[0].recommendedType,
      dimensionsMm: {
        width: PRESET_PHOTOS[0].defaultDimensionsMm.width,
        depth: PRESET_PHOTOS[0].defaultDimensionsMm.depth,
        height: PRESET_PHOTOS[0].defaultDimensionsMm.height,
      },
      userPrompt: '',
    },
  });

  // Slicer State
  const [slicerState, setSlicerState] = useState<SlicerState>({
    activeLayer: 120,
    totalLayers: 500,
    layerHeightMm: 0.2,
    infillDensity: 18,
    infillPattern: 'gyroid',
    wallCount: 3,
    showToolpaths: true,
    animateNozzle: false,
  });

  // Vertex Painting State
  const [vertexPaint, setVertexPaint] = useState<VertexPaintState>({
    enabled: false,
    brushColor: '#e87d0d',
    brushRadiusMm: 14,
    brushStrength: 0.45,
    falloff: 'smooth',
    toolMode: 'brush',
  });

  // 3D Ruler Measurement State
  const [rulerEnabled, setRulerEnabled] = useState<boolean>(false);
  const [rulerMeasurement, setRulerMeasurement] = useState<RulerMeasurement>({
    pointA: null,
    pointB: null,
    distanceMm: null,
    deltaMm: null,
  });

  // Viewport Auto-Rotate Turntable State
  const [autoRotate, setAutoRotate] = useState<boolean>(false);

  const handleUndo = useCallback(() => {
    const label = undo();
    if (label) {
      setStatusMessage(`Undid: ${label}`);
    }
  }, [undo]);

  const handleRedo = useCallback(() => {
    const label = redo();
    if (label) {
      setStatusMessage(`Redid: ${label}`);
    }
  }, [redo]);

  // Global Keyboard Shortcuts: Ctrl/Cmd+Z (Undo), Ctrl/Cmd+Shift+Z or Ctrl+Y (Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextField =
        target &&
        (target.tagName === 'TEXTAREA' ||
          (target.tagName === 'INPUT' &&
            (target as HTMLInputElement).type === 'text'));
      if (isTextField) return;

      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod) return;

      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((key === 'z' && e.shiftKey) || (key === 'y' && !e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const getBooleanCsgKey = (bools: typeof modifiers.booleanModifiers) =>
    JSON.stringify(
      (bools || []).map(({ visibleInViewport: _v, ...rest }) => rest)
    );

  // Rebuild Three.js Mesh when Depth Data or Modifiers change
  const rebuildMesh = useCallback(
    (
      currentDepth: DepthAnalysisResult,
      geomType: 'volumetric_mesh' | 'revolved_lathe' | 'sculpted_relief',
      dims: { width: number; depth: number; height: number },
      currentMods: typeof modifiers,
      currentBed: PrinterBedConfig
    ) => {
      try {
        const result = generateReconstructedMesh(currentDepth, geomType, dims, currentMods, currentBed);
        baseGeometryRef.current = result.baseGeometry;
        lastBooleanKeyRef.current = getBooleanCsgKey(currentMods.booleanModifiers);
        setGeometry(result.geometry);
        setAudit(result.audit);
        setVertexCount(result.vertexCount);
        setTriangleCount(result.triangleCount);
        setBooleanError(result.booleanError || null);
        if (result.booleanError) {
          setStatusMessage(result.booleanError);
        }
        setModelData((prev) =>
          prev && prev.material.vertexColorsEnabled
            ? {
                ...prev,
                material: {
                  ...prev.material,
                  vertexColorsEnabled: false,
                  paintedAverageColor: undefined,
                },
              }
            : prev
        );
      } catch (err) {
        console.error('Failed to rebuild mesh:', err);
      }
    },
    []
  );

  // Initial Load: Build Classical Philosopher Bust preset so user gets immediate 3D model
  useEffect(() => {
    let isCancelled = false;

    async function initDefaultPreset() {
      const defaultPreset = PRESET_PHOTOS[0];
      setStatusMessage('Initializing photogrammetry engine and generating watertight 3D model...');

      try {
        const analyzedDepth = await analyzePhotoDepth(defaultPreset.dataUrl, 128);
        if (isCancelled) return;

        setDepthData(analyzedDepth);

        const initialModel: ReconstructedModelData = {
          name: defaultPreset.title,
          category: defaultPreset.category,
          dimensionsMm: defaultPreset.defaultDimensionsMm,
          description: defaultPreset.description,
          geometryType: defaultPreset.recommendedType,
          symmetry: 'Bilateral',
          depthExtrusionFactor: 0.85,
          bevelRadiusMm: 2.0,
          material: {
            roughness: defaultPreset.defaultMaterial.roughness,
            metalness: defaultPreset.defaultMaterial.metalness,
            baseColor: defaultPreset.defaultMaterial.baseColor,
            clearcoat: 0.2,
            normalStrength: 1.2,
          },
          printability: {
            isWatertight: true,
            recommendedOrientation: 'Z-up flat base',
            overhangRisk: 'low',
            minWallThicknessMm: 2.5,
            estimatedPrintTimeHours: 3.8,
            estimatedFilamentGrams: 48,
            recommendedInfillPercent: 18,
          },
          compositing: {
            keyLightRatio: 1.5,
            rimLightIntensity: 1.1,
            depthFogDensity: 0.015,
            recommendedLut: 'Filmic Neutral',
          },
          analysisNotes:
            'Extracted high-density volumetric contour with flat 3D printable base plate and smooth facial planes.',
          sourceImage: defaultPreset.dataUrl,
          depthMapUrl: analyzedDepth.depthMapUrl,
          normalMapUrl: analyzedDepth.normalMapUrl,
        };

        setModelData(initialModel);
        rebuildMesh(
          analyzedDepth,
          initialModel.geometryType,
          initialModel.dimensionsMm,
          modifiers,
          bedConfig
        );
        setStatusMessage('Model loaded: Classical Philosopher Bust (Watertight Manifold)');
      } catch (err) {
        console.error('Initial preset generation error:', err);
        setStatusMessage('Photogrammetry ready. Select a photo to generate 3D model.');
      }
    }

    initDefaultPreset();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Update mesh when base modifiers or bed changes
  useEffect(() => {
    if (depthData && modelData) {
      rebuildMesh(depthData, modelData.geometryType, modelData.dimensionsMm, modifiers, bedConfig);
    }
  }, [modifiers.decimateRatio, modifiers.depthScale, modifiers.solidifyBaseHeightMm, modifiers.smoothNormals, modifiers.symmetryAxis, bedConfig]);

  // Evaluate Boolean CSG modifiers against cached baseGeometry (debounced for smooth slider drags)
  const booleanCsgKey = getBooleanCsgKey(modifiers.booleanModifiers);
  useEffect(() => {
    if (!baseGeometryRef.current || !modelData) return;
    if (booleanCsgKey === lastBooleanKeyRef.current) return;

    const timer = window.setTimeout(() => {
      if (!baseGeometryRef.current) return;
      try {
        lastBooleanKeyRef.current = booleanCsgKey;
        const result = applyBooleansAndAudit(
          baseGeometryRef.current,
          modelData.dimensionsMm,
          modifiers,
          bedConfig
        );
        setGeometry(result.geometry);
        setAudit(result.audit);
        setVertexCount(result.vertexCount);
        setTriangleCount(result.triangleCount);
        setBooleanError(result.booleanError || null);
        if (result.booleanError) {
          setStatusMessage(result.booleanError);
        } else {
          const activeCount = (modifiers.booleanModifiers || []).filter((b) => b.enabled).length;
          setStatusMessage(
            activeCount > 0
              ? `Boolean CSG applied (${activeCount} active operation${activeCount > 1 ? 's' : ''})`
              : 'Boolean CSG cleared — restored base mesh'
          );
        }
      } catch (err) {
        console.error('Boolean CSG evaluation failed:', err);
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [booleanCsgKey, modelData, bedConfig, modifiers]);

  // Run AI 2D-to-3D Reconstruction
  const handleRunReconstruction = async (
    imageSrc: string,
    geomType: 'volumetric_mesh' | 'revolved_lathe' | 'sculpted_relief',
    dims: { width: number; depth: number; height: number },
    userPrompt: string
  ) => {
    setIsProcessing(true);
    setStatusMessage('Analyzing 2D photo depth gradients, contours, and surface normals...');

    try {
      // 1. Client-side computer vision depth extraction
      const analyzedDepth = await analyzePhotoDepth(imageSrc, 128);
      setDepthData(analyzedDepth);

      // 2. Server-side Gemini AI Photogrammetry analysis
      setStatusMessage('Gemini AI analyzing volumetric symmetry, 3D printing specs, and PBR materials...');

      let aiResponseData: any = null;
      try {
        const response = await fetch('/api/reconstruct-3d', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: imageSrc,
            mimeType: 'image/jpeg',
            userPrompt,
          }),
        });

        if (response.ok) {
          aiResponseData = await response.json();
        }
      } catch (e) {
        console.warn('Server Gemini call failed or unavailable, using local synthesis:', e);
      }

      // 3. Assemble complete model data
      const finalModel: ReconstructedModelData = {
        name: aiResponseData?.name || 'AI Reconstructed Solid',
        category: aiResponseData?.category || 'organic',
        dimensionsMm: dims,
        description: aiResponseData?.description || 'Watertight solid reconstructed from 2D photo.',
        geometryType: geomType,
        symmetry: aiResponseData?.symmetry || 'Bilateral',
        depthExtrusionFactor: aiResponseData?.depthExtrusionFactor || 0.85,
        bevelRadiusMm: aiResponseData?.bevelRadiusMm || 2.0,
        material: {
          roughness: aiResponseData?.material?.roughness ?? 0.4,
          metalness: aiResponseData?.material?.metalness ?? 0.15,
          baseColor: aiResponseData?.material?.baseColor || analyzedDepth.dominantColor,
          clearcoat: aiResponseData?.material?.clearcoat ?? 0.2,
          normalStrength: aiResponseData?.material?.normalStrength ?? 1.2,
        },
        printability: {
          isWatertight: true,
          recommendedOrientation:
            aiResponseData?.printability?.recommendedOrientation ||
            'Flat build plate base with Z-axis vertical',
          overhangRisk: aiResponseData?.printability?.overhangRisk || 'low',
          minWallThicknessMm: aiResponseData?.printability?.minWallThicknessMm || 2.4,
          estimatedPrintTimeHours: aiResponseData?.printability?.estimatedPrintTimeHours || 3.5,
          estimatedFilamentGrams: aiResponseData?.printability?.estimatedFilamentGrams || 45,
          recommendedInfillPercent: aiResponseData?.printability?.recommendedInfillPercent || 18,
        },
        compositing: {
          keyLightRatio: aiResponseData?.compositing?.keyLightRatio || 1.5,
          rimLightIntensity: aiResponseData?.compositing?.rimLightIntensity || 1.1,
          depthFogDensity: aiResponseData?.compositing?.depthFogDensity || 0.015,
          recommendedLut: aiResponseData?.compositing?.recommendedLut || 'Filmic Neutral',
        },
        analysisNotes:
          aiResponseData?.analysisNotes ||
          'Extracted volumetric depth profile with flat 3D printable build base.',
        sourceImage: imageSrc,
        depthMapUrl: analyzedDepth.depthMapUrl,
        normalMapUrl: analyzedDepth.normalMapUrl,
      };

      setModelData(finalModel);

      // 4. Synthesize 3D geometry
      rebuildMesh(analyzedDepth, geomType, dims, modifiers, bedConfig);

      setStatusMessage(`3D Model Generated: ${finalModel.name} (Watertight Manifold)`);
      setActiveTab('viewport');
    } catch (err: any) {
      console.error('Reconstruction failed:', err);
      setStatusMessage('Reconstruction error: ' + (err?.message || 'Check image input'));
    } finally {
      setIsProcessing(false);
    }
  };

  // Exporters
  const handleExportOBJ = () => {
    if (!geometry || !modelData) return;
    const objText = exportToOBJ(geometry, modelData.name, true);
    const mtlText = exportToMTL(modelData.name, modelData.material);
    const cleanName = modelData.name.replace(/[^a-zA-Z0-9_-]/g, '_');

    downloadFile(objText, `${cleanName}.obj`, 'text/plain');
    downloadFile(mtlText, `${cleanName}.mtl`, 'text/plain');
    setStatusMessage(`Exported ${cleanName}.obj and ${cleanName}.mtl`);
  };

  const handleExportSTL = () => {
    if (!geometry || !modelData) return;
    const cleanName = modelData.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const stlBinary = exportToSTLBinary(geometry, modelData.name);
    downloadFile(stlBinary, `${cleanName}.stl`, 'application/octet-stream');
    setStatusMessage(`Exported 3D printable ${cleanName}.stl (Binary format)`);
  };

  const handleExportMTL = () => {
    if (!modelData) return;
    const cleanName = modelData.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const mtlText = exportToMTL(modelData.name, modelData.material);
    downloadFile(mtlText, `${cleanName}.mtl`, 'text/plain');
    setStatusMessage(`Exported ${cleanName}.mtl`);
  };

  const handleExportManifest = () => {
    if (!modelData || !audit) return;
    const cleanName = modelData.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const manifestJson = exportAssetManifest(modelData, audit);
    downloadFile(manifestJson, `${cleanName}_manifest.json`, 'application/json');
    setStatusMessage(`Exported ${cleanName}_manifest.json`);
  };

  const handleExportAllBundle = () => {
    handleExportOBJ();
    setTimeout(handleExportSTL, 300);
    setTimeout(handleExportManifest, 600);
    setStatusMessage('Exporting complete asset bundle (OBJ, MTL, STL, Manifest)...');
  };

  const handleResetScene = () => {
    const defaultPreset = PRESET_PHOTOS[0];
    handleRunReconstruction(
      defaultPreset.dataUrl,
      defaultPreset.recommendedType,
      defaultPreset.defaultDimensionsMm,
      ''
    );
  };

  const handleApplyMaterialPreset = useCallback(
    (materialUpdate: Partial<ReconstructedModelData['material']>, presetName?: string) => {
      if (materialUpdate.baseColor && geometry?.getAttribute('color')) {
        geometry.deleteAttribute('color');
      }
      setModelData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          material: {
            ...prev.material,
            ...materialUpdate,
            vertexColorsEnabled: materialUpdate.baseColor ? false : prev.material.vertexColorsEnabled,
            paintedAverageColor: materialUpdate.baseColor ? undefined : prev.material.paintedAverageColor,
          },
        };
      });
      setShading((prevShading) =>
        prevShading === 'rendered' || prevShading === 'material' ? prevShading : 'rendered'
      );
      if (presetName) {
        setStatusMessage(`Applied PBR material preset: ${presetName}`);
      }
    },
    [geometry]
  );

  const handleVertexPaintStrokeEnd = useCallback(
    (averageColorHex: string, brushColorHex: string) => {
      setModelData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          material: {
            ...prev.material,
            baseColor: averageColorHex,
            paintedAverageColor: averageColorHex,
            vertexColorsEnabled: true,
          },
        };
      });
      setStatusMessage(`Vertex painted (${brushColorHex.toUpperCase()}) · Material color updated to ${averageColorHex.toUpperCase()}`);
    },
    []
  );

  const handleEyedropperSample = useCallback((colorHex: string) => {
    setVertexPaint((prev) => ({
      ...prev,
      brushColor: colorHex,
      toolMode: 'brush',
    }));
    setStatusMessage(`Sampled vertex color: ${colorHex.toUpperCase()}`);
  }, []);

  const handleFillVertexColor = useCallback(
    (colorHex: string) => {
      if (!geometry) return;
      fillAllVerticesWithColor(geometry, colorHex);
      setModelData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          material: {
            ...prev.material,
            baseColor: colorHex,
            paintedAverageColor: colorHex,
            vertexColorsEnabled: true,
          },
        };
      });
      setShading((prevShading) =>
        prevShading === 'rendered' || prevShading === 'material' ? prevShading : 'rendered'
      );
      setStatusMessage(`Flood-filled all vertices with ${colorHex.toUpperCase()}`);
    },
    [geometry]
  );

  const handleResetVertexPaint = useCallback(() => {
    if (geometry?.getAttribute('color')) {
      geometry.deleteAttribute('color');
    }
    setModelData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        material: {
          ...prev.material,
          vertexColorsEnabled: false,
          paintedAverageColor: undefined,
        },
      };
    });
    setStatusMessage('Cleared vertex paint colors');
  }, [geometry]);

  const handleSetVertexPaint: React.Dispatch<React.SetStateAction<VertexPaintState>> = useCallback(
    (updater) => {
      setVertexPaint((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (next.enabled) {
          setRulerEnabled(false);
        }
        return next;
      });
    },
    []
  );

  const handleToggleRuler = useCallback(() => {
    setRulerEnabled((prev) => {
      const next = !prev;
      if (next) {
        setVertexPaint((vp) => (vp.enabled ? { ...vp, enabled: false } : vp));
        setStatusMessage('3D Ruler active: Click two points on any surface to measure distance in mm');
      } else {
        setStatusMessage('3D Ruler tool deactivated');
      }
      return next;
    });
  }, []);

  const handleRulerClickPoint = useCallback((point: RulerPoint) => {
    setRulerMeasurement((prev) => {
      if (!prev.pointA || prev.pointB) {
        setStatusMessage('Ruler: Point A set — click second surface point to measure');
        return {
          pointA: point,
          pointB: null,
          distanceMm: null,
          deltaMm: null,
        };
      }

      const dx = Math.abs(point.x - prev.pointA.x);
      const dy = Math.abs(point.z - prev.pointA.z);
      const dz = Math.abs(point.y - prev.pointA.y);
      const distanceMm = Math.hypot(
        point.x - prev.pointA.x,
        point.y - prev.pointA.y,
        point.z - prev.pointA.z
      );

      setStatusMessage(
        `Measured Distance: ${distanceMm.toFixed(2)} mm (ΔX ${dx.toFixed(1)}, ΔY ${dy.toFixed(1)}, ΔZ ${dz.toFixed(1)})`
      );
      return {
        pointA: prev.pointA,
        pointB: point,
        distanceMm,
        deltaMm: { x: dx, y: dy, z: dz },
      };
    });
  }, []);

  const handleClearRuler = useCallback(() => {
    setRulerMeasurement({
      pointA: null,
      pointB: null,
      distanceMm: null,
      deltaMm: null,
    });
    setStatusMessage('Cleared 3D Ruler measurement');
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => {
      const next = !prev;
      setStatusMessage(
        next
          ? 'Auto-Rotate Turntable enabled around model center'
          : 'Auto-Rotate Turntable paused'
      );
      return next;
    });
  }, []);

  return (
    <div className="flex flex-col w-full h-[100dvh] bg-[#181818] overflow-hidden">
      {/* 1. Blender Main Header with Menu Bars and Workspace Tabs */}
      <BlenderHeader
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setIsMobileInspectorOpen(false);
          setActiveTab(tab);
        }}
        editorMode={editorMode}
        setEditorMode={setEditorMode}
        onOpenPhotoLab={() => {
          setIsMobileInspectorOpen(false);
          setActiveTab('reconstruction');
        }}
        onExportOBJ={handleExportOBJ}
        onExportSTL={handleExportSTL}
        onExportMTL={handleExportMTL}
        onResetScene={handleResetScene}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={canUndo}
        canRedo={canRedo}
        undoLabel={undoLabel}
        redoLabel={redoLabel}
      />

      {/* 2. Main Workspace Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Workspace: 3D Viewport (Default View) */}
        {activeTab === 'viewport' && (
          <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
            <main className="flex-1 min-w-0 h-full relative">
              <BlenderViewport
                geometry={geometry}
                modelData={modelData}
                shading={shading}
                setShading={setShading}
                matcapType={matcapType}
                setMatcapType={setMatcapType}
                bedConfig={bedConfig}
                slicerState={slicerState}
                compositing={compositing}
                showBuildPlate={showBuildPlate}
                setShowBuildPlate={setShowBuildPlate}
                showFloorGrid={showFloorGrid}
                setShowFloorGrid={setShowFloorGrid}
                showWireframeOverlay={showWireframeOverlay}
                setShowWireframeOverlay={setShowWireframeOverlay}
                vertexPaint={vertexPaint}
                onVertexPaintStrokeEnd={handleVertexPaintStrokeEnd}
                onEyedropperSample={handleEyedropperSample}
                rulerEnabled={rulerEnabled}
                onToggleRuler={handleToggleRuler}
                rulerMeasurement={rulerMeasurement}
                onRulerClickPoint={handleRulerClickPoint}
                onClearRuler={handleClearRuler}
                autoRotate={autoRotate}
                onToggleAutoRotate={handleToggleAutoRotate}
                booleanPrimitives={modifiers.booleanModifiers}
                onOpenMobileInspector={() => setIsMobileInspectorOpen(true)}
              />
            </main>

            {/* Desktop Right Side Dock: Outliner & Properties Inspector */}
            <div className="hidden lg:flex h-full shrink-0">
              <BlenderSideDock
                modelData={modelData}
                audit={audit}
                modifiers={modifiers}
                setModifiers={setModifiers}
                bedConfig={bedConfig}
                showBuildPlate={showBuildPlate}
                setShowBuildPlate={setShowBuildPlate}
                showFloorGrid={showFloorGrid}
                setShowFloorGrid={setShowFloorGrid}
                showWireframeOverlay={showWireframeOverlay}
                setShowWireframeOverlay={setShowWireframeOverlay}
                setActiveTab={setActiveTab}
                onApplyMaterialPreset={handleApplyMaterialPreset}
              />
            </div>

            {/* Mobile/Tablet Slide-Up Inspector Drawer (< lg) */}
            {isMobileInspectorOpen && (
              <div
                className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/55"
                onClick={() => setIsMobileInspectorOpen(false)}
              >
                <div
                  className="h-[78dvh] max-h-[84dvh] w-full rounded-t-2xl overflow-hidden border-t border-[#444] shadow-2xl bg-[#242424]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <BlenderSideDock
                    modelData={modelData}
                    audit={audit}
                    modifiers={modifiers}
                    setModifiers={setModifiers}
                    bedConfig={bedConfig}
                    showBuildPlate={showBuildPlate}
                    setShowBuildPlate={setShowBuildPlate}
                    showFloorGrid={showFloorGrid}
                    setShowFloorGrid={setShowFloorGrid}
                    showWireframeOverlay={showWireframeOverlay}
                    setShowWireframeOverlay={setShowWireframeOverlay}
                    setActiveTab={(tab) => {
                      setIsMobileInspectorOpen(false);
                      setActiveTab(tab);
                    }}
                    onApplyMaterialPreset={handleApplyMaterialPreset}
                    onCloseMobileDrawer={() => setIsMobileInspectorOpen(false)}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Workspace: AI Photo Lab */}
        {activeTab === 'reconstruction' && (
          <AIPhotoLab
            currentModel={modelData}
            currentDepth={depthData}
            reconstructionSettings={reconstructionSettings}
            setReconstructionSettings={setReconstructionSettings}
            onRunReconstruction={handleRunReconstruction}
            isProcessing={isProcessing}
            statusMessage={statusMessage}
          />
        )}

        {/* Workspace: Modifiers & Geometry + Interactive Vertex Paint Viewport */}
        {activeTab === 'modifiers' && (
          <div className="flex-1 flex flex-col lg:flex-row min-w-0 min-h-0 overflow-hidden">
            <main
              className={`${
                isMobileModifiersViewportExpanded ? 'h-[58dvh]' : 'h-[36dvh] min-h-[210px]'
              } shrink-0 lg:h-full lg:flex-1 lg:min-w-0 relative transition-[height] duration-200`}
            >
              <BlenderViewport
                geometry={geometry}
                modelData={modelData}
                shading={shading}
                setShading={setShading}
                matcapType={matcapType}
                setMatcapType={setMatcapType}
                bedConfig={bedConfig}
                slicerState={slicerState}
                compositing={compositing}
                showBuildPlate={showBuildPlate}
                setShowBuildPlate={setShowBuildPlate}
                showFloorGrid={showFloorGrid}
                setShowFloorGrid={setShowFloorGrid}
                showWireframeOverlay={showWireframeOverlay}
                setShowWireframeOverlay={setShowWireframeOverlay}
                vertexPaint={vertexPaint}
                onVertexPaintStrokeEnd={handleVertexPaintStrokeEnd}
                onEyedropperSample={handleEyedropperSample}
                rulerEnabled={rulerEnabled}
                onToggleRuler={handleToggleRuler}
                rulerMeasurement={rulerMeasurement}
                onRulerClickPoint={handleRulerClickPoint}
                onClearRuler={handleClearRuler}
                autoRotate={autoRotate}
                onToggleAutoRotate={handleToggleAutoRotate}
                booleanPrimitives={modifiers.booleanModifiers}
              />

              <button
                type="button"
                onClick={() => setIsMobileModifiersViewportExpanded((prev) => !prev)}
                className="lg:hidden absolute top-2.5 left-1/2 -translate-x-1/2 z-20 bg-[#282828]/95 border border-[#3e3e3e] px-2.5 py-1 rounded-md text-[10px] font-medium text-neutral-200 flex items-center space-x-1 shadow-lg"
                title="Resize 3D Preview"
              >
                {isMobileModifiersViewportExpanded ? (
                  <>
                    <Minimize2 className="w-3 h-3 text-[#e87d0d]" />
                    <span>Compact View</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3 h-3 text-[#e87d0d]" />
                    <span>Expand View</span>
                  </>
                )}
              </button>
            </main>

            <aside className="flex-1 min-h-0 lg:flex-none lg:w-[420px] lg:h-full border-t lg:border-t-0 lg:border-l border-[#323232] overflow-hidden">
              <BlenderModifiers
                modifiers={modifiers}
                setModifiers={setModifiers}
                audit={audit}
                vertexPaint={vertexPaint}
                setVertexPaint={handleSetVertexPaint}
                modelMaterial={modelData?.material}
                onFillVertexColor={handleFillVertexColor}
                onResetVertexPaint={handleResetVertexPaint}
                modelDimensionsMm={modelData?.dimensionsMm}
                booleanError={booleanError}
                onApplyModifiers={() => {
                  if (depthData && modelData) {
                    rebuildMesh(
                      depthData,
                      modelData.geometryType,
                      modelData.dimensionsMm,
                      modifiers,
                      bedConfig
                    );
                    setStatusMessage('Mesh rebuilt with updated modifier stack.');
                  }
                }}
                onResetModifiers={() => {
                  setModifiers(
                    {
                      subdivisionLevel: 1,
                      decimateRatio: 1.0,
                      depthScale: 0.85,
                      smoothNormals: true,
                      solidifyBaseHeightMm: 2.5,
                      makeWatertight: true,
                      chamferRadiusMm: 1.5,
                      symmetryAxis: 'none',
                      booleanModifiers: [],
                    },
                    'Modifiers: Reset Defaults',
                    true
                  );
                  setBooleanError(null);
                  setStatusMessage('Modifiers reset to defaults.');
                }}
              />
            </aside>
          </div>
        )}

        {/* Workspace: 3D Print Slicer & Audit */}
        {activeTab === 'printing' && (
          <BlenderPrintToolbox
            audit={audit}
            bedConfig={bedConfig}
            setBedConfig={setBedConfig}
            slicerState={slicerState}
            setSlicerState={setSlicerState}
            onExportSTL={handleExportSTL}
            onSetShadingToOverhangs={() => {
              setShading('overhang_audit');
              setActiveTab('viewport');
            }}
            onSetShadingToSlicer={() => {
              setShading('slicer');
              setActiveTab('viewport');
            }}
          />
        )}

        {/* Workspace: Compositing & Multi-Pass */}
        {activeTab === 'compositing' && (
          <BlenderCompositing
            compositing={compositing}
            setCompositing={setCompositing}
            shading={shading}
            setShading={(s) => {
              setShading(s);
              setActiveTab('viewport');
            }}
            modelData={modelData}
            depthMapUrl={depthData?.depthMapUrl}
            normalMapUrl={depthData?.normalMapUrl}
            onExportPass={(pass) => {
              if (pass === 'all_passes') {
                handleExportAllBundle();
              } else {
                handleExportOBJ();
              }
            }}
          />
        )}

        {/* Workspace: Asset Integration & Export Hub */}
        {activeTab === 'export' && (
          <BlenderExportHub
            modelData={modelData}
            audit={audit}
            onExportOBJ={handleExportOBJ}
            onExportSTL={handleExportSTL}
            onExportMTL={handleExportMTL}
            onExportManifest={handleExportManifest}
            onExportAllBundle={handleExportAllBundle}
          />
        )}
      </div>

      {/* 3. Blender Status Bar */}
      <BlenderStatusBar
        vertexCount={vertexCount}
        triangleCount={triangleCount}
        audit={audit}
        editorMode={editorMode}
        statusMessage={statusMessage}
        rulerMeasurement={rulerMeasurement}
        rulerEnabled={rulerEnabled}
        onClearRuler={handleClearRuler}
      />
    </div>
  );
}
