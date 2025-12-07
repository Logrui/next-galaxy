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
import {
  getAssetManager,
  loadEssentialAssets,
  preloadAssets
} from '../../utils/AssetManager';

export function LoadingScreen({
  onComplete,
  onDismiss,
  onError,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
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

  const [awaitingBegin, setAwaitingBegin] = useState(false);
  const [animationsDisabled] = useState(() => !!skipAnimation);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [debugPanelOpen, setDebugPanelOpen] = useState(() => process.env.NODE_ENV !== 'production');

  const { currentPhase, animationProgress } = state;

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


  const handleBegin = useCallback(() => {
    console.log('Begin clicked - starting galaxy and fade out animations');

    // User interaction confirmed - enable audio if preferences allow
    setState(prev => ({ ...prev, userInteracted: true }));
    
    setIsFadingOut(true);
    
    setState(prev => ({
      ...prev,
      currentPhase: LoadingPhase.COMPLETE,
      animationProgress: 1
    }));
    
    const particleState = buildStubParticleState();
    onComplete(particleState, false);
    
    setTimeout(() => {
      if (onDismiss) {
        onDismiss();
      }
    }, 3000);
  }, [buildStubParticleState, onComplete, onDismiss]);

  const handleContinueWithoutAudio = useCallback(() => {
    setAudioPreferenceState('disabled');
    handleBegin();
  }, [handleBegin]);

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
        userInteracted: false,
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
          console.warn('Optional asset preload issue:', err);
        });

      // Simulation of loading process for UI demo purposes
      const loadingDelay = 4000;
      
      const easeOutCubic = (t: number): number => {
        return 1 - Math.pow(1 - t, 3);
      };
      
      setState(prev => ({
        ...prev,
        assetsLoaded: {
          ...prev.assetsLoaded,
          totalProgress: 0
        }
      }));
      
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
          setAwaitingBegin(true);
          setState(prev => ({
            ...prev,
            currentPhase: LoadingPhase.TRANSITIONING,
            animationProgress: 1
          }));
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

  // Circle properties
  const radius = 120;
  const circumference = 2 * Math.PI * radius;

  // Calculate percentage for display (0-100)
  const percentage = Math.round(ringProgress * 100);

  return (
    <div
      className="fixed inset-0 z-[5001] flex items-center justify-center text-white overflow-hidden"
      data-testid="loading-screen"
      aria-label="Loading application"
      role="progressbar"
      aria-valuenow={percentage}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-live="polite"
      aria-busy={state.currentPhase !== LoadingPhase.COMPLETE}
      style={{
        background: '#000',
        ...accessibility.getAccessibilityStyles(),
        opacity: isFadingOut ? 0 : 1,
        transition: isFadingOut ? 'opacity 1200ms ease-out 1800ms' : 'none'
      }}
      tabIndex={accessibility.config.focusManagement ? 0 : undefined}
    >
      <accessibility.AnnouncementRegion />

      <div className="relative z-[200] flex flex-col items-center justify-center w-full h-full">
        <style jsx>{`
          @keyframes pulseRing {
            0% { box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.4); }
            70% { box-shadow: 0 0 0 20px rgba(255, 255, 255, 0); }
            100% { box-shadow: 0 0 0 0 rgba(255, 255, 255, 0); }
          }
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes fadeOut {
            from { opacity: 1; transform: scale(1); }
            to { opacity: 0; transform: scale(0.9); }
          }
          .animate-pulse-ring {
            animation: pulseRing 2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
          }
          .fade-in {
            animation: fadeIn 0.8s ease-out forwards;
          }
          .fade-out {
            animation: fadeOut 0.8s ease-out forwards;
          }
        `}</style>

        {/* Circular Loading Indicator */}
        <div className={`relative flex items-center justify-center transition-all duration-700 ${isFadingOut ? 'fade-out' : ''}`}>
          {/* SVG Ring */}
          <div className="relative">
            <svg
              className="w-80 h-80 transform -rotate-90"
              viewBox="0 0 260 260"
            >
              {/* Background Circle */}
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.1)"
                strokeWidth="2"
              />
              {/* Progress Circle */}
              {!awaitingBegin && (
                <circle
                  cx="130"
                  cy="130"
                  r={radius}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.8)"
                  strokeWidth="2"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference - (ringProgress * circumference)}
                  strokeLinecap="round"
                  className="transition-all duration-300 ease-out"
                />
              )}
            </svg>

            {/* Center Content */}
            <div className="absolute inset-0 flex items-center justify-center">
              {awaitingBegin ? (
                <button
                  onClick={handleBegin}
                  className="w-full h-full rounded-full flex items-center justify-center hover:bg-white/5 transition-colors group focus:outline-none"
                  aria-label="Begin experience"
                >
                  <span className="text-2xl tracking-[0.3em] font-light text-white group-hover:scale-110 transition-transform duration-500">
                    BEGIN
                  </span>

                  {/* Subtle animated ring when ready */}
                  <div className="absolute inset-0 rounded-full border border-white/30 animate-pulse-ring pointer-events-none"></div>
                </button>
              ) : (
                <span className="text-4xl font-light tracking-widest text-white tabular-nums">
                  {percentage}%
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Text / Prompts */}
        <div className={`absolute bottom-12 left-0 right-0 text-center transition-all duration-700 ${isFadingOut ? 'fade-out' : 'fade-in'}`}>
          {awaitingBegin ? (
            <button
              onClick={handleContinueWithoutAudio}
              className="text-xs tracking-[0.25em] text-white/40 hover:text-white/80 transition-colors uppercase py-4 px-8"
            >
              Continue without audio
            </button>
          ) : (
            <p className="text-xs tracking-[0.25em] text-white/40 uppercase">
              This website uses audio to enhance your experience
            </p>
          )}
        </div>

        {!animationsDisabled && !awaitingBegin && (
          <div className="absolute top-8 right-8 opacity-0">
            {/* Audio controller initialized but hidden until start */}
            <AudioController config={audioConfig} phase={state.currentPhase} />
          </div>
        )}
      </div>

      {process.env.NODE_ENV !== 'production' && (
        <div className="absolute bottom-4 left-4 z-[500] pointer-events-auto text-[11px] font-mono">
          <button
            type="button"
            onClick={toggleDebugPanel}
            className="rounded-full border border-white/30 bg-black/70 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-white/70 transition-colors hover:border-white/60 hover:text-white"
          >
            {debugPanelOpen ? 'Hide Debug' : 'Show Debug'}
          </button>
          {debugPanelOpen && (
            <div className="mt-3 max-w-xs space-y-2 rounded-lg border border-white/25 bg-black/80 p-3 text-[10px] leading-relaxed text-white/80 shadow-lg backdrop-blur-sm">
              <div className="grid grid-cols-[auto,1fr] gap-x-2 gap-y-1">
                <span className="text-white/50">Phase:</span>
                <span>{currentPhase}</span>
                <span className="text-white/50">Progress:</span>
                <span>{percentage}%</span>
                <span className="text-white/50">Audio:</span>
                <span>{audioPreferenceState}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default LoadingScreen;