import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CameraAnimator } from '../camera_animator';
import type { ParameterManager } from '../managers/ParameterManager';
import type { PathMode } from '../ui/PathPanel';
import type { CameraPreset } from '../location_presets';

export interface SceneUniforms {
  time: { value: number };
  phaseMix: { value: number };
  dyingMix: { value: number };
  fromPathMode: { value: number };
  toPathMode: { value: number };
  extraPathMode: { value: number };
  pathMix: { value: number };
  glow: { value: number | boolean };
  fade: { value: number };
  superOpacity: { value: number };
  superScale: { value: number };
}

export interface SceneContext {
  container: HTMLElement;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  uniforms: SceneUniforms;
  parameterManager: ParameterManager;
  cameraAnimator: CameraAnimator;
  pathPanel: { setMode: (m: PathMode, duration?: number) => void };
  presets: {
    overview?: CameraPreset;
    closeUp?: CameraPreset;
  };
  lockCameraToPreset: (preset?: CameraPreset) => void;
}

export interface IScene {
  init(context: SceneContext): void;
  start(): void;
  stop(): void;
  dispose(): void;
}
