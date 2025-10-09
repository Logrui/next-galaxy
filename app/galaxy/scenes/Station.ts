import type { IScene, SceneContext } from './Scene';

/**
 * Station Scene - Activates when viewing a station location
 * 
 * Features:
 * - Sets fdAlpha to 1 for depth-of-field effect
 * - Maintains all other visual parameters
 */
export class Station implements IScene {
  private ctx!: SceneContext;
  private started = false;
  private previousFdAlpha = 0;

  init(context: SceneContext): void {
    this.ctx = context;
  }

  start(): void {
    if (this.started) return;
    this.started = true;

    const { parameterManager } = this.ctx;

    // Store the previous fdAlpha value
    this.previousFdAlpha = parameterManager.getParameters().fdAlpha;

    console.log('Station Scene: Starting - setting fdAlpha to 1');
    
    // Smoothly transition fdAlpha to 1 over 400ms (fast transition)
    parameterManager.transitionToParameters({ fdAlpha: 1 }, 1000);
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;

    const { parameterManager } = this.ctx;

    console.log('Station Scene: Stopping - resetting fdAlpha to', this.previousFdAlpha);
    
    // Restore the previous fdAlpha value (fast transition)
    parameterManager.transitionToParameters({ fdAlpha: this.previousFdAlpha }, 400);
  }

  dispose(): void {
    // No resources to clean up
  }
}
