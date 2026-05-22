"use client";

import React, { useState } from 'react';
import { Sparkles, Trophy, Award, Zap, Bug } from 'lucide-react';

export default function StudyPet({ sessionSeconds = 0, isStudying = false, debugOverride = null }) {
  const [showDebug, setShowDebug] = useState(false);
  const [simulatedTime, setSimulatedTime] = useState(null);

  // Determine current active seconds (use simulated time if debug override is set)
  const activeSeconds = simulatedTime !== null ? simulatedTime : sessionSeconds;
  const minutes = activeSeconds / 60;

  // Determine Kuma's state
  let kumaState = 'sleeping'; // sleeping, reading, focused, wizard
  let stateTitle = 'Sleeping Kuma (0-30m)';
  let stateDesc = 'Kuma sedang mengumpulkan energi untuk belajar.';
  let stateColor = 'var(--cozy-amber)';
  let glowColor = 'rgba(230, 126, 34, 0.2)';

  if (minutes > 120) {
    kumaState = 'wizard';
    stateTitle = 'Sage Wizard Kuma (>2j)';
    stateDesc = 'Luar biasa! Kuma telah mencapai tingkat penyihir belajar yang bijaksana!';
    stateColor = '#f1c40f'; // Gold
    glowColor = 'rgba(241, 196, 15, 0.35)';
  } else if (minutes > 60) {
    kumaState = 'focused';
    stateTitle = 'Deep Focused Kuma (>1j)';
    stateDesc = 'Kuma sedang dalam mode fokus intens dengan laptopnya!';
    stateColor = 'var(--lavender)'; // Purple
    glowColor = 'rgba(155, 140, 217, 0.35)';
  } else if (minutes > 30) {
    kumaState = 'reading';
    stateTitle = 'Studious Reading Kuma (>30m)';
    stateDesc = 'Pemanasan selesai! Kuma sedang membaca materi dengan kacamata lucunya.';
    stateColor = 'var(--matcha-green)'; // Green
    glowColor = 'rgba(92, 160, 109, 0.3)';
  }

  // Handle manual debug state change
  const handleDebugState = (minutesTarget) => {
    setSimulatedTime(minutesTarget * 60);
  };

  const resetDebug = () => {
    setSimulatedTime(null);
  };

  return (
    <div className="cozy-glass pet-container" style={{ padding: '24px', textAlign: 'center', position: 'relative' }}>
      
      {/* Pet Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: '600' }}>Study Companion</h3>
        <button 
          onClick={() => setShowDebug(!showDebug)} 
          className="cozy-btn cozy-btn-secondary"
          style={{ padding: '4px 8px', fontSize: '11px', minHeight: 'auto' }}
          title="Toggle Debug Simulator"
        >
          <Bug size={14} /> {showDebug ? 'Hide Simulation' : 'Simulate'}
        </button>
      </div>

      {/* Debug Mode Panel */}
      {showDebug && (
        <div style={{
          background: 'var(--bg-primary)',
          border: '1px dashed var(--border-light)',
          borderRadius: 'var(--radius-sm)',
          padding: '10px',
          marginBottom: '16px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '6px',
          justifyContent: 'center',
          fontSize: '12px'
        }}>
          <span style={{ width: '100%', color: 'var(--text-muted)', marginBottom: '4px' }}>Simulasikan Waktu Belajar:</span>
          <button onClick={() => handleDebugState(5)} className="cozy-btn" style={{ padding: '4px 8px', fontSize: '11px' }}>Tidur (5m)</button>
          <button onClick={() => handleDebugState(35)} className="cozy-btn cozy-btn-matcha" style={{ padding: '4px 8px', fontSize: '11px' }}>Baca (35m)</button>
          <button onClick={() => handleDebugState(65)} className="cozy-btn cozy-btn-lavender" style={{ padding: '4px 8px', fontSize: '11px' }}>Fokus (65m)</button>
          <button onClick={() => handleDebugState(125)} className="cozy-btn" style={{ padding: '4px 8px', fontSize: '11px', borderColor: '#f1c40f', color: '#f1c40f' }}>Wizard (125m)</button>
          {simulatedTime !== null && (
            <button onClick={resetDebug} className="cozy-btn" style={{ padding: '4px 8px', fontSize: '11px', background: '#e74c3c', border: 'none', color: '#fff' }}>Reset</button>
          )}
        </div>
      )}

      {/* Character Display Window with Glowing Aura */}
      <div 
        className="pet-display-window"
        style={{
          height: '200px',
          background: 'rgba(18, 14, 11, 0.85)',
          border: `2px solid ${stateColor}`,
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: `0 0 25px ${glowColor}`,
          transition: 'all 0.5s ease'
        }}
      >
        {/* Animated Background Grids/Stars */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: 0.15,
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '16px 16px',
          pointerEvents: 'none'
        }} />

        {/* State Particle Effects */}
        {kumaState === 'wizard' && (
          <div className="wizard-particles">
            <Sparkles style={{ position: 'absolute', top: '20px', left: '20px', color: '#f1c40f', animation: 'float 3s infinite' }} size={16} />
            <Sparkles style={{ position: 'absolute', bottom: '30px', right: '30px', color: '#f39c12', animation: 'float 2.5s infinite 1s' }} size={14} />
            <Sparkles style={{ position: 'absolute', top: '40px', right: '40px', color: '#e67e22', animation: 'float 4s infinite 0.5s' }} size={12} />
          </div>
        )}

        {kumaState === 'focused' && (
          <div className="focus-aura" style={{
            position: 'absolute',
            width: '120px',
            height: '120px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(155, 140, 217, 0.25) 0%, transparent 70%)',
            animation: 'pulse 2s infinite ease-in-out'
          }} />
        )}

        {/* Pixel Pet Render (Retro SVG Grid Style) */}
        <div className="floating-element" style={{ transform: 'scale(1.2)' }}>
          {kumaState === 'sleeping' && (
            <svg width="90" height="90" viewBox="0 0 32 32" style={{ imageRendering: 'pixelated' }}>
              {/* Pillow */}
              <rect x="5" y="20" width="8" height="6" fill="#e8f5e9" rx="1" />
              <rect x="6" y="21" width="6" height="4" fill="#a5d6a7" />
              {/* Body */}
              <rect x="10" y="16" width="16" height="10" fill="#a0522d" rx="1" />
              <rect x="24" y="21" width="3" height="5" fill="#8b4513" />
              <rect x="9" y="15" width="8" height="9" fill="#a0522d" rx="1" />
              {/* Snout */}
              <rect x="8" y="19" width="4" height="4" fill="#f5deb3" />
              <rect x="9" y="20" width="2" height="1" fill="#120e0b" />
              {/* Closed Eyes */}
              <rect x="12" y="17" width="2" height="1" fill="#8b4513" />
              {/* Bear Ears */}
              <rect x="15" y="13" width="3" height="3" fill="#8b4513" />
              <rect x="16" y="14" width="1" height="1" fill="#f5deb3" />
              {/* Sleep Mask */}
              <rect x="11" y="16" width="6" height="2" fill="#5c8a6f" />
              <rect x="10" y="17" width="8" height="1" fill="#5c8a6f" />
              {/* Floating zZZ */}
              <text x="3" y="11" fill="var(--text-muted)" fontSize="7" fontFamily="monospace" style={{ fontWeight: 'bold', animation: 'float 3s infinite' }}>z</text>
              <text x="7" y="8" fill="var(--text-muted)" fontSize="9" fontFamily="monospace" style={{ fontWeight: 'bold', animation: 'float 3s infinite 1s' }}>Z</text>
            </svg>
          )}

          {kumaState === 'reading' && (
            <svg width="90" height="90" viewBox="0 0 32 32" style={{ imageRendering: 'pixelated' }}>
              {/* Body */}
              <rect x="8" y="14" width="16" height="12" fill="#a0522d" rx="1" />
              <rect x="10" y="26" width="4" height="2" fill="#8b4513" />
              <rect x="18" y="26" width="4" height="2" fill="#8b4513" />
              {/* Belly */}
              <rect x="12" y="17" width="8" height="8" fill="#f5deb3" />
              {/* Head */}
              <rect x="10" y="6" width="12" height="10" fill="#a0522d" rx="1" />
              {/* Ears */}
              <rect x="9" y="4" width="3" height="3" fill="#a0522d" />
              <rect x="10" y="5" width="1" height="1" fill="#f5deb3" />
              <rect x="20" y="4" width="3" height="3" fill="#a0522d" />
              <rect x="21" y="5" width="1" height="1" fill="#f5deb3" />
              {/* Snout */}
              <rect x="14" y="11" width="4" height="4" fill="#f5deb3" />
              <rect x="15" y="12" width="2" height="1" fill="#120e0b" />
              <rect x="15" y="14" width="2" height="1" fill="#e74c3c" opacity="0.6" />
              {/* Glasses */}
              <rect x="11" y="8" width="4" height="3" fill="none" stroke="#222" strokeWidth="1" />
              <rect x="17" y="8" width="4" height="3" fill="none" stroke="#222" strokeWidth="1" />
              <rect x="15" y="9" width="2" height="1" fill="#222" />
              {/* Eyes inside glasses */}
              <rect x="12" y="9" width="1" height="1" fill="#120e0b" />
              <rect x="19" y="9" width="1" height="1" fill="#120e0b" />
              {/* Book */}
              <rect x="6" y="20" width="20" height="6" fill="#81c784" rx="1" />
              <path d="M 6 23 L 16 23 L 16 20 Z" fill="#fff" />
              <path d="M 16 23 L 26 23 L 16 20 Z" fill="#fff" />
              <line x1="16" y1="20" x2="16" y2="26" stroke="#4caf50" strokeWidth="1" />
            </svg>
          )}

          {kumaState === 'focused' && (
            <svg width="90" height="90" viewBox="0 0 32 32" style={{ imageRendering: 'pixelated' }}>
              {/* Books on the side */}
              <rect x="2" y="20" width="7" height="6" fill="#e74c3c" rx="1" />
              <rect x="3" y="17" width="5" height="3" fill="#3498db" rx="1" />
              {/* Body */}
              <rect x="9" y="14" width="14" height="12" fill="#a0522d" rx="1" />
              {/* Belly */}
              <rect x="12" y="17" width="8" height="8" fill="#f5deb3" />
              {/* Head */}
              <rect x="10" y="6" width="12" height="9" fill="#a0522d" rx="1" />
              {/* Ears */}
              <rect x="9" y="4" width="3" height="3" fill="#a0522d" />
              <rect x="20" y="4" width="3" height="3" fill="#a0522d" />
              {/* Snout & Nose */}
              <rect x="14" y="11" width="4" height="3" fill="#f5deb3" />
              <rect x="15" y="11" width="2" height="1" fill="#120e0b" />
              {/* Glasses */}
              <rect x="11" y="8" width="3" height="2" fill="none" stroke="#9b8cd9" strokeWidth="1" />
              <rect x="18" y="8" width="3" height="2" fill="none" stroke="#9b8cd9" strokeWidth="1" />
              <rect x="12" y="9" width="1" height="1" fill="#120e0b" />
              <rect x="19" y="9" width="1" height="1" fill="#120e0b" />
              {/* Arms typing */}
              <rect x="7" y="17" width="4" height="3" fill="#a0522d" />
              <rect x="21" y="17" width="4" height="3" fill="#a0522d" />
              {/* Laptop */}
              <rect x="11" y="21" width="10" height="2" fill="#2c3e50" />
              <rect x="12" y="17" width="8" height="5" fill="#34495e" rx="1" />
              <rect x="13" y="18" width="6" height="3" fill="#9b8cd9" opacity="0.8" />
            </svg>
          )}

          {kumaState === 'wizard' && (
            <svg width="95" height="95" viewBox="0 0 32 32" style={{ imageRendering: 'pixelated' }}>
              {/* Floating Magic Book */}
              <g style={{ animation: 'float 2.5s infinite 0.5s' }}>
                <rect x="2" y="10" width="8" height="5" fill="#9b59b6" rx="1" />
                <path d="M 2 13 L 6 13 L 6 11 Z" fill="#f5ebe6" />
                <path d="M 6 13 L 10 13 L 6 11 Z" fill="#f5ebe6" />
              </g>
              {/* Starry Wizard Hat */}
              <path d="M 16 1 L 12 7 L 20 7 Z" fill="#f1c40f" />
              <rect x="10" y="6" width="12" height="2" fill="#e67e22" />
              {/* Kuma Body */}
              <rect x="9" y="14" width="14" height="12" fill="#a0522d" rx="1" />
              <rect x="12" y="17" width="8" height="8" fill="#f5deb3" />
              {/* Head */}
              <rect x="10" y="8" width="12" height="7" fill="#a0522d" />
              <rect x="9" y="9" width="1" height="5" fill="#a0522d" />
              <rect x="22" y="9" width="1" height="5" fill="#a0522d" />
              {/* Nose & Mouth */}
              <rect x="14" y="12" width="4" height="3" fill="#f5deb3" />
              <rect x="15" y="12" width="2" height="1" fill="#120e0b" />
              {/* Soft Golden Glasses */}
              <rect x="11" y="9" width="3" height="3" fill="none" stroke="#f1c40f" strokeWidth="1" />
              <rect x="18" y="9" width="3" height="3" fill="none" stroke="#f1c40f" strokeWidth="1" />
              <rect x="12" y="10" width="1" height="1" fill="#120e0b" />
              <rect x="19" y="10" width="1" height="1" fill="#120e0b" />
              {/* Glowing Aura Behind Head */}
              <circle cx="16" cy="11" r="5" fill="none" stroke="#f1c40f" strokeWidth="0.5" strokeDasharray="2 2" />
              {/* Wizard Robe Trim */}
              <rect x="9" y="15" width="14" height="2" fill="#f1c40f" />
              {/* Steaming Coffee Cup */}
              <rect x="22" y="20" width="6" height="5" fill="#fff" rx="1" />
              <rect x="26" y="21" width="2" height="3" fill="none" stroke="#fff" strokeWidth="1" />
              <path d="M 23 18 C 23 17, 24 17, 24 16 C 24 15, 25 15, 25 14" stroke="#e67e22" strokeWidth="0.5" fill="none" />
              <path d="M 25 18 C 25 17, 26 17, 26 16 C 26 15, 27 15, 27 14" stroke="#e67e22" strokeWidth="0.5" fill="none" />
            </svg>
          )}
        </div>
      </div>

      {/* Pet Status Details */}
      <div style={{ marginTop: '16px' }}>
        <h4 className="pixel-text" style={{ 
          fontSize: '22px', 
          color: stateColor, 
          letterSpacing: '0.5px',
          textShadow: `0 0 10px ${glowColor}`,
          marginBottom: '4px' 
        }}>
          {kumaState === 'sleeping' && '🐻 Sleeping Kuma'}
          {kumaState === 'reading' && '📖 Reading Kuma'}
          {kumaState === 'focused' && '💻 Focused Kuma'}
          {kumaState === 'wizard' && '✨ Wizard Kuma'}
        </h4>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', minHeight: '40px', lineHeight: '1.4' }}>
          {stateDesc}
        </p>

        {/* Level & XP Bars */}
        <div style={{ marginTop: '12px', textAlign: 'left', background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
            <span>Level {Math.floor(minutes / 20) + 1}</span>
            <span>XP: {Math.floor(activeSeconds % 1200)} / 1200</span>
          </div>
          <div style={{ width: '100%', height: '8px', background: 'var(--bg-primary)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ 
              width: `${(activeSeconds % 1200) / 12}%`, 
              height: '100%', 
              background: `linear-gradient(to right, ${stateColor}, #e67e22)`,
              transition: 'width 0.5s ease-out'
            }} />
          </div>
        </div>
      </div>
      
      {/* Mini tip */}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'center', marginTop: '12px', fontSize: '11px', color: 'var(--text-muted)' }}>
        <Zap size={12} style={{ color: stateColor }} />
        <span>Belajar terus untuk melatih Kuma!</span>
      </div>

      <style>{`
        @keyframes pulse {
          0% { transform: scale(0.9); opacity: 0.2; }
          50% { transform: scale(1.1); opacity: 0.5; }
          100% { transform: scale(0.9); opacity: 0.2; }
        }
      `}</style>
    </div>
  );
}
