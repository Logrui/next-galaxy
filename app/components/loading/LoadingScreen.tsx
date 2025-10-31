/**
 * LoadingScreen Component - Main Loading Screen Integration
 * 
 * Orchestrates the complete loading experience using AudioController
 * and the timeline-based AnimationSequence components.
 */

'use client';

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from 'react';
import { useAccessibility } from './AccessibilityEnhancer';
import {
  LoadingScreenProps,
  LoadingScreenState,
  LoadingPhase,
  ParticleSystemState
} from './types';
import AudioController from './AudioController';
import { AudioControllerConfig } from './audio-types';
import { BeginButton } from './BeginButton';
import {
  getAssetManager,
  loadEssentialAssets,
  preloadAssets
} from '../../utils/AssetManager';

export function LoadingScreen({
  onComplete,
  onDismiss,
  onError,
  onSkip,
  skipAnimation = false,
  audioPreference = 'ask'
}: LoadingScreenProps) {
  const [audioPreferenceState, setAudioPreferenceState] = useState<
    'enabled' | 'disabled' | 'ask'
  >(audioPreference);

  const [state, setState] = useState<LoadingScreenState>({
    currentPhase: LoadingPhase.INITIALIZING,
    assetsLoaded: {
      textures: false,
      shaders: false,
      audio: audioPreference === 'disabled',
      fonts: false,
      totalProgress: 0
    },
    animationProgress: 0,
    userInteracted: false,
    webglSupported: true
  });

  const [awaitingBegin, setAwaitingBegin] = useState(false); // Will be set to true after loading completes
  const [loadingComplete, setLoadingComplete] = useState(false);
  const [animationsDisabled, setAnimationsDisabled] = useState(() => !!skipAnimation);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isProgressFadingOut, setIsProgressFadingOut] = useState(false);
  const [debugPanelOpen, setDebugPanelOpen] = useState(() => process.env.NODE_ENV !== 'production');
  const [canvasStyleDebug, setCanvasStyleDebug] = useState<
    { zIndex: string; pointerEvents: string; position: string } | null
  >(null);

  const { currentPhase, animationProgress, assetsLoaded, userInteracted } = state;

  const accessibility = useAccessibility(
    currentPhase,
    animationProgress
  );

  const toggleDebugPanel = useCallback(() => {
    setDebugPanelOpen(prev => !prev);
  }, []);

  const beginTriggeredRef = useRef(false);
  const completionGuardRef = useRef(false);
  const assetProgressStopRef = useRef<(() => void) | null>(null);
  const assetProgressLogRef = useRef(-1);

  const audioConfig = useMemo<AudioControllerConfig>(
    () => ({
      preference: audioPreferenceState,
      volume: 0.65,
      fadeInDuration: 1600,
      fadeOutDuration: 600
    }),
    [audioPreferenceState]
  );

  const buildStubParticleState = useCallback(() => {
    const count = 32768;
    return {
      particleCount: count,
      positions: new Float32Array(count * 3),
      colors: new Float32Array(count * 3),
      velocities: new Float32Array(count * 3),
      phase: LoadingPhase.COMPLETE
    };
  }, []);

  const cleanupAssetProgress = useCallback(() => {
    assetProgressStopRef.current?.();
    assetProgressStopRef.current = null;
  }, []);

  const completeWithParticleState = useCallback(
    (particleState?: ParticleSystemState) => {
      if (completionGuardRef.current) return;
      completionGuardRef.current = true;
      onComplete(particleState ?? buildStubParticleState());
    },
    [onComplete, buildStubParticleState]
  );

  const handleSkip = useCallback(() => {
    console.log('Skip button clicked - going directly to spiral galaxy');
    
    // Notify parent that skip was triggered FIRST (before starting galaxy)
    if (onSkip) {
      onSkip();
    }
    
    // Start fade-out immediately
    setIsFadingOut(true);
    setAnimationsDisabled(true);
    
    // Update state
    setState(prev => ({
      ...prev,
      currentPhase: LoadingPhase.COMPLETE,
      animationProgress: 1
    }));
    
    // Wait a tick for React to process the skipIntro state change before starting galaxy
    setTimeout(() => {
      // Start galaxy immediately (but keep loading screen mounted)
      const particleState = buildStubParticleState();
      onComplete(particleState, false); // false = don't dismiss loading screen yet
      
      // Wait for fade animation to complete before removing loading screen
      setTimeout(() => {
        console.log('Skip fade animation complete - dismissing loading screen');
        if (onDismiss) {
          onDismiss();
        }
      }, 3000); // Match fade duration
    }, 50); // Small delay to let React process skipIntro state change
  }, [buildStubParticleState, onComplete, onDismiss, onSkip]);

  const handleBegin = useCallback(() => {
    console.log('Begin button clicked - starting galaxy and fade out animations');
    
    // Start fade-out animations immediately
    setIsFadingOut(true);
    
    // Update state
    setState(prev => ({
      ...prev,
      currentPhase: LoadingPhase.COMPLETE,
      animationProgress: 1
    }));
    
    // Start galaxy immediately (but keep loading screen mounted)
    const particleState = buildStubParticleState();
    onComplete(particleState, false); // false = don't dismiss loading screen yet
    
    // Wait for all fade animations to complete before removing loading screen
    setTimeout(() => {
      console.log('Fade animations complete - dismissing loading screen');
      if (onDismiss) {
        onDismiss();
      }
    }, 3000); // Match total fade duration (1800ms delay + 1200ms fade)
  }, [buildStubParticleState, onComplete, onDismiss]);

  // WebGL capability check
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setState(prev => ({ ...prev, webglSupported: false }));
        onError({
          type: 'webgl-failure',
          message: 'WebGL not supported',
          recoverable: false
        });
      }
    } catch (error) {
      setState(prev => ({ ...prev, webglSupported: false }));
      onError({
        type: 'webgl-failure',
        message:
          error instanceof Error
            ? error.message
            : 'WebGL initialization error',
        recoverable: false
      });
    }
  }, [onError]);

  // mark first interaction for accessibility tracking
  useEffect(() => {
    const mark = () => setState(prev => ({ ...prev, userInteracted: true }));
    window.addEventListener('click', mark, { once: true });
    window.addEventListener('keydown', mark, { once: true });
    window.addEventListener('touchstart', mark, { once: true });
    return () => {
      window.removeEventListener('click', mark);
      window.removeEventListener('keydown', mark);
      window.removeEventListener('touchstart', mark);
    };
  }, []);

  // respond to external audio preference changes
  useEffect(() => {
    setAudioPreferenceState(audioPreference);
    setState(prev => ({
      ...prev,
      assetsLoaded: {
        ...prev.assetsLoaded,
        audio: prev.assetsLoaded.audio || audioPreference === 'disabled'
      }
    }));
  }, [audioPreference]);

  // Auto-start loading sequence on mount
  useEffect(() => {
    const startLoading = async () => {
      if (beginTriggeredRef.current) return;
      beginTriggeredRef.current = true;

      console.log('LoadingScreen: Starting asset loading automatically');
      
      setState(prev => ({
        ...prev,
        userInteracted: false, // Will be set when user clicks BEGIN
        currentPhase: LoadingPhase.LOADING_ASSETS,
        assetsLoaded: {
          ...prev.assetsLoaded,
          totalProgress: 0,
          audio: prev.assetsLoaded.audio || audioPreferenceState === 'disabled'
        }
      }));

      const assetManager = getAssetManager();
      cleanupAssetProgress();
      assetProgressLogRef.current = -1;
      assetProgressStopRef.current = assetManager.onProgress(progress => {
        setState(prev => ({
          ...prev,
          assetsLoaded: {
            ...prev.assetsLoaded,
            totalProgress: Math.min(1, progress.percentage / 100)
          }
        }));
      });

      try {
        await loadEssentialAssets();
        setState(prev => ({
          ...prev,
          assetsLoaded: {
            ...prev.assetsLoaded,
            textures: true,
            shaders: true,
            totalProgress: 1
          }
        }));
      } catch (error) {
        beginTriggeredRef.current = false;
        cleanupAssetProgress();
        if (process.env.NODE_ENV !== 'production') {
          console.error('[LoadingScreen] essential asset load failed', error);
        }
        onError({
          type: 'asset-load-failed',
          message:
            error instanceof Error
              ? error.message
              : 'Asset loading failed',
          recoverable: true
        });
        return;
      }

      cleanupAssetProgress();

      // Preload optional assets
      preloadAssets()
        .then(() => {
          setState(prev => ({
            ...prev,
            assetsLoaded: {
              ...prev.assetsLoaded,
              audio: true,
              fonts: true
            }
          }));
        })
        .catch(err => {
          if (process.env.NODE_ENV !== 'production') {
            console.warn('[LoadingScreen] optional asset preload issue', err);
          } else {
            console.warn('Optional asset preload issue:', err);
          }
        });

      // Random delay between 3-6 seconds before showing BEGIN button
      const loadingDelay = 3000 + Math.random() * 3000; // 3000ms + (0-3000ms) = 3-6 seconds
      console.log(`LoadingScreen: Assets loaded - waiting ${(loadingDelay / 1000).toFixed(1)}s before showing BEGIN button`);
      
      // Easing function for non-linear progress (ease-out cubic)
      const easeOutCubic = (t: number): number => {
        return 1 - Math.pow(1 - t, 3);
      };
      
      // Start with 0 progress and keep phase as LOADING_ASSETS to show progress animation
      setState(prev => ({
        ...prev,
        assetsLoaded: {
          ...prev.assetsLoaded,
          totalProgress: 0
        }
      }));
      
      // Animate progress bar over the loading delay with easing
      const startTime = Date.now();
      const animateProgress = () => {
        const elapsed = Date.now() - startTime;
        const linearProgress = Math.min(elapsed / loadingDelay, 1);
        const easedProgress = easeOutCubic(linearProgress);
        
        setState(prev => ({
          ...prev,
          assetsLoaded: {
            ...prev.assetsLoaded,
            totalProgress: easedProgress
          }
        }));
        
        if (linearProgress < 1) {
          requestAnimationFrame(animateProgress);
        } else {
          // Progress complete, fade out progress bar then show BEGIN button
          console.log('LoadingScreen: Fading out progress bar');
          setIsProgressFadingOut(true);
          
          // Wait for fade-out animation to complete before showing BEGIN button
          setTimeout(() => {
            console.log('LoadingScreen: Showing BEGIN button');
            setLoadingComplete(true);
            setAwaitingBegin(true);
            setState(prev => ({
              ...prev,
              currentPhase: LoadingPhase.TRANSITIONING,
              animationProgress: 1
            }));
          }, 600); // Match fade-out duration
        }
      };
      
      requestAnimationFrame(animateProgress);
    };

    startLoading();
  }, [skipAnimation, audioPreferenceState, cleanupAssetProgress, onError]);

  useEffect(() => () => cleanupAssetProgress(), [cleanupAssetProgress]);

  if (!state.webglSupported) {
    return (
      <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black text-white">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-4">WebGL Not Supported</h2>
          <button
            onClick={() => completeWithParticleState()}
            className="px-6 py-2 border border-white/30 hover:border-white/60 transition-colors text-xs tracking-[0.3em]"
          >
            CONTINUE ANYWAY
          </button>
        </div>
      </div>
    );
  }

  const ringProgress =
    state.currentPhase === LoadingPhase.LOADING_ASSETS
      ? state.assetsLoaded.totalProgress
      : state.animationProgress;

  return (
    <div
      className="fixed inset-0 z-[5001] flex items-center justify-center text-white overflow-hidden"
      data-testid="loading-screen"
      aria-label="Loading application"
      role="progressbar"
      aria-valuenow={Math.round(ringProgress * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-live="polite"
      aria-busy={state.currentPhase !== LoadingPhase.COMPLETE}
      style={{
        background: '#000',
        ...accessibility.getAccessibilityStyles(),
        ...(process.env.NODE_ENV !== 'production'
          ? { boxShadow: 'inset 0 0 0 4px rgba(56, 189, 248, 0.45)' }
          : undefined),
        opacity: isFadingOut ? 0 : 1,
        transition: isFadingOut ? 'opacity 1200ms ease-out 1800ms' : 'none'
      }}
      tabIndex={accessibility.config.focusManagement ? 0 : undefined}
    >
      <accessibility.AnnouncementRegion />

  <div className="relative z-[200] flex flex-col items-center justify-center w-full h-full px-6">
        <style jsx>{`
          @keyframes fadeOutTitle {
            from { opacity: 0.85; transform: translateX(-50%) translateY(0); }
            to { opacity: 0; transform: translateX(-50%) translateY(-30px); }
          }
          @keyframes fadeOutButton {
            from { opacity: 1; transform: scale(1); }
            to { opacity: 0; transform: scale(0.85); }
          }
          @keyframes fadeOutSkip {
            from { opacity: 1; }
            to { opacity: 0; }
          }
          @keyframes dotPulse {
            0%, 20% { opacity: 0; }
            50% { opacity: 1; }
            100% { opacity: 0; }
          }
          .fade-out-title {
            animation: fadeOutTitle 1000ms ease-out forwards;
            animation-delay: 400ms;
          }
          .fade-out-button {
            animation: fadeOutButton 800ms ease-out forwards;
            animation-delay: 200ms;
          }
          .fade-out-skip {
            animation: fadeOutSkip 600ms ease-out forwards;
            animation-delay: 600ms;
          }
          .dot-1 { 
            animation: dotPulse 1.4s infinite; 
            animation-delay: 0s; 
          }
          .dot-2 { 
            animation: dotPulse 1.4s infinite; 
            animation-delay: 0.2s; 
          }
          .dot-3 { 
            animation: dotPulse 1.4s infinite; 
            animation-delay: 0.4s; 
          }
          @keyframes fadeInButton {
            from { opacity: 0; transform: translateY(30px) scale(0.95); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }
          @keyframes fadeOutProgress {
            from { opacity: 1; }
            to { opacity: 0; }
          }
          .fade-in-begin {
            opacity: 0;
            animation: fadeInButton 1200ms ease-out forwards;
          }
          .fade-out-progress {
            animation: fadeOutProgress 600ms ease-out forwards;
          }
        `}</style>
        <div
          className={`absolute top-36 left-1/2 -translate-x-1/2 text-4xl md:text-6xl tracking-[0.2em] uppercase text-white/85 select-none drop-shadow-[0_6px_24px_rgba(14,165,233,0.35)] transition-opacity ${isFadingOut ? 'fade-out-title' : ''}`}
          aria-hidden
        >
          SYHC
        </div>

        {awaitingBegin ? (
          <>
            <div className={isFadingOut ? 'fade-out-button' : 'fade-in-begin'}>
              <BeginButton
                onClick={handleBegin}
                disabled={!state.webglSupported || !loadingComplete || isFadingOut}
                isLoading={!loadingComplete}
              />
            </div>
            {loadingComplete && !animationsDisabled && (
              <div className={isFadingOut ? 'fade-out-skip' : 'fade-in-begin'} style={{ animationDelay: '400ms' }}>
                <accessibility.AccessibleSkipButton
                  onSkip={handleSkip}
                  visible={true}
                />
              </div>
            )}
          </>
        ) : (
          <div 
            className={`flex flex-col items-center gap-9 ${isProgressFadingOut ? 'fade-out-progress' : ''}`}
            data-testid="loading-progress"
          >
            <div className="flex flex-col items-center gap-5 text-center">
              <span
                data-testid="loading-phase"
                className="text-xl tracking-[0.3em] text-white/80"
              >
                Loading Experience<span className="dot-1">.</span><span className="dot-2">.</span><span className="dot-3">.</span>
              </span>
            </div>

            <div className="w-96 h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-white/70 transition-[width] duration-500 ease-out"
                style={{ width: `${Math.round(ringProgress * 100)}%` }}
                aria-hidden
              />
            </div>

            <span className="text-base tracking-[0.35em] text-white/65">
              {Math.round(ringProgress * 100)}% READY
            </span>
          </div>
        )}

        {!animationsDisabled && !awaitingBegin && (
          <div className="absolute top-8 right-8">
            <AudioController config={audioConfig} phase={state.currentPhase} />
          </div>
        )}

        {/* Audio preference handled automatically during load */}
      </div>

      {process.env.NODE_ENV !== 'production' && (
        <div className="absolute bottom-4 left-4 z-[500] pointer-events-auto text-[11px] font-mono">
          <button
            type="button"
            onClick={toggleDebugPanel}
            className="rounded-full border border-white/30 bg-black/70 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-white/70 transition-colors hover:border-white/60 hover:text-white"
          >
            {debugPanelOpen ? 'Hide Loading Debug' : 'Show Loading Debug'}
          </button>
          {debugPanelOpen && (
            <div className="mt-3 max-w-xs space-y-2 rounded-lg border border-white/25 bg-black/80 p-3 text-[10px] leading-relaxed text-white/80 shadow-lg backdrop-blur-sm">
              <div className="grid grid-cols-[auto,1fr] gap-x-2 gap-y-1">
                <span className="text-white/50">awaitingBegin</span>
                <span>{String(awaitingBegin)}</span>
                <span className="text-white/50">animationsDisabled</span>
                <span>{String(animationsDisabled)}</span>
                <span className="text-white/50">phase</span>
                <span>{currentPhase}</span>
                <span className="text-white/50">progress</span>
                <span>{animationProgress.toFixed(3)}</span>
                <span className="text-white/50">ringProgress</span>
                <span>{ringProgress.toFixed(3)}</span>
                <span className="text-white/50">userInteracted</span>
                <span>{String(userInteracted)}</span>
                <span className="text-white/50">audioPref</span>
                <span>{audioPreferenceState}</span>
                <span className="text-white/50">skipProp</span>
                <span>{String(skipAnimation)}</span>
                <span className="text-white/50">beginTriggered</span>
                <span>{String(beginTriggeredRef.current)}</span>
              </div>
              <div>
                <p className="mb-1 text-white/50">assetsLoaded</p>
                <div className="grid grid-cols-[auto,1fr] gap-x-2 gap-y-1">
                  {Object.entries(assetsLoaded).map(([key, value]) => (
                    <React.Fragment key={key}>
                      <span className="text-white/50">{key}</span>
                      <span>{typeof value === 'number' ? value.toFixed(3) : String(value)}</span>
                    </React.Fragment>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1 text-white/50">canvasStyle</p>
                {canvasStyleDebug ? (
                  <div className="grid grid-cols-[auto,1fr] gap-x-2 gap-y-1">
                    {Object.entries(canvasStyleDebug).map(([key, value]) => (
                      <React.Fragment key={key}>
                        <span className="text-white/50">{key}</span>
                        <span>{value}</span>
                      </React.Fragment>
                    ))}
                  </div>
                ) : (
                  <p className="text-white/60">No canvas detected</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default LoadingScreen;