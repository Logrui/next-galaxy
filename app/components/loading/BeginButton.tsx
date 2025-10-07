/**
 * BeginButton Component - Animated button to start the galaxy experience
 * 
 * Features:
 * - Pulsing ring animations
 * - Loading state indicator
 * - Accessibility support
 */

'use client';

import React from 'react';

interface BeginButtonProps {
  onClick: () => void;
  disabled?: boolean;
  isLoading?: boolean;
}

export function BeginButton({ onClick, disabled = false, isLoading = false }: BeginButtonProps) {
  const hoverTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const backgroundAudioRef = React.useRef<HTMLAudioElement | null>(null);

  const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled) {
      e.currentTarget.style.transform = 'scale(0.92) translateZ(0)';
      
      // Clear any existing timeout
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }

      // Play sound after 0.5 second delay
      hoverTimeoutRef.current = setTimeout(() => {
        try {
          const audio = new Audio('/audio/button.mp3');
          audio.volume = 0.3; // 30% volume for subtle effect
          audio.play().catch((error) => {
            console.debug('Audio playback prevented:', error);
          });
        } catch (error) {
          console.debug('Audio creation failed:', error);
        }
      }, 500);
    }
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.transform = 'scale(1) translateZ(0)';
    
    // Cancel sound if mouse leaves before delay completes
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  };

  const handleClick = () => {
    // Start background music with fade-in
    try {
      const backgroundAudio = new Audio('/audio/background.mp3');
      backgroundAudio.loop = true;
      backgroundAudio.volume = 0; // Start at 0 for fade-in
      
      backgroundAudio.play().catch((error) => {
        console.debug('Background music playback prevented:', error);
      });

      // Fade in over 1.5 seconds
      const fadeInDuration = 1500;
      const targetVolume = 0.5;
      const steps = 60;
      const volumeIncrement = targetVolume / steps;
      const intervalTime = fadeInDuration / steps;

      let currentStep = 0;
      const fadeInterval = setInterval(() => {
        currentStep++;
        backgroundAudio.volume = Math.min(currentStep * volumeIncrement, targetVolume);
        
        if (currentStep >= steps) {
          clearInterval(fadeInterval);
        }
      }, intervalTime);

      backgroundAudioRef.current = backgroundAudio;
    } catch (error) {
      console.debug('Background music creation failed:', error);
    }

    // Call the original onClick handler
    onClick();
  };

  return (
    <div className="flex flex-col items-center gap-9">
      <div 
        className="relative flex items-center justify-center" 
        style={{ 
          width: 540, 
          height: 540,
          transform: 'translateZ(0)',
          willChange: 'transform'
        }}
      >
        <style jsx>{`
          @keyframes pulseRing {
            0% { 
              transform: scale(1) translateZ(0); 
              opacity: 0.6; 
            }
            50% { 
              transform: scale(1.08) translateZ(0); 
              opacity: 0.85; 
            }
            100% { 
              transform: scale(1) translateZ(0); 
              opacity: 0.6; 
            }
          }
          .begin-ring {
            animation: pulseRing 6s ease-in-out infinite;
            will-change: transform, opacity;
            transform: translateZ(0);
            backface-visibility: hidden;
            perspective: 1000px;
          }
        `}</style>
        {[85].map((radius, idx) => (
          <div
            key={radius}
            className="begin-ring absolute rounded-full border-[3px] border-white/25"
            style={{
              inset: radius,
              animationDelay: `${idx * 500}ms`
            }}
          />
        ))}
        <button
          onClick={handleClick}
          data-testid="begin-button"
          className="relative z-10 rounded-full border-[3px] border-white/30 text-[27px] tracking-[0.45em] text-white/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#020617] transition-all duration-300 hover:border-blue-400/70 hover:text-blue-200 disabled:opacity-40 disabled:cursor-not-allowed group"
          style={{ 
            width: '336px', 
            height: '336px', 
            letterSpacing: '0.45em', 
            backdropFilter: 'blur(4px)',
            transform: 'translateZ(0)',
            willChange: 'transform'
          }}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          disabled={disabled}
          aria-label={isLoading ? 'Loading, please wait' : 'Begin galaxy experience'}
        >
          BEGIN
        </button>
      </div>
      {isLoading && (
        <div className="text-base tracking-[0.3em] text-white/60 uppercase">
          Loading...
        </div>
      )}
    </div>
  );
}

export default BeginButton;
