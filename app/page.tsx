"use client";

import { useCallback, useState, useEffect, useRef } from 'react';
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((window as any).__exitStation) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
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


  const handleNavigateReady = useCallback((navigateFunc: (stationName: string) => void) => {
    console.log('Page: Navigation function is ready');
    navigateToStationRef.current = navigateFunc;
  }, []);

  const handleStationChange = useCallback((stationName: string) => {
    console.log('Page: Station changed from internal navigation to:', stationName);
    // Delay showing the panel to match camera animation
    setTimeout(() => {
      setActiveStation(stationName);
    }, 2000);
  }, []);

  return (
    <main className="relative h-screen w-full overflow-hidden bg-black text-white">
      {/* GalaxyCanvas hidden during loading, then shown and receives focus */}
      <div style={{ 
        position: 'absolute', 
        inset: 0,
        visibility: isLoading ? 'hidden' : 'visible',
        zIndex: isLoading ? -1 : 1
      }}>
        <GalaxyCanvas 
          loadingParticleState={particleState ?? undefined}
          onNavigateReady={handleNavigateReady}
          onStationChange={handleStationChange}
          skipIntro={skipIntro}
        />
      </div>

      {!isLoading && <BottomNav onNavigate={handleNavigateToStation} />}
      
            {activeStation === 'Station Chat' && <ChatStation />}

      {!isLoading && activeStation && activeStation !== 'Station Chat' && (
        <StationPanel 
          stationName={activeStation} 
          onClose={handleCloseStation}
        />
      )}

      {isLoading && (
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
      )}
    </main>
  );
}
