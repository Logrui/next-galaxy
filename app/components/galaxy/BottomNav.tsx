/**
 * BottomNav Component - Navigation buttons at the bottom of the galaxy view
 * 
 * Features:
 * - 5 circular buttons with glassmorphism design
 * - Double circle (concentric rings) design
 * - Dark theme with glass effect
 */

'use client';

import React from 'react';

interface NavButtonProps {
  initials: string;
  onClick?: () => void;
  isActive?: boolean;
}

function NavButton({ initials, onClick }: NavButtonProps) {
  const hoverTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    // Clear any existing timeout
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }

    // Play sound after 0.5 second delay
    hoverTimeoutRef.current = setTimeout(() => {
      try {
        const audio = new Audio('/audio/hover_planet.mp3');
        audio.volume = 0.3; // 30% volume for subtle effect
        audio.play().catch((error) => {
          // Silently fail if audio playback is blocked
          console.debug('Audio playback prevented:', error);
        });
      } catch (error) {
        console.debug('Audio creation failed:', error);
      }
    }, 500);
  };

  const handleMouseLeave = () => {
    // Cancel sound if mouse leaves before delay completes
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  };

  return (
    <button
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 group"
      style={{
        width: '64px',
        height: '64px',
      }}
      aria-label={`Navigation: ${initials}`}
    >
      {/* Outer ring */}
      <div
        className="absolute inset-0 rounded-full border-2 border-white/20 transition-all duration-300 group-hover:border-white/40"
        style={{
          backdropFilter: 'blur(12px)',
          background: 'rgba(0, 0, 0, 0.01)',
        }}
      />
      
      {/* Inner ring */}
      <div
        className="absolute rounded-full border-2 border-white/15 transition-all duration-300 group-hover:border-white/30"
        style={{
          inset: '6px',
          backdropFilter: 'blur(12px)',
          background: 'rgba(0, 0, 0, 0.01)',
        }}
      />
      
      {/* Initials */}
      <span
        className="relative z-10 font-medium text-white/70 transition-all duration-300 group-hover:text-white/90 group-hover:scale-110"
        style={{
          fontSize: '14px',
          letterSpacing: '0.05em',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        {initials}
      </span>
    </button>
  );
}

interface BottomNavProps {
  onNavigate?: (stationName: string) => void;
}

export function BottomNav({ onNavigate }: BottomNavProps) {
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    // Fade in shortly after intro animation completes
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  const buttons = [
    { initials: 'AB', label: 'Alpha Beta', station: 'Station Alpha' },
    { initials: 'SC', label: 'Stellar Core', station: 'Station Stellar' },
    { initials: 'PO', label: 'Particle Orbit', station: 'Station Particle' },
    { initials: 'GH', label: 'Galaxy Hub', station: 'Station Galaxy' },
    { initials: 'NX', label: 'Nexus', station: 'Station Nexus' },
    { initials: 'CH', label: 'Chat', station: 'Station Chat' },
  ];

  return (
    <div 
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] pointer-events-auto transition-opacity duration-1000 ease-out"
      style={{ 
        opacity: isVisible ? 1 : 0,
        transform: 'translateX(-50%) translateZ(0)',
        willChange: isVisible ? 'auto' : 'opacity',
        backfaceVisibility: 'hidden',
      }}
    >
      <div className="flex items-center gap-6">
        {buttons.map((button) => (
          <NavButton
            key={button.initials}
            initials={button.initials}
            onClick={() => {
              console.log(`Navigating to: ${button.station}`);
              if (onNavigate) {
                onNavigate(button.station);
              }
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default BottomNav;
