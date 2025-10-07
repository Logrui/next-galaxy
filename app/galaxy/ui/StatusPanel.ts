import { Panel } from './base/Panel';
import { PathMode, PATH_LABELS } from './pathModes';

interface StatusPanelOptions {
  getPhaseMix(): number; // 1 = Nebula, 0 = Galaxy
  getDyingMix(): number; // dying star collapse amount
  getFromPath(): PathMode;
  getToPath(): PathMode;
  getPathMix(): number; // 0..1 interpolation between from/to
  getCurrentPresetName(): string | null; // Current camera preset or null if free
  getCurrentScene(): string; // Current scene name
}

/**
 * Status panel displaying current galaxy state including phase, camera preset, path variant, and scene.
 */
export class StatusPanel extends Panel {
  private options: StatusPanelOptions;

  constructor(container: HTMLElement, options: StatusPanelOptions) {
    super(container);
    this.options = options;
  }

  protected createElement(): HTMLDivElement {
    const el = document.createElement('div');
    el.innerHTML = `
      <div style="font-weight:bold; letter-spacing:.5px; margin-bottom:10px; font-size: 13px;">Galaxy Status</div>
      <div style="display: grid; gap: 6px;">
        <div><span style="opacity: 0.7; font-size: 11px;">PHASE:</span> <span data-status-phase style="font-weight: 500;">—</span></div>
        <div><span style="opacity: 0.7; font-size: 11px;">CAMERA PRESET:</span> <span data-status-camera style="font-weight: 500;">—</span></div>
        <div><span style="opacity: 0.7; font-size: 11px;">PATH VARIANT:</span> <span data-status-path style="font-weight: 500;">—</span></div>
        <div><span style="opacity: 0.7; font-size: 11px;">SCENE:</span> <span data-status-scene style="font-weight: 500;">—</span></div>
      </div>
    `;

    return el;
  }

  protected setupStyles(): void {
    super.setupStyles();
    // Let LayoutManager control positioning; width constraints only
    this.element.style.minWidth = '200px';
    this.element.style.maxWidth = '420px';
    this.element.style.fontFamily = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif";
    this.element.style.fontSize = '12px';
    this.element.style.letterSpacing = '0.02em';
    this.element.style.pointerEvents = 'none';
    this.element.style.userSelect = 'none';
  }

  /**
   * Derives human-readable phase label from phaseMix and dyingMix values.
   */
  private getPhaseLabel(phaseMix: number, dyingMix: number): string {
    const basePhase = phaseMix > 0.5 ? 'Nebula' : 'Galaxy';
    if (dyingMix > 0.6) return 'Dying Star';
    if (dyingMix > 0.1) return `Collapse ${(dyingMix * 100).toFixed(0)}%`;
    return basePhase;
  }

  /**
   * Updates the status panel display with current phase, camera preset, path variant, and scene.
   * @param _data Optional data object (not used, reads from options).
   */
  update(_data: unknown): void {
    // Query elements fresh each time (avoid caching issues)
    const phaseEl = this.element.querySelector('[data-status-phase]');
    const cameraPresetEl = this.element.querySelector('[data-status-camera]');
    const pathVariantEl = this.element.querySelector('[data-status-path]');
    const sceneEl = this.element.querySelector('[data-status-scene]');

    if (!phaseEl || !cameraPresetEl || !pathVariantEl || !sceneEl) {
      return; // Elements not ready yet
    }

    try {
      const pm = this.options.getPhaseMix();
      const dm = this.options.getDyingMix();
      const fp = this.options.getFromPath();
      const tp = this.options.getToPath();
      const mx = this.options.getPathMix();
      const presetName = this.options.getCurrentPresetName();
      const sceneName = this.options.getCurrentScene();

      // Phase
      const phaseText = this.getPhaseLabel(pm, dm);
      phaseEl.textContent = phaseText;

      // Camera Preset
      cameraPresetEl.textContent = presetName || 'Free Camera';

      // Path Variant (show transition if in progress)
      const samePath = fp === tp;
      if (samePath || mx > 0.95) {
        pathVariantEl.textContent = PATH_LABELS[tp] || 'Unknown';
      } else {
        pathVariantEl.textContent = `${PATH_LABELS[fp] || 'Unknown'} → ${PATH_LABELS[tp] || 'Unknown'} (${(mx * 100).toFixed(0)}%)`;
      }

      // Scene
      sceneEl.textContent = sceneName || 'Unknown';
    } catch (error) {
      console.error('StatusPanel update error:', error);
    }
  }
}

