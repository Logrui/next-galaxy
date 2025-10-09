/**
 * StationPanel Component - UI panel that appears at galaxy stations
 * 
 * Features:
 * - Semi-transparent glassmorphism design
 * - Rounded rectangle container
 * - Station-specific content
 */

'use client';

import React from 'react';
import { ChatStation } from '../chat/ChatStation';

interface StationPanelProps {
  stationName: string;
  onClose?: () => void;
}

export function StationPanel({ stationName, onClose }: StationPanelProps) {
  React.useEffect(() => {
    console.log('StationPanel: Mounted with station:', stationName);
  }, [stationName]);

  const getStationContent = () => {
    switch (stationName) {
      case 'Station Alpha':
        return {
          title: 'About Me',
          description: 'Northern sector observation post. Primary monitoring station for stellar formation patterns.',
          stats: ['Active Sensors: 24', 'Data Streams: 8', 'Uptime: 99.7%']
        };
      case 'Station Stellar':
        return {
          title: 'Stellar Core Observatory',
          description: 'Western research facility specializing in core dynamics and energy distribution analysis.',
          stats: ['Core Temp: 15.7M K', 'Energy Output: 3.8e26 W', 'Stability: Optimal']
        };
      case 'Station Particle':
        return {
          title: 'Portfolio',
          description: 'Southern quadrant facility tracking particle trajectories and orbital mechanics.',
          stats: ['Tracked Particles: 2.1M', 'Collision Events: 847', 'Orbit Cycles: 12,453']
        };
      case 'Station Galaxy':
        return {
          title: 'Galaxy Hub Command',
          description: 'Eastern edge command center coordinating all station operations and communications.',
          stats: ['Connected Stations: 5', 'Bandwidth: 10 Tb/s', 'Latency: 0.3ms']
        };
      case 'Station Chat':
        return {
          title: 'Communications Relay',
          description: 'Connect to the galactic network and send messages.',
          stats: []
        };
      case 'Station Nexus':
        return {
          title: 'Nexus Central',
          description: 'Upper central viewpoint providing comprehensive galaxy-wide surveillance and analysis.',
          stats: ['Coverage: 360°', 'Resolution: 4K', 'AI Systems: Active']
        };
      default:
        return {
          title: 'Unknown Station',
          description: 'Station information unavailable.',
          stats: []
        };
    }
  };

  const content = getStationContent();

  return (
    <div 
      className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[150] pointer-events-auto"
      style={{
        animation: 'fadeIn 600ms ease-out forwards',
      }}
    >
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translate(-50%, -45%); }
          to { opacity: 1; transform: translate(-50%, -50%); }
        }
      `}</style>
      
      <div
        className="relative rounded-2xl px-12 py-10 min-h-[900px] min-w-[700px] max-w-[1200px]"
        style={{
          backdropFilter: 'blur(16px)',
          background: 'rgba(0, 0, 0, 0.4)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          boxShadow: '0 12px 48px rgba(0, 0, 0, 0.5)',
        }}
      >


        {/* Title */}
        {content.title === 'Communications Relay' ? (
          <ChatStation />
        ) : (
          <>
            <h2 
          className="text-3xl font-medium text-white/90 mb-4 tracking-wide"
          style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
        >
          {content.title}
        </h2>

        {/* Description */}
        <p 
          className="text-white/70 text-base leading-relaxed mb-6"
          style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
        >
          {content.description}
        </p>

        {/* Stats */}
        {content.stats.length > 0 && (
          <div className="space-y-2 pt-4 border-t border-white/10">
            {content.stats.map((stat, idx) => (
              <div 
                key={idx}
                className="flex items-center gap-3 text-sm text-white/60"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400/60" />
                <span>{stat}</span>
              </div>
            ))}
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}

export default StationPanel;
