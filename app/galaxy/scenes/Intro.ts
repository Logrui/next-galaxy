import * as THREE from 'three';
import type { IScene, SceneContext } from './Scene';

export class Intro implements IScene {
  private ctx!: SceneContext;
  private overlay: HTMLDivElement | null = null;
  private started = false;

  init(context: SceneContext): void {
    this.ctx = context;
    const { container } = this.ctx;
    // Minimal black overlay that fades out automatically (no text)
    const overlay = document.createElement('div');
    overlay.style.cssText = `position:absolute; inset:0; background:#000; z-index:1500; opacity:0; transition:opacity 1.5s ease; pointer-events:none; display:none;`;
    container.appendChild(overlay);
    this.overlay = overlay;
  }

  private reveal(): void {
    if (!this.overlay || !this.ctx) return;
    const { container } = this.ctx;
    this.overlay.style.display = 'block';
    this.overlay.style.opacity = '1';
    requestAnimationFrame(() => {
      if (this.overlay) this.overlay.style.opacity = '0';
    });
    setTimeout(() => {
      if (this.overlay && container && this.overlay.parentElement === container) {
        container.removeChild(this.overlay);
      }
      this.overlay = null;
    }, 1600);
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    const { uniforms, camera, controls, cameraAnimator, pathPanel, parameterManager, presets, lockCameraToPreset } = this.ctx;

    const overviewPreset = presets.overview;
    const closeUpPreset = presets.closeUp;

    // Preform State: Galaxy + Vortex BEFORE first frame renders
    uniforms.phaseMix.value = 0.0; // Galaxy (not Nebula)
    uniforms.dyingMix.value = 0.0; // Not dying yet
    uniforms.extraPathMode.value = 4; // Vortex
    uniforms.fromPathMode.value = 4;
    uniforms.toPathMode.value = 4;
    uniforms.pathMix.value = 1.0;

    // Start camera at Close Up position immediately (no initial Overview flash)
    if (closeUpPreset) {
      camera.position.set(closeUpPreset.position.x, closeUpPreset.position.y, closeUpPreset.position.z);
      controls.target.set(closeUpPreset.target.x, closeUpPreset.target.y, closeUpPreset.target.z);
      controls.update();
    }

    // Camera refine (animate into exact Close Up framing if preset defined)
    if (closeUpPreset) {
      cameraAnimator.animateToPreset(closeUpPreset, { duration: 0.5, ease: 'power2.inOut' }).catch(() => {});
    }

    // Transition to Initial State (Dying Star + Vortex) after 0.3s
    setTimeout(() => {
      // Keep phaseMix at 0.0 (Galaxy), only add dying effect
      parameterManager.transitionToParameters({ dyingMix: 1.0 }, 300); // Normal -> Dying
    }, 300);

    // Boundary 1 (t=3s): remove dying effect and transition to Spiral - FASTER
    setTimeout(() => {
      // Remove dying effect (Galaxy stays at phaseMix=0.0)
      parameterManager.transitionToParameters({ dyingMix: 0.0 }, 400);
      // Vortex -> Spiral path transition (1500ms for smoother morph)
      pathPanel.setMode(1, 1500);

      if (overviewPreset) {
        const startPos = camera.position.clone();
        const startTarget = controls.target.clone();
        const endPos = new THREE.Vector3(overviewPreset.position.x, overviewPreset.position.y, overviewPreset.position.z);
        const endTarget = new THREE.Vector3(overviewPreset.target.x, overviewPreset.target.y, overviewPreset.target.z);
        let fallbackTriggered = false;
        cameraAnimator
          .animateToPreset(overviewPreset, {
            duration: 4000, // Faster camera movement
            ease: 'power2.inOut',
            onUpdate: () => {},
            onComplete: () => {
              if (!fallbackTriggered) {
                lockCameraToPreset(overviewPreset);
              }
            },
          })
          .catch(() => {});

        // Verify movement; if no movement after a couple frames, fallback to manual rAF tween
        let checks = 0;
        const baseline = camera.position.clone();
        const verify = () => {
          checks++;
          if (checks === 3) {
            const dist = camera.position.distanceTo(baseline);
            if (dist < 0.0005) {
              fallbackTriggered = true;
              cameraAnimator.stopAnimation();
              const t0 = performance.now();
              const step = (now: number) => {
                const t = Math.min(1, (now - t0) / 4000); // Match new duration
                const easeT = t * t * (3 - 2 * t);
                camera.position.lerpVectors(startPos, endPos, easeT);
                controls.target.lerpVectors(startTarget, endTarget, easeT);
                controls.update();
                if (t < 1) requestAnimationFrame(step);
                else lockCameraToPreset(overviewPreset);
              };
              requestAnimationFrame(step);
            }
          }
          if (checks < 4) requestAnimationFrame(verify);
        };
        requestAnimationFrame(verify);
      }
    }, 3000); // Start camera movement at 3s instead of 6s

    // Spiral path is now the final "normal" galaxy state
    // No transition to Base path - Spiral remains throughout

    // Start overlay fade
    this.reveal();
  }

  stop(): void {
    this.started = false;
  }

  dispose(): void {
    if (this.overlay && this.ctx?.container && this.overlay.parentElement === this.ctx.container) {
      this.ctx.container.removeChild(this.overlay);
    }
    this.overlay = null;
    // no other resources
  }
}
