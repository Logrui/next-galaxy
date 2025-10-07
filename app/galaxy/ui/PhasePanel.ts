import { Panel } from './base/Panel';

export type PhaseName = 'nebula' | 'galaxy' | 'dying';

interface PhasePanelOptions {
  getPhaseMix(): number;
  getDyingMix(): number;
  animatePhase: (targetValue: number, duration?: number) => void;
  animateDying: (targetValue: number, duration?: number) => void;
}

/**
 * Phase selection panel for switching between Nebula, Galaxy, and Dying Star phases.
 */
export class PhasePanel extends Panel {
  private buttons: HTMLButtonElement[] = [];
  private statusEl: HTMLDivElement | null = null;
  private options: PhasePanelOptions;

  constructor(container: HTMLElement, options: PhasePanelOptions) {
    super(container);
    this.options = options;
    // Note: Don't highlight in constructor - buttons may not be ready yet
    // Initial phase will be set by GalaxyCanvas via setPhase()
  }

  protected createElement(): HTMLDivElement {
    const el = document.createElement('div');
    el.innerHTML = `
      <div style="font-weight:bold; margin-bottom: 8px; font-size: 13px;">Phase</div>
      <div style="display:flex; gap:8px;">
        <button data-phase="nebula" style="flex:1; background:rgba(255,255,255,0.12); border:1px solid rgba(255,255,255,0.35); color:#fff; padding:6px 8px; border-radius:4px; cursor:pointer; font-size:11px; pointer-events:auto;">Nebula</button>
        <button data-phase="galaxy" style="flex:1; background:rgba(120,160,255,0.35); box-shadow:0 0 0 1px rgba(140,170,255,0.6) inset; border:1px solid rgba(255,255,255,0.35); color:#fff; padding:6px 8px; border-radius:4px; cursor:pointer; font-size:11px; pointer-events:auto;">Galaxy</button>
        <button data-phase="dying" style="flex:1; background:linear-gradient(135deg, rgba(255,140,120,0.35), rgba(180,60,255,0.35)); border:1px solid rgba(255,255,255,0.45); color:#fff; padding:6px 8px; border-radius:4px; cursor:pointer; font-size:11px; pointer-events:auto;">Dying Star</button>
      </div>
      <div data-status style="opacity:.8; font-size:10px; letter-spacing:.5px; margin-top: 8px;">Active: Galaxy (phaseMix=1, dyingMix=0)</div>
    `;

    this.buttons = Array.from(el.querySelectorAll('button[data-phase]')) as HTMLButtonElement[];
    this.statusEl = el.querySelector('[data-status]') as HTMLDivElement | null;
    
    console.log('PhasePanel buttons created:', this.buttons.length);

    return el;
  }

  protected setupStyles(): void {
    super.setupStyles();
    // Let LayoutManager control position; set width constraints only
    this.element.style.minWidth = '420px';
    this.element.style.maxWidth = '420px';
    this.element.style.fontFamily = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif";
    this.element.style.fontSize = '12px';
    this.element.style.letterSpacing = '0.02em';
    this.element.style.display = 'flex';
    this.element.style.flexDirection = 'column';
    this.element.style.gap = '8px';
  }

  protected setupEventListeners(): void {
    // Query buttons fresh to avoid stale references
    const buttons = Array.from(this.element.querySelectorAll('button[data-phase]')) as HTMLButtonElement[];
    console.log('PhasePanel setting up event listeners for', buttons.length, 'buttons');
    
    buttons.forEach((btn, index) => {
      btn.addEventListener('click', () => {
        const phase = (btn.dataset.phase || 'galaxy') as PhaseName;
        console.log('PhasePanel button clicked:', phase);
        this.setPhase(phase);
      });
      console.log(`Button ${index} (${btn.dataset.phase}) listener attached`);
    });
    
    // Update cached buttons array for highlight()
    this.buttons = buttons;
  }

  /**
   * Sets the active phase and triggers animations.
   * @param target Phase name ('nebula', 'galaxy', or 'dying').
   */
  setPhase(target: PhaseName): void {
    console.log('PhasePanel.setPhase called with:', target);
    const { animateDying, animatePhase } = this.options;

    if (target === 'nebula') {
      console.log('Setting to Nebula: dyingMix=0, phaseMix=1');
      animateDying(0.0, 900);
      animatePhase(1.0, 1500); // 1 = Nebula
    } else if (target === 'galaxy') {
      console.log('Setting to Galaxy: dyingMix=0, phaseMix=0');
      animateDying(0.0, 900);
      animatePhase(0.0, 1500); // 0 = Galaxy
    } else {
      console.log('Setting to Dying Star: phaseMix=0, dyingMix=1');
      animatePhase(0.0, 1200);
      animateDying(1.0, 1800);
    }

    this.highlight(target);
    console.log('PhasePanel.setPhase completed');
  }

  /**
   * Highlights the active phase button.
   */
  private highlight(target: PhaseName): void {
    if (!this.buttons || this.buttons.length === 0) {
      console.warn('PhasePanel.highlight: buttons array is empty');
      return;
    }

    console.log('PhasePanel.highlight:', target, '(buttons:', this.buttons.length, ')');
    
    this.buttons.forEach(btn => {
      btn.style.boxShadow = 'none';
      if (btn.dataset.phase === 'dying') {
        btn.style.background = 'linear-gradient(135deg, rgba(255,140,120,0.35), rgba(180,60,255,0.35))';
      } else {
        btn.style.background = 'rgba(255,255,255,0.12)';
      }
      btn.dataset.active = 'false';
    });

    const activeBtn = this.buttons.find(b => b.dataset.phase === target);
    if (activeBtn) {
      activeBtn.style.boxShadow = '0 0 0 1px rgba(255,255,255,0.7) inset';
      if (target !== 'dying') activeBtn.style.background = 'rgba(120,160,255,0.45)';
      activeBtn.dataset.active = 'true';
      console.log('PhasePanel.highlight: button highlighted successfully');
    } else {
      console.warn('PhasePanel.highlight: button not found for', target);
    }

    this.updateStatus();
  }

  /**
   * Updates the status text display.
   */
  private updateStatus(): void {
    if (!this.statusEl) return;

    const pm = this.options.getPhaseMix().toFixed(2);
    const dm = this.options.getDyingMix().toFixed(2);
    const active = this.buttons.find(b => b.dataset.active === 'true');
    this.statusEl.textContent = `Active: ${active?.textContent || 'Galaxy'} (phaseMix=${pm}, dyingMix=${dm})`;
  }

  /**
   * Updates the panel status display.
   * @param _data Optional data object (not used, but required by base class).
   */
  update(_data: unknown): void {
    this.updateStatus();
  }
}

