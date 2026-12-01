import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ViewportShading,
  MatCapType,
  ReconstructedModelData,
  PrinterBedConfig,
  SlicerState,
  CompositingSettings,
  VertexPaintState,
  RulerPoint,
  RulerMeasurement,
  BooleanPrimitive,
} from '../types';
import { getProceduralMatCapTexture } from '../utils/matcapGenerator';
import { createPrimitiveGeometry } from '../utils/booleanCsg';
import {
  ENVIRONMENT_HDRI_OPTIONS,
  getEnvironmentCubemapUrls,
} from '../utils/environmentHdri';
import {
  paintVerticesAtPoint,
  sampleVertexColorAtPoint,
  computeAverageVertexColor,
} from '../utils/vertexPainter';
import {
  Box,
  Eye,
  Grid,
  Layers,
  Maximize2,
  Minimize2,
  Paintbrush,
  Pipette,
  Rotate3d,
  RotateCw,
  Ruler,
  Sparkles,
  Sun,
  AlertTriangle,
  X,
  Camera,
  SlidersHorizontal,
} from 'lucide-react';

const _modelBox = new THREE.Box3();
const _modelCenter = new THREE.Vector3();

function getModelCenter(mesh: THREE.Mesh | null, out: THREE.Vector3): THREE.Vector3 {
  if (mesh) {
    _modelBox.setFromObject(mesh);
    if (!_modelBox.isEmpty()) {
      return _modelBox.getCenter(out);
    }
  }
  return out.set(0, 40, 0);
}

interface BlenderViewportProps {
  geometry: THREE.BufferGeometry | null;
  modelData: ReconstructedModelData | null;
  shading: ViewportShading;
  setShading: (shading: ViewportShading) => void;
  matcapType: MatCapType;
  setMatcapType: (type: MatCapType) => void;
  bedConfig: PrinterBedConfig;
  slicerState: SlicerState;
  compositing: CompositingSettings;
  showBuildPlate: boolean;
  setShowBuildPlate: (show: boolean) => void;
  showFloorGrid: boolean;
  setShowFloorGrid: (show: boolean) => void;
  showWireframeOverlay: boolean;
  setShowWireframeOverlay: (show: boolean) => void;
  vertexPaint?: VertexPaintState;
  onVertexPaintStrokeEnd?: (averageColorHex: string, brushColorHex: string) => void;
  onEyedropperSample?: (colorHex: string) => void;
  rulerEnabled?: boolean;
  onToggleRuler?: () => void;
  rulerMeasurement?: RulerMeasurement;
  onRulerClickPoint?: (point: RulerPoint) => void;
  onClearRuler?: () => void;
  autoRotate?: boolean;
  onToggleAutoRotate?: () => void;
  booleanPrimitives?: BooleanPrimitive[];
  onOpenMobileInspector?: () => void;
}

