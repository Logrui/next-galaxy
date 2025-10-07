'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { fragmentSource, vertexSource } from './shaders';
import { CAMERA_PRESETS } from './location_presets';
import { createCameraAnimator, CameraAnimator } from './camera_animator';
import { createUniforms } from './core/createUniforms';
import { createMaterial } from './core/createMaterial';
import { createPointCloud } from './core/createPointCloud';
import { createDebugGUI } from './core/createDebugGUI';
import { ParticleSystemState } from './types';
import type { PathMode } from './ui/PathPanel';

// Manager system imports
import { useGalaxyStateManager } from './hooks/useGalaxyStateManager';
import { SceneManager } from './managers/SceneManager';
import { AnimationManager } from './managers/AnimationManager';
import { InteractionManager } from './managers/InteractionManager';
import { ParameterManager } from './managers/ParameterManager';
import { UIManager } from './managers/UIManager';

// Refactored panel imports
import { CameraInfoPanel } from './ui/CameraInfoPanel';
import { PresetButtonsPanel } from './ui/PresetButtonsPanel';
import { PhasePanel } from './ui/PhasePanel';
import { StatusPanel } from './ui/StatusPanel';
import { PathPanel } from './ui/PathPanel';

const ENABLE_INTRO_SEQUENCE = true;
// Scenes
import { Intro } from './scenes/Intro';
import type { SceneContext } from './scenes/Scene';

interface GalaxyCanvasProps {
  loadingParticleState?: ParticleSystemState;
}

