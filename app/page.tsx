"use client";

import { useCallback, useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import GalaxyCanvas from "./galaxy/GalaxyCanvas";
import { LoadingScreen as LoadingOverlay } from './components/loading/LoadingScreen';
import { LoadingScreenError, ParticleSystemState } from './components/loading/types';
import { BottomNav } from './components/galaxy/BottomNav';
import { StationPanel } from './components/galaxy/StationPanel';
import { ChatStation } from './components/chat/ChatStation';

export default function Page() {
  const [isLoading, setIsLoading] = useState(true);
  const [particleState, setParticleState] = useState<ParticleSystemState | null>(null);
  const [activeStation, setActiveStation] = useState<string | null>(null);
  const [skipIntro, setSkipIntro] = useState(false);
  const navigateToStationRef = useRef<((stationName: string) => void) | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    console.log('Page: activeStation changed to:', activeStation);
  }, [activeStation]);

  const handleLoadingComplete = useCallback((finalState: ParticleSystemState, dismissLoadingScreen: boolean = true) => {
    setParticleState(finalState);
    if (dismissLoadingScreen) {
      setIsLoading(false);
    }
  }, []);

  const handleLoadingDismiss = useCallback(() => {
    setIsLoading(false);
  }, []);

  const handleLoadingError = useCallback((error: LoadingScreenError) => {
    console.error('Loading error encountered:', error);
    setIsLoading(false);
  }, []);

  const handleNavigateToStation = useCallback((stationName: string) => {
    console.log('Page: Navigating to station:', stationName);
    if (navigateToStationRef.current) {
      navigateToStationRef.current(stationName);
      // Show panel after camera animation (delay for camera movement)
      setTimeout(() => {
        console.log('Page: Showing panel for station:', stationName);
        setActiveStation(stationName);
      }, 2000); // 2 second delay for camera animation
    } else {
      console.warn('Page: Navigate function not ready yet');
    }
  }, []);

  const handleCloseStation = useCallback(() => {
    // Exit station scene
    if ((window as any).__exitStation) {
      (window as any).__exitStation();
    }
    setActiveStation(null);
  }, []);

  // Listen for ESC key to close station panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeStation) {
        handleCloseStation();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeStation, handleCloseStation]);

  useEffect(() => {
    setPortalTarget(document.body);
    return () => setPortalTarget(null);
  }, []);

  const handleNavigateReady = useCallback((navigateFunc: (stationName: string) => void) => {
    console.log('Page: Navigation function is ready');
    navigateToStationRef.current = navigateFunc;
  }, []);

  return (
    <main className="relative h-screen w-full overflow-hidden bg-black text-white">
      <GalaxyCanvas 
        loadingParticleState={particleState ?? undefined}
        onNavigateReady={handleNavigateReady}
        skipIntro={skipIntro}
      />

      {!isLoading && <BottomNav onNavigate={handleNavigateToStation} />}
      
            {activeStation === 'Station Chat' && <ChatStation />}

      {!isLoading && activeStation && activeStation !== 'Station Chat' && (
        <StationPanel 
          stationName={activeStation} 
          onClose={handleCloseStation}
        />
      )}

      {isLoading && portalTarget
        ? createPortal(
            <div className="pointer-events-auto fixed inset-0 z-[4000]">
              <LoadingOverlay 
                onComplete={handleLoadingComplete} 
                onDismiss={handleLoadingDismiss}
                onError={handleLoadingError}
                onSkip={() => {
                  console.log('Page: Skip animation triggered');
                  setSkipIntro(true);
                }}
                skipAnimation={skipIntro}
              />
            </div>,
            portalTarget
          )
        : isLoading && (
            <div className="pointer-events-auto absolute inset-0 z-[4000]">
              <LoadingOverlay 
                onComplete={handleLoadingComplete} 
                onDismiss={handleLoadingDismiss}
                onError={handleLoadingError}
                onSkip={() => {
                  console.log('Page: Skip animation triggered');
                  setSkipIntro(true);
                }}
                skipAnimation={skipIntro}
              />
            </div>
          )}
    </main>
  );
}