export const BlenderViewport: React.FC<BlenderViewportProps> = ({
  geometry,
  modelData,
  shading,
  setShading,
  matcapType,
  setMatcapType,
  bedConfig,
  slicerState,
  compositing,
  showBuildPlate,
  setShowBuildPlate,
  showFloorGrid,
  setShowFloorGrid,
  showWireframeOverlay,
  setShowWireframeOverlay,
  vertexPaint,
  onVertexPaintStrokeEnd,
  onEyedropperSample,
  rulerEnabled = false,
  onToggleRuler,
  rulerMeasurement,
  onRulerClickPoint,
  onClearRuler,
  autoRotate = false,
  onToggleAutoRotate,
  booleanPrimitives = [],
  onOpenMobileInspector,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMobileCamMenu, setShowMobileCamMenu] = useState(false);

  // Internal mutable refs for Three.js state
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | THREE.OrthographicCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const wireframeMeshRef = useRef<THREE.LineSegments | null>(null);
  const booleanGroupRef = useRef<THREE.Group | null>(null);
  const bedGroupRef = useRef<THREE.Group | null>(null);
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const fillLightRef = useRef<THREE.HemisphereLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const clippingPlaneRef = useRef<THREE.Plane | null>(null);
  const brushCursorRef = useRef<THREE.Mesh | null>(null);
  const rulerMarkerARef = useRef<THREE.Mesh | null>(null);
  const rulerMarkerBRef = useRef<THREE.Mesh | null>(null);
  const rulerHoverMarkerRef = useRef<THREE.Mesh | null>(null);
  const rulerLineRef = useRef<THREE.Line | null>(null);
  const defaultRoomEnvRef = useRef<THREE.Texture | null>(null);
  const cubeEnvTextureRef = useRef<THREE.CubeTexture | null>(null);

  // Latest prop mirrors for DOM pointer listeners
  const vertexPaintRef = useRef(vertexPaint);
  const modelDataRef = useRef(modelData);
  const setShadingRef = useRef(setShading);
  const onVertexPaintStrokeEndRef = useRef(onVertexPaintStrokeEnd);
  const onEyedropperSampleRef = useRef(onEyedropperSample);
  const rulerEnabledRef = useRef(rulerEnabled);
  const rulerMeasurementRef = useRef(rulerMeasurement);
  const onRulerClickPointRef = useRef(onRulerClickPoint);

  useEffect(() => {
    vertexPaintRef.current = vertexPaint;
  }, [vertexPaint]);
  useEffect(() => {
    modelDataRef.current = modelData;
  }, [modelData]);
  useEffect(() => {
    setShadingRef.current = setShading;
  }, [setShading]);
  useEffect(() => {
    onVertexPaintStrokeEndRef.current = onVertexPaintStrokeEnd;
  }, [onVertexPaintStrokeEnd]);
  useEffect(() => {
    onEyedropperSampleRef.current = onEyedropperSample;
  }, [onEyedropperSample]);
  useEffect(() => {
    rulerEnabledRef.current = rulerEnabled;
  }, [rulerEnabled]);
  useEffect(() => {
    rulerMeasurementRef.current = rulerMeasurement;
  }, [rulerMeasurement]);
  useEffect(() => {
    onRulerClickPointRef.current = onRulerClickPoint;
  }, [onRulerClickPoint]);

  // Materials cache
  const solidMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const pbrMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const matcapMatRef = useRef<THREE.MeshMatcapMaterial | null>(null);
  const wireMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const normalMatRef = useRef<THREE.MeshNormalMaterial | null>(null);
  const depthMatRef = useRef<THREE.MeshDepthMaterial | null>(null);
  const overhangMatRef = useRef<THREE.ShaderMaterial | null>(null);

  // 1. Initialize Scene & Renderer Once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e1e1e);
    sceneRef.current = scene;

    // Perspective Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 3000);
    camera.position.set(160, 180, 260);
    cameraRef.current = camera;

    // WebGL Renderer with ACES Filmic and sRGB
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;

    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 1500;
    controls.minDistance = 15;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.target.set(0, 40, 0);
    controlsRef.current = controls;

    // Procedural Studio Environment Map (Fallback when HDRI is None)
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      defaultRoomEnvRef.current = envTex;
      scene.environment = envTex;
      pmrem.dispose();
    } catch (e) {
      console.warn('RoomEnvironment fallback to standard lights');
    }

    // 3-Point Studio Lighting Rig
    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.8);
    keyLight.position.set(200, 300, 200);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const fillLight = new THREE.HemisphereLight(0xdce7f5, 0x1f232b, 0.9);
    scene.add(fillLight);
    fillLightRef.current = fillLight;

    const rimLight = new THREE.DirectionalLight(0x7dc2ff, 1.2);
    rimLight.position.set(-200, 200, -200);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    // Ground Studio Grid
    const gridHelper = new THREE.GridHelper(400, 40, 0x555555, 0x2e2e2e);
    gridHelper.position.y = -0.1;
    scene.add(gridHelper);
    gridHelperRef.current = gridHelper;

    // Ground Contact Shadow Plane
    const shadowPlaneGeom = new THREE.PlaneGeometry(500, 500);
    const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.35 });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeom, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.05;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // Overhang Analysis Custom Shader Material
    const overhangShaderMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPos.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
        void main() {
          // Downward gravity vector along Z (or world normal)
          float dotDown = -vNormal.z;
          vec3 safeColor = vec3(0.22, 0.26, 0.32); // Slate grey (safe)
          vec3 warnColor = vec3(0.96, 0.62, 0.07); // Amber (45-60 deg overhang)
          vec3 dangerColor = vec3(0.93, 0.27, 0.27); // Red (>60 deg steep overhang)

          vec3 finalColor = safeColor;
          if (dotDown > 0.45 && dotDown <= 0.707) {
            finalColor = mix(warnColor, safeColor, (0.707 - dotDown) / 0.257);
          } else if (dotDown > 0.707) {
            finalColor = dangerColor;
          }

          // Subtle lighting
          float diffuse = max(0.2, dot(vNormal, normalize(vec3(0.4, 0.6, 0.7))));
          gl_FragColor = vec4(finalColor * (diffuse * 0.7 + 0.3), 1.0);
        }
      `,
    });
    overhangMatRef.current = overhangShaderMat;

    // Standard Shading Materials
    solidMatRef.current = new THREE.MeshStandardMaterial({
      color: 0x9fa4a6,
      roughness: 0.5,
      metalness: 0.1,
    });

    pbrMatRef.current = new THREE.MeshPhysicalMaterial({
      color: 0xd6a374,
      roughness: 0.4,
      metalness: 0.2,
      clearcoat: 0.2,
      clearcoatRoughness: 0.1,
    });

    matcapMatRef.current = new THREE.MeshMatcapMaterial({
      matcap: getProceduralMatCapTexture('red_wax'),
    });

    wireMatRef.current = new THREE.MeshBasicMaterial({
      color: 0xff9500,
      wireframe: true,
    });

    normalMatRef.current = new THREE.MeshNormalMaterial();
    depthMatRef.current = new THREE.MeshDepthMaterial();

    // Slicing Clipping Plane
    clippingPlaneRef.current = new THREE.Plane(new THREE.Vector3(0, 0, -1), 100);

    // 3D Vertex Paint Brush Cursor Sphere
    const cursorGeom = new THREE.SphereGeometry(1, 20, 14);
    const cursorMat = new THREE.MeshBasicMaterial({
      color: 0xe87d0d,
      wireframe: true,
      transparent: true,
      opacity: 0.55,
      depthTest: false,
    });
    const brushCursor = new THREE.Mesh(cursorGeom, cursorMat);
    brushCursor.visible = false;
    brushCursor.renderOrder = 999;
    scene.add(brushCursor);
    // 3D Ruler Markers & Measurement Line
    const rulerPointGeom = new THREE.SphereGeometry(2.0, 16, 12);
    const rulerMatA = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      depthTest: false,
      transparent: true,
      opacity: 0.95,
    });
    const rulerMatB = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      depthTest: false,
      transparent: true,
      opacity: 0.95,
    });
    const rulerMarkerA = new THREE.Mesh(rulerPointGeom, rulerMatA);
    rulerMarkerA.visible = false;
    rulerMarkerA.renderOrder = 1000;
    scene.add(rulerMarkerA);
    rulerMarkerARef.current = rulerMarkerA;

    const rulerMarkerB = new THREE.Mesh(rulerPointGeom, rulerMatB);
    rulerMarkerB.visible = false;
    rulerMarkerB.renderOrder = 1000;
    scene.add(rulerMarkerB);
    rulerMarkerBRef.current = rulerMarkerB;

    const rulerHoverGeom = new THREE.SphereGeometry(1.4, 14, 10);
    const rulerHoverMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      depthTest: false,
      transparent: true,
      opacity: 0.9,
    });
    const rulerHoverMarker = new THREE.Mesh(rulerHoverGeom, rulerHoverMat);
    rulerHoverMarker.visible = false;
    rulerHoverMarker.renderOrder = 1000;
    scene.add(rulerHoverMarker);
    rulerHoverMarkerRef.current = rulerHoverMarker;

    const rulerLineGeom = new THREE.BufferGeometry();
    rulerLineGeom.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3)
    );
    const rulerLineMat = new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      depthTest: false,
      transparent: true,
      opacity: 0.95,
    });
    const rulerLine = new THREE.Line(rulerLineGeom, rulerLineMat);
    rulerLine.visible = false;
    rulerLine.frustumCulled = false;
    rulerLine.renderOrder = 999;
    scene.add(rulerLine);
    rulerLineRef.current = rulerLine;

    // Interactive Vertex Paint & 3D Ruler Raycasting + Pointer Events
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const localPoint = new THREE.Vector3();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const groundHitPoint = new THREE.Vector3();
    let isPainting = false;
    let didPaint = false;
    let activeBrushColor = '#e87d0d';
    let rulerDownPos: { x: number; y: number } | null = null;
    const activePointers = new Set<number>();

    const getMeshHit = (clientX: number, clientY: number) => {
      const mesh = meshRef.current;
      const cam = cameraRef.current;
      if (!mesh || !cam) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointerNdc, cam);
      const hits = raycaster.intersectObject(mesh, false);
      return hits.length > 0 ? hits[0] : null;
    };

    const getSurfacePoint = (clientX: number, clientY: number): THREE.Vector3 | null => {
      const cam = cameraRef.current;
      if (!cam) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointerNdc, cam);

      // 1. Primary reconstructed mesh surface
      if (meshRef.current) {
        const meshHits = raycaster.intersectObject(meshRef.current, false);
        if (meshHits.length > 0) {
          return meshHits[0].point.clone();
        }
      }

      // 2. Build plate meshes
      if (bedGroupRef.current && bedGroupRef.current.visible) {
        const bedMeshes = bedGroupRef.current.children.filter(
          (child): child is THREE.Mesh => child instanceof THREE.Mesh
        );
        if (bedMeshes.length > 0) {
          const bedHits = raycaster.intersectObjects(bedMeshes, false);
          if (bedHits.length > 0) {
            return bedHits[0].point.clone();
          }
        }
      }

      // 3. Fallback studio floor plane (y = 0)
      if (raycaster.ray.intersectPlane(groundPlane, groundHitPoint)) {
        if (Math.abs(groundHitPoint.x) <= 450 && Math.abs(groundHitPoint.z) <= 450) {
          return groundHitPoint.clone();
        }
      }
      return null;
    };

    const applyBrushAtHit = (hit: THREE.Intersection) => {
      const vp = vertexPaintRef.current;
      const mesh = meshRef.current;
      if (!vp || !mesh) return;

      mesh.updateMatrixWorld();
      mesh.worldToLocal(localPoint.copy(hit.point));
      const baseColor = modelDataRef.current?.material.baseColor || '#d6a374';
      const paintedCount = paintVerticesAtPoint(
        mesh.geometry,
        localPoint,
        vp.brushColor,
        baseColor,
        vp.brushRadiusMm,
        vp.brushStrength,
        vp.falloff
      );

      if (paintedCount > 0) {
        didPaint = true;
        activeBrushColor = vp.brushColor;
        if (pbrMatRef.current) {
          pbrMatRef.current.vertexColors = true;
          pbrMatRef.current.color.set('#ffffff');
          pbrMatRef.current.needsUpdate = true;
          if (mesh.material !== pbrMatRef.current) {
            mesh.material = pbrMatRef.current;
            setShadingRef.current('rendered');
          }
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers.add(e.pointerId);
      if (activePointers.size > 1) {
        // Multi-touch gesture (pinch-zoom / 2-finger pan): abort single-finger tools
        isPainting = false;
        didPaint = false;
        rulerDownPos = null;
        brushCursor.visible = false;
        controls.enabled = true;
        return;
      }

      if (rulerEnabledRef.current && e.button === 0 && !e.altKey) {
        rulerDownPos = { x: e.clientX, y: e.clientY };
        return;
      }

      const vp = vertexPaintRef.current;
      if (!vp?.enabled || e.button !== 0 || e.altKey) return;

      const hit = getMeshHit(e.clientX, e.clientY);
      if (!hit) return;

      e.preventDefault();
      controls.enabled = false;

      brushCursor.position.copy(hit.point);
      brushCursor.scale.setScalar(Math.max(1, vp.brushRadiusMm));
      brushCursor.visible = true;

      if (vp.toolMode === 'eyedropper' && meshRef.current) {
        meshRef.current.updateMatrixWorld();
        meshRef.current.worldToLocal(localPoint.copy(hit.point));
        const sampled = sampleVertexColorAtPoint(
          meshRef.current.geometry,
          localPoint,
          modelDataRef.current?.material.baseColor || '#d6a374'
        );
        onEyedropperSampleRef.current?.(sampled);
        return;
      }

      isPainting = true;
      didPaint = false;
      applyBrushAtHit(hit);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointers.size > 1) return;

      if (rulerEnabledRef.current) {
        brushCursor.visible = false;
        const surfacePt = getSurfacePoint(e.clientX, e.clientY);
        if (surfacePt) {
          rulerHoverMarker.position.copy(surfacePt);
          rulerHoverMarker.visible = true;
          const curRuler = rulerMeasurementRef.current;
          if (curRuler?.pointA && !curRuler.pointB) {
            const linePos = rulerLineGeom.attributes.position as THREE.BufferAttribute;
            linePos.setXYZ(0, curRuler.pointA.x, curRuler.pointA.y, curRuler.pointA.z);
            linePos.setXYZ(1, surfacePt.x, surfacePt.y, surfacePt.z);
            linePos.needsUpdate = true;
            rulerLine.visible = true;
          }
        } else {
          rulerHoverMarker.visible = false;
        }
        return;
      }

      rulerHoverMarker.visible = false;

      const vp = vertexPaintRef.current;
      if (!vp?.enabled) {
        brushCursor.visible = false;
        return;
      }

      const hit = getMeshHit(e.clientX, e.clientY);
      if (hit) {
        brushCursor.position.copy(hit.point);
        brushCursor.scale.setScalar(Math.max(1, vp.brushRadiusMm));
        (brushCursor.material as THREE.MeshBasicMaterial).color.set(
          vp.toolMode === 'eyedropper' ? '#38bdf8' : vp.brushColor
        );
        brushCursor.visible = true;
        if (isPainting) {
          applyBrushAtHit(hit);
        }
      } else {
        brushCursor.visible = false;
      }
    };

    const finishStroke = (e?: PointerEvent) => {
      if (e) {
        activePointers.delete(e.pointerId);
      }

      if (e && e.type !== 'pointercancel' && rulerEnabledRef.current && rulerDownPos && e.button === 0) {
        const moved = Math.hypot(e.clientX - rulerDownPos.x, e.clientY - rulerDownPos.y);
        rulerDownPos = null;
        if (moved <= 8) {
          const surfacePt = getSurfacePoint(e.clientX, e.clientY);
          if (surfacePt) {
            onRulerClickPointRef.current?.({
              x: surfacePt.x,
              y: surfacePt.y,
              z: surfacePt.z,
            });
          }
        }
      } else {
        rulerDownPos = null;
      }

      if (activePointers.size === 0) {
        controls.enabled = true;
      }
      if (isPainting && didPaint && meshRef.current) {
        const avgColor = computeAverageVertexColor(meshRef.current.geometry);
        if (avgColor) {
          onVertexPaintStrokeEndRef.current?.(avgColor, activeBrushColor);
        }
      }
      isPainting = false;
      didPaint = false;
    };

    const onPointerLeave = () => {
      activePointers.clear();
      brushCursor.visible = false;
      rulerHoverMarker.visible = false;
      rulerDownPos = null;
      const curRuler = rulerMeasurementRef.current;
      if (curRuler && (!curRuler.pointA || !curRuler.pointB)) {
        rulerLine.visible = false;
      }
      finishStroke();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishStroke);
    window.addEventListener('pointercancel', finishStroke);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    // Resize Handler
    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      if (cameraRef.current instanceof THREE.PerspectiveCamera) {
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
      }
      rendererRef.current.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation Loop
    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishStroke);
      window.removeEventListener('pointercancel', finishStroke);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      cursorGeom.dispose();
      cursorMat.dispose();
      rulerPointGeom.dispose();
      rulerMatA.dispose();
      rulerMatB.dispose();
      rulerHoverGeom.dispose();
      rulerHoverMat.dispose();
      rulerLineGeom.dispose();
      rulerLineMat.dispose();
      if (booleanGroupRef.current) {
        scene.remove(booleanGroupRef.current);
        booleanGroupRef.current.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
        booleanGroupRef.current = null;
      }
      if (cubeEnvTextureRef.current) {
        cubeEnvTextureRef.current.dispose();
        cubeEnvTextureRef.current = null;
      }
      if (defaultRoomEnvRef.current) {
        defaultRoomEnvRef.current.dispose();
        defaultRoomEnvRef.current = null;
      }
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // 2. Update 3D Printer Bed Visualization
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (bedGroupRef.current) {
      scene.remove(bedGroupRef.current);
      bedGroupRef.current.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      bedGroupRef.current = null;
    }

    if (!showBuildPlate) return;

    const bedGroup = new THREE.Group();
    const { widthMm, depthMm, heightMm } = bedConfig;

    // Bed Plate Geometry (e.g. textured spring steel PEI sheet)
    const plateGeom = new THREE.BoxGeometry(widthMm, 3, depthMm);
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x22262e,
      roughness: 0.85,
      metalness: 0.4,
    });
    const plateMesh = new THREE.Mesh(plateGeom, plateMat);
    plateMesh.position.set(0, -1.5, 0);
    plateMesh.receiveShadow = true;
    bedGroup.add(plateMesh);

    // Bed Print Safe Perimeter Wire
    const wireGeom = new THREE.EdgesGeometry(plateGeom);
    const wireMat = new THREE.LineBasicMaterial({ color: 0xff9500, linewidth: 2 });
    const wireMesh = new THREE.LineSegments(wireGeom, wireMat);
    wireMesh.position.set(0, -1.5, 0);
    bedGroup.add(wireMesh);

    // Bounding Box Height Scaffold (build volume outline)
    const volGeom = new THREE.BoxGeometry(widthMm, heightMm, depthMm);
    const volEdges = new THREE.EdgesGeometry(volGeom);
    const volMat = new THREE.LineBasicMaterial({
      color: 0x4a5568,
      transparent: true,
      opacity: 0.25,
    });
    const volScaffold = new THREE.LineSegments(volEdges, volMat);
    volScaffold.position.set(0, heightMm / 2, 0);
    bedGroup.add(volScaffold);

    // Bed leveling corner clips
    const clipGeom = new THREE.BoxGeometry(16, 6, 16);
    const clipMat = new THREE.MeshStandardMaterial({ color: 0xe87d0d, metalness: 0.8, roughness: 0.3 });
    const corners = [
      [-widthMm / 2 + 8, -depthMm / 2 + 8],
      [widthMm / 2 - 8, -depthMm / 2 + 8],
      [-widthMm / 2 + 8, depthMm / 2 - 8],
      [widthMm / 2 - 8, depthMm / 2 - 8],
    ];
    corners.forEach(([cx, cz]) => {
      const clip = new THREE.Mesh(clipGeom, clipMat);
      clip.position.set(cx, 0, cz);
      bedGroup.add(clip);
    });

    scene.add(bedGroup);
    bedGroupRef.current = bedGroup;
  }, [bedConfig, showBuildPlate]);

  // 3. Update Floor Grid visibility
  useEffect(() => {
    if (gridHelperRef.current) {
      gridHelperRef.current.visible = showFloorGrid;
    }
  }, [showFloorGrid]);

  // 4. Update Reconstructed Mesh in Scene
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (meshRef.current) {
      scene.remove(meshRef.current);
      meshRef.current = null;
    }
    if (wireframeMeshRef.current) {
      scene.remove(wireframeMeshRef.current);
      wireframeMeshRef.current = null;
    }

    if (!geometry) return;

    // Pick active material based on shading mode
    let activeMat: THREE.Material = solidMatRef.current!;

    if (shading === 'wireframe') {
      activeMat = wireMatRef.current!;
    } else if (shading === 'matcap') {
      matcapMatRef.current!.matcap = getProceduralMatCapTexture(matcapType);
      activeMat = matcapMatRef.current!;
    } else if (shading === 'material' || shading === 'rendered') {
      if (modelData?.material && pbrMatRef.current) {
        const hasVertexColors = Boolean(
          modelData.material.vertexColorsEnabled && geometry.getAttribute('color')
        );
        pbrMatRef.current.vertexColors = hasVertexColors;
        pbrMatRef.current.color.set(hasVertexColors ? '#ffffff' : modelData.material.baseColor);
        pbrMatRef.current.roughness = modelData.material.roughness;
        pbrMatRef.current.metalness = modelData.material.metalness;
        pbrMatRef.current.clearcoat = modelData.material.clearcoat ?? 0;
        pbrMatRef.current.needsUpdate = true;
      }
      activeMat = pbrMatRef.current!;
    } else if (shading === 'normals') {
      activeMat = normalMatRef.current!;
    } else if (shading === 'depth') {
      activeMat = depthMatRef.current!;
    } else if (shading === 'overhang_audit') {
      activeMat = overhangMatRef.current!;
    } else if (shading === 'slicer') {
      // Slicing mode clipping
      const zCut = (slicerState.activeLayer / Math.max(1, slicerState.totalLayers)) * (modelData?.dimensionsMm.height || 100);
      if (clippingPlaneRef.current) {
        clippingPlaneRef.current.constant = zCut;
      }
      const sliceMat = new THREE.MeshStandardMaterial({
        color: 0x00f2fe,
        roughness: 0.3,
        metalness: 0.2,
        clippingPlanes: clippingPlaneRef.current ? [clippingPlaneRef.current] : [],
        clipShadows: true,
      });
      activeMat = sliceMat;
    }

    const mesh = new THREE.Mesh(geometry, activeMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    // Position model centered on build plate (Z-up orientation for 3D printing)
    mesh.rotation.x = -Math.PI / 2; // Lay flat on build plate
    mesh.position.set(0, 0, 0);

    scene.add(mesh);
    meshRef.current = mesh;

    // Optional Wireframe Overlay (Topology lines over shaded surface)
    if (showWireframeOverlay && shading !== 'wireframe') {
      const wireEdges = new THREE.WireframeGeometry(geometry);
      const wireMat = new THREE.LineBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.25,
      });
      const wireOverlay = new THREE.LineSegments(wireEdges, wireMat);
      wireOverlay.rotation.x = -Math.PI / 2;
      scene.add(wireOverlay);
      wireframeMeshRef.current = wireOverlay;
    }
  }, [geometry, shading, matcapType, modelData, slicerState.activeLayer, slicerState.totalLayers, showWireframeOverlay]);

  // 5. Update Lighting Rig from Compositing settings
  useEffect(() => {
    if (keyLightRef.current) {
      keyLightRef.current.intensity = 1.8 * compositing.keyLightMultiplier;
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = 1.2 * compositing.rimLightMultiplier;
    }
    if (fillLightRef.current) {
      fillLightRef.current.intensity = 0.9 * compositing.ambientFillMultiplier;
    }
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = 1.1 + compositing.exposure * 0.4;
    }
  }, [compositing]);

  // 5b. Load & Apply Environment HDRI Cubemap via THREE.CubeTextureLoader
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const hdriId = compositing.environmentHdri || 'none';
    if (hdriId === 'none') {
      scene.background = new THREE.Color(0x1e1e1e);
      scene.backgroundBlurriness = 0;
      scene.backgroundIntensity = 1;
      if (defaultRoomEnvRef.current) {
        scene.environment = defaultRoomEnvRef.current;
      }
      return;
    }

    let cancelled = false;
    const faceUrls = getEnvironmentCubemapUrls(hdriId);
    const option = ENVIRONMENT_HDRI_OPTIONS.find((o) => o.id === hdriId);
    const loader = new THREE.CubeTextureLoader();

    loader.load(faceUrls, (loadedCube) => {
      if (cancelled) {
        loadedCube.dispose();
        return;
      }
      loadedCube.colorSpace = THREE.SRGBColorSpace;
      loadedCube.generateMipmaps = true;
      loadedCube.minFilter = THREE.LinearMipmapLinearFilter;

      if (cubeEnvTextureRef.current) {
        cubeEnvTextureRef.current.dispose();
      }
      cubeEnvTextureRef.current = loadedCube;

      scene.background = loadedCube;
      scene.backgroundBlurriness = option?.backgroundBlurriness ?? 0.06;
      scene.backgroundIntensity = option?.backgroundIntensity ?? 0.9;
      scene.environment = loadedCube;
    });

    return () => {
      cancelled = true;
    };
  }, [compositing.environmentHdri]);

  // 6. Sync Brush Cursor & Canvas Cursor Style with VertexPaint & Ruler states
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.domElement.style.cursor =
        rulerEnabled || vertexPaint?.enabled ? 'crosshair' : 'grab';
    }
    if (brushCursorRef.current) {
      if (!vertexPaint?.enabled || rulerEnabled) {
        brushCursorRef.current.visible = false;
      } else {
        brushCursorRef.current.scale.setScalar(Math.max(1, vertexPaint.brushRadiusMm));
        (brushCursorRef.current.material as THREE.MeshBasicMaterial).color.set(
          vertexPaint.toolMode === 'eyedropper' ? '#38bdf8' : vertexPaint.brushColor
        );
      }
    }
  }, [
    rulerEnabled,
    vertexPaint?.enabled,
    vertexPaint?.brushRadiusMm,
    vertexPaint?.brushColor,
    vertexPaint?.toolMode,
  ]);

  // 7. Sync 3D Ruler Markers & Measurement Line
  useEffect(() => {
    const markerA = rulerMarkerARef.current;
    const markerB = rulerMarkerBRef.current;
    const hoverMarker = rulerHoverMarkerRef.current;
    const line = rulerLineRef.current;

    if (hoverMarker && !rulerEnabled) {
      hoverMarker.visible = false;
    }

    const ptA = rulerMeasurement?.pointA;
    const ptB = rulerMeasurement?.pointB;

    if (markerA) {
      if (ptA) {
        markerA.position.set(ptA.x, ptA.y, ptA.z);
        markerA.visible = true;
      } else {
        markerA.visible = false;
      }
    }

    if (markerB) {
      if (ptB) {
        markerB.position.set(ptB.x, ptB.y, ptB.z);
        markerB.visible = true;
      } else {
        markerB.visible = false;
      }
    }

    if (line) {
      if (ptA && ptB) {
        const posAttr = line.geometry.attributes.position as THREE.BufferAttribute;
        posAttr.setXYZ(0, ptA.x, ptA.y, ptA.z);
        posAttr.setXYZ(1, ptB.x, ptB.y, ptB.z);
        posAttr.needsUpdate = true;
        line.visible = true;
      } else {
        line.visible = false;
      }
    }
  }, [rulerMeasurement, rulerEnabled]);

  // 8. Sync Auto-Rotate Turntable centered on the generated 3D model
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.autoRotate = Boolean(autoRotate);
    controls.autoRotateSpeed = 2.0;
    if (autoRotate) {
      getModelCenter(meshRef.current, _modelCenter);
      controls.target.copy(_modelCenter);
      controls.update();
    }
  }, [autoRotate, geometry]);

  // 9. Render Boolean Primitive Helper Meshes in Scene (aligned to Z-up model space)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (booleanGroupRef.current) {
      scene.remove(booleanGroupRef.current);
      booleanGroupRef.current.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      booleanGroupRef.current = null;
    }

    const visiblePrimitives = (booleanPrimitives || []).filter((p) => p.visibleInViewport);
    if (visiblePrimitives.length === 0) return;

    const rootGroup = new THREE.Group();
    rootGroup.rotation.x = -Math.PI / 2;
    rootGroup.position.set(0, 0, 0);

    for (const prim of visiblePrimitives) {
      const opColor =
        prim.operation === 'union'
          ? 0x10b981
          : prim.operation === 'difference'
          ? 0xf43f5e
          : 0x38bdf8;

      const primGroup = new THREE.Group();
      primGroup.position.set(prim.positionMm.x, prim.positionMm.y, prim.positionMm.z);
      primGroup.rotation.set(
        THREE.MathUtils.degToRad(prim.rotationDeg.x),
        THREE.MathUtils.degToRad(prim.rotationDeg.y),
        THREE.MathUtils.degToRad(prim.rotationDeg.z)
      );

      const solidGeom = createPrimitiveGeometry(prim);
      const fillMat = new THREE.MeshBasicMaterial({
        color: opColor,
        transparent: true,
        opacity: prim.enabled ? 0.1 : 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const fillMesh = new THREE.Mesh(solidGeom, fillMat);
      fillMesh.renderOrder = 5;
      primGroup.add(fillMesh);

      const wireGeom =
        prim.shape === 'sphere'
          ? new THREE.WireframeGeometry(solidGeom)
          : new THREE.EdgesGeometry(solidGeom, 18);
      const wireMat = new THREE.LineBasicMaterial({
        color: opColor,
        transparent: true,
        opacity: prim.enabled ? 0.85 : 0.95,
      });
      const wireLines = new THREE.LineSegments(wireGeom, wireMat);
      wireLines.renderOrder = 6;
      primGroup.add(wireLines);

      rootGroup.add(primGroup);
    }

    scene.add(rootGroup);
    booleanGroupRef.current = rootGroup;
  }, [booleanPrimitives]);

  // Camera Presets
  const setCameraPreset = useCallback((preset: 'front' | 'top' | 'right' | 'iso') => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const center = getModelCenter(meshRef.current, _modelCenter);
    const dist = 320;
    if (preset === 'front') {
      camera.position.set(center.x, center.y + 10, center.z + dist);
    } else if (preset === 'top') {
      camera.position.set(center.x, center.y + dist, center.z + 0.001);
    } else if (preset === 'right') {
      camera.position.set(center.x + dist, center.y + 10, center.z);
    } else {
      camera.position.set(center.x + 160, center.y + 140, center.z + 260);
    }
    controls.target.copy(center);
    controls.update();
  }, []);

  const toggleFullscreen = () => {
    if (!mountRef.current) return;
    if (!document.fullscreenElement) {
      mountRef.current.requestFullscreen().catch((err) => console.warn(err));
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch((err) => console.warn(err));
      setIsFullscreen(false);
    }
  };

  return (
    <div className="relative w-full h-full select-none overflow-hidden bg-[#1e1e1e]">
      {/* Three.js Canvas Container */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* Top-Left Viewport Header Info */}
      <div className="absolute top-2.5 sm:top-3 left-2.5 sm:left-4 flex flex-col items-start space-y-1.5 sm:space-y-2 z-10 pointer-events-none max-w-[54vw] sm:max-w-[55vw] md:max-w-none">
        <div className="flex items-center space-x-1.5 sm:space-x-2 bg-[#282828]/95 border border-[#3e3e3e] px-2 sm:px-3 py-1 sm:py-1.5 rounded text-[11px] sm:text-xs text-neutral-300 shadow-md max-w-full">
          <Box className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#e87d0d] shrink-0" />
          <span className="font-semibold text-white truncate">
            {modelData ? modelData.name : 'No Model Loaded'}
          </span>
          <span className="text-neutral-500 hidden sm:inline">|</span>
          <span className="text-neutral-400 capitalize hidden sm:inline whitespace-nowrap">
            {modelData?.geometryType.replace('_', ' ') || 'Watertight Solid'}
          </span>
          <span className="text-neutral-500 hidden sm:inline">|</span>
          <span className="text-[#e87d0d] font-mono text-[10px] sm:text-xs whitespace-nowrap shrink-0">
            {modelData ? `${modelData.dimensionsMm.width}×${modelData.dimensionsMm.depth}×${modelData.dimensionsMm.height}mm` : 'Metric'}
          </span>
        </div>

        {vertexPaint?.enabled && !rulerEnabled && (
          <div className="flex items-center space-x-1.5 sm:space-x-2 bg-[#1c2430]/95 border border-[#e87d0d]/70 px-2.5 py-1 sm:py-1.5 rounded text-[11px] sm:text-xs text-neutral-200 shadow-lg">
            {vertexPaint.toolMode === 'eyedropper' ? (
              <Pipette className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            ) : (
              <Paintbrush className="w-3.5 h-3.5 text-[#e87d0d] shrink-0" />
            )}
            <span className="font-semibold text-white whitespace-nowrap">
              {vertexPaint.toolMode === 'eyedropper' ? 'Eyedropper' : 'Vertex Paint'}
            </span>
            <span
              className="w-3 h-3 rounded-sm border border-white/40 inline-block shrink-0"
              style={{ backgroundColor: vertexPaint.brushColor }}
            />
            <span className="text-neutral-400 hidden sm:inline">
              {vertexPaint.toolMode === 'eyedropper'
                ? 'Click mesh vertex to sample color'
                : 'Drag mesh to paint · 2-finger pinch/pan to orbit'}
            </span>
          </div>
        )}

        {(rulerEnabled || rulerMeasurement?.pointA) && (
          <div className="pointer-events-auto flex items-center space-x-1.5 sm:space-x-2 bg-[#13252e]/95 border border-cyan-500/70 px-2.5 py-1 sm:py-1.5 rounded text-[11px] sm:text-xs text-neutral-200 shadow-lg">
            <Ruler className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="font-semibold text-white hidden sm:inline">3D Ruler</span>
            <span className="text-cyan-300 font-mono whitespace-nowrap">
              {rulerMeasurement?.distanceMm !== null && rulerMeasurement?.distanceMm !== undefined
                ? `${rulerMeasurement.distanceMm.toFixed(2)} mm`
                : rulerMeasurement?.pointA
                ? 'Tap 2nd point'
                : 'Tap 1st point'}
            </span>
            {onClearRuler && (rulerMeasurement?.pointA || rulerMeasurement?.pointB) && (
              <button
                type="button"
                onClick={onClearRuler}
                className="text-neutral-400 hover:text-white pl-1"
                title="Clear Ruler Measurement"
                aria-label="Clear Ruler"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mobile Top-Right Compact Utility Bar (< md) */}
      <div className="md:hidden absolute top-2.5 right-2.5 z-20 flex flex-col items-end space-y-1.5">
        <div className="flex items-center space-x-1 bg-[#282828]/95 border border-[#3e3e3e] p-1 rounded-md shadow-lg">
          {onToggleAutoRotate && (
            <button
              type="button"
              onClick={onToggleAutoRotate}
              aria-pressed={autoRotate}
              aria-label="Auto-Rotate Camera"
              className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded transition ${
                autoRotate
                  ? 'bg-[#e87d0d] text-white shadow'
                  : 'text-neutral-300 hover:bg-[#383838]'
              }`}
              title="Auto-Rotate Camera"
            >
              <RotateCw className={`w-4 h-4 ${autoRotate ? 'animate-[spin_4s_linear_infinite]' : ''}`} />
            </button>
          )}

          {onToggleRuler && (
            <button
              type="button"
              onClick={onToggleRuler}
              aria-pressed={rulerEnabled}
              aria-label="3D Ruler Tool"
              className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded transition ${
                rulerEnabled
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-neutral-300 hover:bg-[#383838]'
              }`}
              title="3D Ruler Tool"
            >
              <Ruler className="w-4 h-4" />
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMobileCamMenu((prev) => !prev)}
              aria-label="Camera View Presets"
              className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded transition ${
                showMobileCamMenu ? 'bg-[#3e3e3e] text-white' : 'text-neutral-300 hover:bg-[#383838]'
              }`}
              title="Camera Views"
            >
              <Camera className="w-4 h-4" />
            </button>

            {showMobileCamMenu && (
              <div className="absolute right-0 mt-1.5 w-36 bg-[#282828] border border-[#3e3e3e] rounded-lg shadow-2xl p-1.5 z-30 grid grid-cols-2 gap-1 text-[11px] font-mono">
                <button
                  onClick={() => {
                    setCameraPreset('front');
                    setShowMobileCamMenu(false);
                  }}
                  className="py-2 bg-[#333] hover:bg-[#444] text-neutral-200 rounded text-center"
                >
                  Front
                </button>
                <button
                  onClick={() => {
                    setCameraPreset('top');
                    setShowMobileCamMenu(false);
                  }}
                  className="py-2 bg-[#333] hover:bg-[#444] text-neutral-200 rounded text-center"
                >
                  Top
                </button>
                <button
                  onClick={() => {
                    setCameraPreset('right');
                    setShowMobileCamMenu(false);
                  }}
                  className="py-2 bg-[#333] hover:bg-[#444] text-neutral-200 rounded text-center"
                >
                  Right
                </button>
                <button
                  onClick={() => {
                    setCameraPreset('iso');
                    setShowMobileCamMenu(false);
                  }}
                  className="py-2 bg-[#333] hover:bg-[#444] text-neutral-200 rounded text-center"
                >
                  Iso
                </button>
              </div>
            )}
          </div>

          {onOpenMobileInspector && (
            <button
              type="button"
              onClick={onOpenMobileInspector}
              aria-label="Open Scene & Material Inspector"
              className="min-w-[34px] min-h-[34px] px-2 flex items-center justify-center space-x-1 rounded bg-[#e87d0d] text-white font-medium text-[11px] shadow"
              title="Open Inspector & Material Library"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Dock</span>
            </button>
          )}
        </div>
      </div>

      {/* Desktop Top-Right Blender Shading & Gizmo Controls (md+) */}
      <div className="hidden md:flex absolute top-3 right-4 flex-col items-end space-y-2 z-10">
        {/* Shading Pills */}
        <div className="flex items-center space-x-1 bg-[#282828]/95 border border-[#3e3e3e] p-1 rounded-md shadow-lg text-xs">
          <button
            onClick={() => setShading('wireframe')}
            title="Wireframe Shading (Z 4)"
            className={`px-2 py-1 rounded transition flex items-center space-x-1 ${
              shading === 'wireframe'
                ? 'bg-[#e87d0d] text-white font-medium'
                : 'text-neutral-300 hover:bg-[#383838]'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>Wire</span>
          </button>

          <button
            onClick={() => setShading('solid')}
            title="Solid Clay Shading"
            className={`px-2 py-1 rounded transition flex items-center space-x-1 ${
              shading === 'solid'
                ? 'bg-[#e87d0d] text-white font-medium'
                : 'text-neutral-300 hover:bg-[#383838]'
            }`}
          >
            <Rotate3d className="w-3.5 h-3.5" />
            <span>Solid</span>
          </button>

          <button
            onClick={() => setShading('matcap')}
            title="MatCap Shading"
            className={`px-2 py-1 rounded transition flex items-center space-x-1 ${
              shading === 'matcap'
                ? 'bg-[#e87d0d] text-white font-medium'
                : 'text-neutral-300 hover:bg-[#383838]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>MatCap</span>
          </button>

          <button
            onClick={() => setShading('rendered')}
            title="Rendered Cycles Studio"
            className={`px-2 py-1 rounded transition flex items-center space-x-1 ${
              shading === 'rendered'
                ? 'bg-[#e87d0d] text-white font-medium'
                : 'text-neutral-300 hover:bg-[#383838]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Render</span>
          </button>

          <button
            onClick={() => setShading('overhang_audit')}
            title="3D Print Overhang Heatmap"
            className={`px-2 py-1 rounded transition flex items-center space-x-1 ${
              shading === 'overhang_audit'
                ? 'bg-red-600 text-white font-medium'
                : 'text-neutral-300 hover:bg-[#383838]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Overhangs</span>
          </button>

          <button
            onClick={() => setShading('slicer')}
            title="Slicer Toolpath View"
            className={`px-2 py-1 rounded transition flex items-center space-x-1 ${
              shading === 'slicer'
                ? 'bg-cyan-600 text-white font-medium'
                : 'text-neutral-300 hover:bg-[#383838]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-cyan-300" />
            <span>Slicer</span>
          </button>
        </div>

        {/* MatCap selector dropdown when in MatCap mode */}
        {shading === 'matcap' && (
          <div className="flex items-center space-x-1 bg-[#282828] border border-[#3e3e3e] px-2 py-1 rounded text-xs text-neutral-200">
            <span className="text-neutral-400">MatCap:</span>
            {(['red_wax', 'clay', 'pearl', 'chrome', 'jade', 'zebra'] as MatCapType[]).map((t) => (
              <button
                key={t}
                onClick={() => setMatcapType(t)}
                className={`px-1.5 py-0.5 rounded capitalize ${
                  matcapType === t ? 'bg-[#e87d0d] text-white font-semibold' : 'hover:bg-[#383838]'
                }`}
              >
                {t.replace('_', ' ')}
              </button>
            ))}
          </div>
        )}

        {/* 3D Axis Navigation Gizmo Box */}
        <div className="flex flex-col items-center bg-[#282828]/95 border border-[#3e3e3e] p-2 rounded-lg shadow-lg">
          <div className="text-[10px] uppercase font-mono tracking-wider text-neutral-400 mb-1">
            Camera Views
          </div>
          <div className="grid grid-cols-2 gap-1 text-[11px]">
            <button
              onClick={() => setCameraPreset('front')}
              className="px-2 py-1 bg-[#333] hover:bg-[#444] text-neutral-200 rounded text-center font-mono"
              title="Front View (Numpad 1)"
            >
              Front [1]
            </button>
            <button
              onClick={() => setCameraPreset('top')}
              className="px-2 py-1 bg-[#333] hover:bg-[#444] text-neutral-200 rounded text-center font-mono"
              title="Top View (Numpad 7)"
            >
              Top [7]
            </button>
            <button
              onClick={() => setCameraPreset('right')}
              className="px-2 py-1 bg-[#333] hover:bg-[#444] text-neutral-200 rounded text-center font-mono"
              title="Right View (Numpad 3)"
            >
              Right [3]
            </button>
            <button
              onClick={() => setCameraPreset('iso')}
              className="px-2 py-1 bg-[#333] hover:bg-[#444] text-neutral-200 rounded text-center font-mono"
              title="Isometric / Reset"
            >
              Iso [0]
            </button>
          </div>
        </div>

        {/* Viewport Toggles: Floor Grid, Build Bed, Wireframe overlay */}
        <div className="flex items-center space-x-1 bg-[#282828]/90 border border-[#3e3e3e] p-1 rounded text-xs text-neutral-300">
          <button
            onClick={() => setShowBuildPlate(!showBuildPlate)}
            className={`p-1.5 rounded transition ${
              showBuildPlate ? 'bg-[#3b4554] text-cyan-400' : 'text-neutral-400 hover:bg-[#383838]'
            }`}
            title="Toggle 3D Print Build Plate"
          >
            <Layers className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowFloorGrid(!showFloorGrid)}
            className={`p-1.5 rounded transition ${
              showFloorGrid ? 'bg-[#3b4554] text-amber-400' : 'text-neutral-400 hover:bg-[#383838]'
            }`}
            title="Toggle Floor Grid"
          >
            <Grid className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowWireframeOverlay(!showWireframeOverlay)}
            className={`p-1.5 rounded transition ${
              showWireframeOverlay ? 'bg-[#3b4554] text-emerald-400' : 'text-neutral-400 hover:bg-[#383838]'
            }`}
            title="Toggle Wireframe Overlay"
          >
            <Eye className="w-4 h-4" />
          </button>

          {onToggleRuler && (
            <button
              type="button"
              onClick={onToggleRuler}
              aria-pressed={rulerEnabled}
              aria-label="3D Ruler Tool"
              className={`p-1.5 rounded transition ${
                rulerEnabled
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-neutral-400 hover:bg-[#383838] hover:text-cyan-300'
              }`}
              title="3D Ruler Tool (Click two points to measure mm)"
            >
              <Ruler className="w-4 h-4" />
            </button>
          )}

          {onToggleAutoRotate && (
            <button
              type="button"
              onClick={onToggleAutoRotate}
              aria-pressed={autoRotate}
              aria-label="Auto-Rotate Camera"
              className={`p-1.5 rounded transition ${
                autoRotate
                  ? 'bg-[#e87d0d] text-white shadow'
                  : 'text-neutral-400 hover:bg-[#383838] hover:text-[#e87d0d]'
              }`}
              title="Auto-Rotate Camera Around Model (Turntable)"
            >
              <RotateCw className={`w-4 h-4 ${autoRotate ? 'animate-[spin_4s_linear_infinite]' : ''}`} />
            </button>
          )}

          {onOpenMobileInspector && (
            <button
              type="button"
              onClick={onOpenMobileInspector}
              aria-label="Open Scene & Material Inspector"
              className="lg:hidden px-2 py-1 rounded bg-[#e87d0d] text-white font-medium flex items-center space-x-1"
              title="Open Inspector & Material Library"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Dock</span>
            </button>
          )}

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded text-neutral-400 hover:bg-[#383838] hover:text-white"
            title="Toggle Viewport Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Bottom Thumb-Zone Shading & Overlay Strip (< md) */}
      <div className="md:hidden absolute bottom-2.5 left-1/2 -translate-x-1/2 max-w-[95vw] z-10 flex flex-col items-center space-y-1.5">
        {shading === 'matcap' && (
          <div className="flex items-center space-x-1 bg-[#282828]/95 border border-[#3e3e3e] px-2 py-1 rounded-md text-[11px] text-neutral-200 max-w-full overflow-x-auto no-scrollbar">
            {(['red_wax', 'clay', 'pearl', 'chrome', 'jade', 'zebra'] as MatCapType[]).map((t) => (
              <button
                key={t}
                onClick={() => setMatcapType(t)}
                className={`px-2 py-1 rounded capitalize whitespace-nowrap shrink-0 ${
                  matcapType === t ? 'bg-[#e87d0d] text-white font-semibold' : 'hover:bg-[#383838]'
                }`}
              >
                {t.replace('_', ' ')}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center space-x-1 bg-[#282828]/95 border border-[#3e3e3e] p-1 rounded-lg shadow-xl text-[11px] max-w-full overflow-x-auto no-scrollbar">
          <button
            onClick={() => setShading('wireframe')}
            className={`min-h-[34px] px-2.5 py-1 rounded transition flex items-center space-x-1 whitespace-nowrap shrink-0 ${
              shading === 'wireframe' ? 'bg-[#e87d0d] text-white font-medium' : 'text-neutral-300'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>Wire</span>
          </button>
          <button
            onClick={() => setShading('solid')}
            className={`min-h-[34px] px-2.5 py-1 rounded transition flex items-center space-x-1 whitespace-nowrap shrink-0 ${
              shading === 'solid' ? 'bg-[#e87d0d] text-white font-medium' : 'text-neutral-300'
            }`}
          >
            <Rotate3d className="w-3.5 h-3.5" />
            <span>Solid</span>
          </button>
          <button
            onClick={() => setShading('matcap')}
            className={`min-h-[34px] px-2.5 py-1 rounded transition flex items-center space-x-1 whitespace-nowrap shrink-0 ${
              shading === 'matcap' ? 'bg-[#e87d0d] text-white font-medium' : 'text-neutral-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>MatCap</span>
          </button>
          <button
            onClick={() => setShading('rendered')}
            className={`min-h-[34px] px-2.5 py-1 rounded transition flex items-center space-x-1 whitespace-nowrap shrink-0 ${
              shading === 'rendered' ? 'bg-[#e87d0d] text-white font-medium' : 'text-neutral-300'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Render</span>
          </button>
          <button
            onClick={() => setShading('overhang_audit')}
            className={`min-h-[34px] px-2.5 py-1 rounded transition flex items-center space-x-1 whitespace-nowrap shrink-0 ${
              shading === 'overhang_audit' ? 'bg-red-600 text-white font-medium' : 'text-neutral-300'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Overhang</span>
          </button>
          <button
            onClick={() => setShading('slicer')}
            className={`min-h-[34px] px-2.5 py-1 rounded transition flex items-center space-x-1 whitespace-nowrap shrink-0 ${
              shading === 'slicer' ? 'bg-cyan-600 text-white font-medium' : 'text-neutral-300'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-cyan-300" />
            <span>Slicer</span>
          </button>

          <div className="w-px h-5 bg-[#444] shrink-0 mx-0.5" />

          <button
            onClick={() => setShowBuildPlate(!showBuildPlate)}
            className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded transition shrink-0 ${
              showBuildPlate ? 'bg-[#3b4554] text-cyan-400' : 'text-neutral-400'
            }`}
            title="Toggle Build Plate"
          >
            <Layers className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowFloorGrid(!showFloorGrid)}
            className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded transition shrink-0 ${
              showFloorGrid ? 'bg-[#3b4554] text-amber-400' : 'text-neutral-400'
            }`}
            title="Toggle Floor Grid"
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowWireframeOverlay(!showWireframeOverlay)}
            className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded transition shrink-0 ${
              showWireframeOverlay ? 'bg-[#3b4554] text-emerald-400' : 'text-neutral-400'
            }`}
            title="Toggle Wireframe Overlay"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={toggleFullscreen}
            className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded text-neutral-300 shrink-0"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Slicer Quick Overlay Banner when in Slicer mode */}
      {shading === 'slicer' && (
        <div className="absolute bottom-16 md:bottom-6 left-1/2 transform -translate-x-1/2 max-w-[92vw] bg-[#20252e]/95 border border-cyan-500/40 rounded-lg px-3 sm:px-4 py-1.5 sm:py-2 flex items-center space-x-2 sm:space-x-4 shadow-xl z-20">
          <div className="flex items-center space-x-1.5 sm:space-x-2 text-cyan-400 font-mono text-[11px] sm:text-xs whitespace-nowrap">
            <Layers className="w-4 h-4 shrink-0" />
            <span>Layer: {slicerState.activeLayer}/{slicerState.totalLayers}</span>
            <span className="text-neutral-500">|</span>
            <span>{(slicerState.activeLayer * slicerState.layerHeightMm).toFixed(2)} mm</span>
          </div>
          <span className="text-xs text-neutral-300 hidden sm:inline">
            Cross-section toolpath clipping active
          </span>
        </div>
      )}
    </div>
  );
};