export default function GalaxyCanvas({ loadingParticleState }: GalaxyCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isClient, setIsClient] = useState(false);
  const cameraAnimatorRef = useRef<CameraAnimator | null>(null);
  const loadingParticleStateRef = useRef<ParticleSystemState | null>(null);
  const introReadyRef = useRef(false);
  const introTriggeredRef = useRef(false);
  const startIntroFnRef = useRef<() => void>(() => {});
  const currentSceneRef = useRef<{ stop: () => void; dispose: () => void } | null>(null);
  const currentSceneNameRef = useRef<string>('Loading');
  const currentPresetNameRef = useRef<string | null>(null);
  // Guard to avoid double init in React 18 StrictMode dev (mount -> unmount -> remount)
  const didInitRef = useRef(false);

  // Initialize GalaxyStateManager (NEW - manager system)
  const stateManager = useGalaxyStateManager({
    interactionMode: 'free',
    isInitialized: false,
    loadingProgress: 0,
  });

  const tryStartIntro = useCallback(() => {
    if (!ENABLE_INTRO_SEQUENCE) return;
    if (introTriggeredRef.current) return;
    if (!introReadyRef.current) return;
    if (!loadingParticleStateRef.current) return;
    introTriggeredRef.current = true;
    startIntroFnRef.current();
  }, []);

  // Hydration-safe effect
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Store particle handoff for forthcoming transitions without triggering unnecessary re-renders
  useEffect(() => {
    if (loadingParticleState) {
      loadingParticleStateRef.current = loadingParticleState;
      tryStartIntro();
    }
  }, [loadingParticleState, tryStartIntro]);

  useEffect(() => {
    if (!isClient) return;
    if(didInitRef.current){
      return; // Prevent re-initialization (avoids camera reset after intro)
    }
    didInitRef.current = true;
    introReadyRef.current = false;
    introTriggeredRef.current = false;
    
    const el = containerRef.current;
    if (!el) return;

    // Initialize SceneManager (NEW - replaces manual Three.js setup)
    const sceneManager = new SceneManager(el);
    const renderer = sceneManager.getRenderer();
    const scene = sceneManager.getScene();
    const camera = sceneManager.getCamera();
    const controls = sceneManager.getControls();

    // Configure renderer for galaxy scene
    renderer.autoClear = false;

    // Apply Start preset if available, otherwise fall back to Overview
    const startPreset = CAMERA_PRESETS.find(p => p.name === 'Start');
    const overviewPresetForInit = CAMERA_PRESETS.find(p => p.name === 'Overview');
    if (startPreset) {
      camera.position.set(startPreset.position.x, startPreset.position.y, startPreset.position.z);
      currentPresetNameRef.current = startPreset.name;
    } else if (overviewPresetForInit) {
      camera.position.set(overviewPresetForInit.position.x, overviewPresetForInit.position.y, overviewPresetForInit.position.z);
      currentPresetNameRef.current = overviewPresetForInit.name;
    } else {
      camera.position.set(-122.1, 246.1, 390.5);
      currentPresetNameRef.current = null;
    }

    // Initialize camera animator
    const cameraAnimator = createCameraAnimator(camera, controls);
    cameraAnimatorRef.current = cameraAnimator;

    // Ensure target reflects Start preset
    if (startPreset) {
      controls.target.set(startPreset.target.x, startPreset.target.y, startPreset.target.z);
      controls.update();
    }

    // Custom intro sequence replaces previous single auto camera move.
    const overviewPreset = CAMERA_PRESETS.find(p => p.name === 'Overview');
    const closeUpPreset = CAMERA_PRESETS.find(p => /close( |-)up/i.test(p.name) || p.name === 'Close Up' || p.name === 'CloseUp');

    const lockCameraToPreset = (preset = overviewPreset) => {
      if (!preset) {
        return;
      }
      if (cameraAnimator.isAnimating()) {
        cameraAnimator.stopAnimation();
      }
      camera.position.set(preset.position.x, preset.position.y, preset.position.z);
      controls.target.set(preset.target.x, preset.target.y, preset.target.z);
      controls.update();
      
      // Safely call saveState if available (wrapped in try-catch for initialization issues)
      try {
        const maybeSave = (controls as unknown as { saveState?: () => void }).saveState;
        if (typeof maybeSave === 'function') {
          maybeSave();
        }
      } catch (e) {
        // Ignore saveState errors during initialization
      }
      
      // Update current preset tracker
      currentPresetNameRef.current = preset.name;
    };

    // Uniforms & material
    const uniforms = createUniforms();
    const material = createMaterial({ vertexShader: vertexSource, fragmentShader: fragmentSource, uniforms });

    // Point cloud
    const { points, geometry: geo } = createPointCloud({ phase: 'nebula', count: 32768, extent: 300, material });
    scene.add(points);

    // Central sphere
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(11, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0x000000 })
    );
    scene.add(sphere);

    // Raycaster setup
    const debugSphere = new THREE.Mesh(
      new THREE.SphereGeometry(10, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0x000000 })
    );
    scene.add(debugSphere);

    // Invisible plane for mouse projection
    const invisiblePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1000, 1000),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 })
    );
    invisiblePlane.rotation.x = -Math.PI / 2;
    invisiblePlane.visible = false;
    scene.add(invisiblePlane);

    // Debug GUI (closed by default to avoid overlapping custom panels)
  const { gui, settings, dispose: disposeGUI } = createDebugGUI({ uniforms, camera, controls });
  gui.open(); // Open by default so controls are visible on load

    // Initialize ParameterManager (NEW - manages shader parameters with GSAP transitions)
    const parameterManager = new ParameterManager(uniforms, stateManager);

    // Initialize AnimationManager (NEW - replaces createAnimationLoop)
    const animationManager = new AnimationManager();
    animationManager.start();

    // Initialize InteractionManager (NEW - replaces createInteraction)
    const interactionManager = new InteractionManager(sceneManager, stateManager);
    interactionManager.setMode('free'); // Default to free mode

    // Initialize UIManager (NEW - manages all UI panels)
    const uiManager = new UIManager(el, stateManager, sceneManager);

    // Create and register all panels (NEW - using Panel base class)
    // IMPORTANT: Create panels BEFORE texture loading so they're available in renderCallback
    const cameraInfoPanel = new CameraInfoPanel(el);
    uiManager.addPanel('cameraInfo', cameraInfoPanel, {
      dock: 'top-left', offsetX: 20, offsetY: 20, minWidth: 200, order: 0, stackGroup: 'left-top', gap: 20
    });

    const presetButtonsPanel = new PresetButtonsPanel(el, cameraAnimator);
    // Override preset buttons to track current preset
    const originalButtons = presetButtonsPanel['buttons'];
    if (originalButtons) {
      originalButtons.forEach((btn: HTMLButtonElement) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.preset || '0', 10);
          currentPresetNameRef.current = CAMERA_PRESETS[idx].name;
        });
      });
    }
    uiManager.addPanel('presetButtons', presetButtonsPanel, {
      dock: 'top-left', offsetX: 20, offsetY: 20, minWidth: 240, order: 1, stackGroup: 'left-top', gap: 20
    });

    const phasePanel = new PhasePanel(el, {
      getPhaseMix: () => uniforms.phaseMix.value,
      getDyingMix: () => uniforms.dyingMix.value,
      animatePhase: (target: number, duration?: number) => {
        parameterManager.transitionToParameters({ phaseMix: target }, duration);
      },
      animateDying: (target: number, duration?: number) => {
        parameterManager.transitionToParameters({ dyingMix: target }, duration);
      },
    });
    uiManager.addPanel('phase', phasePanel, {
      dock: 'top-left', offsetX: 20, offsetY: 20, minWidth: 420, maxWidth: 420, order: 0, stackGroup: 'left-top', gap: 20
    });

    const pathPanel = new PathPanel(el, {
      getMode: () => uniforms.toPathMode.value as PathMode,
      setMode: (m: PathMode, duration = 1400) => {
        // Path transition with fromPath/toPath logic (matches original animatePathTransition)
        const startMode = uniforms.toPathMode.value;
        if (startMode === m) return; // Already at target mode
        
        uniforms.fromPathMode.value = startMode;
        uniforms.toPathMode.value = m;
        uniforms.pathMix.value = 0.0;
        
        // Animate pathMix from 0 to 1 for smooth transition
        const startTime = performance.now();
        
        const animatePathMix = (now: number) => {
          const elapsed = now - startTime;
          const t = Math.min(1, elapsed / duration);
          const eased = t * t * (3 - 2 * t); // smoothstep easing
          
          uniforms.pathMix.value = eased;
          
          if (t < 1) {
            requestAnimationFrame(animatePathMix);
          } else {
            // Finalize: set all references to target mode
            uniforms.extraPathMode.value = m;
            uniforms.fromPathMode.value = m;
            uniforms.toPathMode.value = m;
            uniforms.pathMix.value = 1.0;
          }
        };
        
        requestAnimationFrame(animatePathMix);
      },
    });
    uiManager.addPanel('path', pathPanel, {
      dock: 'top-left', offsetX: 20, offsetY: 20, minWidth: 340, order: 2, stackGroup: 'left-top', gap: 20
    });

    const statusPanel = new StatusPanel(el, {
      getPhaseMix: () => uniforms.phaseMix.value,
      getDyingMix: () => uniforms.dyingMix.value,
      getFromPath: () => uniforms.fromPathMode.value as PathMode,
      getToPath: () => uniforms.toPathMode.value as PathMode,
      getPathMix: () => uniforms.pathMix.value,
      getCurrentPresetName: () => currentPresetNameRef.current,
      getCurrentScene: () => currentSceneNameRef.current,
    });
    uiManager.addPanel('status', statusPanel, {
      dock: 'top-center', offsetY: 20, minWidth: 260, order: 0, stackGroup: 'top-center', gap: 16
    });

    // Show all panels
    uiManager.showPanel('cameraInfo');
    uiManager.showPanel('presetButtons');
    uiManager.showPanel('phase');
    uiManager.showPanel('path');
    uiManager.showPanel('status');
    
    // Force initial panel updates
    cameraInfoPanel.update({ camera, controls });
    statusPanel.update({});
    phasePanel.update({});
    pathPanel.update({});

    // Helper to check if camera is close to a preset
    const isCameraAtPreset = (presetName: string | null): boolean => {
      if (!presetName) return false;
      const preset = CAMERA_PRESETS.find(p => p.name === presetName);
      if (!preset) return false;
      
      const positionDiff = camera.position.distanceTo(new THREE.Vector3(preset.position.x, preset.position.y, preset.position.z));
      const targetDiff = controls.target.distanceTo(new THREE.Vector3(preset.target.x, preset.target.y, preset.target.z));
      
      // Threshold: within 5 units is considered "at preset"
      return positionDiff < 5 && targetDiff < 5;
    };

    // Always keep UI panels in sync with live values, independent of asset loading
    const removeUIPanelsUpdate = animationManager.addFrameCallback(() => {
      controls.update();
      
      // Detect free camera movement
      if (currentPresetNameRef.current && !cameraAnimator.isAnimating()) {
        if (!isCameraAtPreset(currentPresetNameRef.current)) {
          currentPresetNameRef.current = null; // Switch to free camera
        }
      }
      
      cameraInfoPanel.update({ camera, controls });
      statusPanel.update({});
      phasePanel.update({});
      pathPanel.update({});
    });

    // Textures from Next public/
    const loader = new THREE.TextureLoader();
    loader.load('/scale-texture.png', (tex) => {
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
      material.uniforms.scaleTex.value = tex;
    });
    loader.load('/color-tiles.png', (tex) => {
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
      material.uniforms.color.value = tex;
    });

    new EXRLoader().load('/ani-tiles.exr', (texture) => {
      texture.generateMipmaps = false;
      texture.minFilter = THREE.NearestFilter;
      texture.magFilter = THREE.NearestFilter;
      material.uniforms.posTex.value = texture;
      
      // Register animation callbacks (NEW - replaces createAnimationLoop)
      const renderCallback = (deltaTime: number) => {
        // Controls + panel updates handled by UI frame callback above
        
        // Update uniforms time (FIXED: use constant 0.05 per frame like original)
        uniforms.time.value += 0.05;
        
        // Sync debug GUI settings to uniforms (FIXED: restore GUI sync)
        uniforms.fdAlpha.value = settings.fdAlpha;
        uniforms.superScale.value = settings.superScale;
        
        // Sync camera position to GUI settings (for GUI display)
        settings.cameraX = camera.position.x;
        settings.cameraY = camera.position.y;
        settings.cameraZ = camera.position.z;
        settings.targetX = controls.target.x;
        settings.targetY = controls.target.y;
        settings.targetZ = controls.target.z;
        
        // Dual-pass rendering for smooth particles (FIXED: restore glow pass)
        // Pass 1: Glow layer
        renderer.clear();
        material.uniforms.glow.value = 1;
        material.uniforms.superOpacity.value = settings.fdAlpha;
        material.uniforms.superScale.value = settings.superScale;
        renderer.render(scene, camera);
        
        // Pass 2: Main layer (over glow)
        renderer.clearDepth();
        material.uniforms.glow.value = 0;
        material.uniforms.fade.value = settings.progress;
        material.uniforms.superOpacity.value = 1;
        renderer.render(scene, camera);
      };
      animationManager.addFrameCallback(renderCallback);
      
      introReadyRef.current = true;
      if (ENABLE_INTRO_SEQUENCE) {
        tryStartIntro();
      }
    });

    // NOTE: Window resize is now handled automatically by SceneManager
    // NOTE: Animation loop is now handled by AnimationManager
    // NOTE: Panel lifecycle is now handled by UIManager
    // NOTE: Panels are created early (before texture loading) so they're available in renderCallback

    // Prepare and register Intro scene
    const sceneContext: SceneContext = {
      container: el,
      camera,
      controls,
      uniforms,
      parameterManager,
      cameraAnimator,
      pathPanel,
      presets: { overview: overviewPreset, closeUp: closeUpPreset },
      lockCameraToPreset,
    };
    const introScene = new Intro();
    introScene.init(sceneContext);
    currentSceneRef.current = introScene;
    currentSceneNameRef.current = 'Intro';
    function startIntro() { 
      currentSceneNameRef.current = 'Intro (Active)';
      // Intro starts at Close Up preset
      currentPresetNameRef.current = closeUpPreset?.name || null;
      introScene.start();
      
      // After intro camera animation to Overview completes (12 seconds), preset is set by lockCameraToPreset
      // After full intro completes (13 seconds), switch to Main scene
      setTimeout(() => {
        currentSceneNameRef.current = 'Main';
      }, 13000);
    }
    startIntroFnRef.current = startIntro;
  // Defer startIntro until after core textures/loop ready and Begin clicked

  // Initialize phase panel visual state to Galaxy (prevent unwanted nebula morph)
  phasePanel.setPhase('galaxy');

    // Add to cleanup
    return () => {
      introReadyRef.current = false;
      introTriggeredRef.current = false;
      loadingParticleStateRef.current = null;
      
      // Manager cleanup (NEW)
      animationManager.dispose();
      interactionManager.dispose();
      parameterManager.dispose();
      uiManager.dispose(); // Handles all panel cleanup
  try { removeUIPanelsUpdate(); } catch {}
      
      disposeGUI();
      if (cameraAnimatorRef.current) {
        cameraAnimatorRef.current.dispose();
      }
      // SceneManager handles renderer, scene, camera, controls disposal
      sceneManager.dispose();
      // Still need to manually dispose geometry and material (not managed by SceneManager yet)
      geo.dispose();
      material.dispose();
      if (currentSceneRef.current) {
        try { currentSceneRef.current.stop(); } catch {}
        try { currentSceneRef.current.dispose(); } catch {}
        currentSceneRef.current = null;
      }
    };
  }, [isClient, tryStartIntro, stateManager]);

  if (!isClient) {
    return <div style={{ width: '100%', height: '100vh', background: '#000' }} />;
  }

  return <div ref={containerRef} style={{ width: '100%', height: '100vh', background: '#000' }} />;
}
