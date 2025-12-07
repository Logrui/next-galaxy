/**
 * BottomNav Component - Navigation buttons at the bottom of the galaxy view
 * 
 * Features:
 * - 6 circular buttons with glassmorphism design
 * - Double circle (concentric rings) design
 * - Dark theme with glass effect
 * - Responsive positioning at bottom center
 */

'use client';

import React from 'react';

interface NavButtonProps {
  initials: string;
  label: string;
  onClick?: () => void;
  isActive?: boolean;
}

function NavButton({ initials, label, onClick }: NavButtonProps) {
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
      title={label}
      aria-label={`Navigate to ${label}`}
    >
      {/* Outer ring - Glass effect */}
      <div
        className="absolute inset-0 rounded-full border border-white/20 transition-all duration-300 group-hover:border-white/50 group-hover:bg-white/10"
        style={{
          backdropFilter: 'blur(8px)',
          background: 'rgba(255, 255, 255, 0.03)',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        }}
      />
      
      {/* Inner ring */}
      <div
        className="absolute rounded-full border border-white/10 transition-all duration-300 group-hover:border-white/30"
        style={{
          inset: '6px',
          background: 'rgba(0, 0, 0, 0.2)',
        }}
      />
      
      {/* Initials */}
      <span
        className="relative z-10 font-medium text-white/70 transition-all duration-300 group-hover:text-white group-hover:scale-110"
        style={{
          fontSize: '14px',
          letterSpacing: '0.05em',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textShadow: '0 2px 4px rgba(0,0,0,0.5)',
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
    // Short delay to allow scene to settle before showing nav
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
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] pointer-events-auto transition-all duration-1000 ease-out"
      style={{ 
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? 'translateX(-50%) translateZ(0)' : 'translateX(-50%) translateZ(0) translateY(20px)',
      }}
    >
      {/* Glassmorphism Container Bar */}
      <div
        className="flex items-center gap-4 px-6 py-3 rounded-full border border-white/10"
        style={{
          background: 'rgba(0, 0, 0, 0.2)',
          backdropFilter: 'blur(16px)',
          boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.36)',
        }}
      >
        {buttons.map((button) => (
          <NavButton
            key={button.initials}
            initials={button.initials}
            label={button.label}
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
