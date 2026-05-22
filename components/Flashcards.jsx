"use client";

import React, { useState } from 'react';
import { Layers, ChevronLeft, ChevronRight, RefreshCw, Zap } from 'lucide-react';

export default function Flashcards({ cards = [] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  if (!cards || cards.length === 0) return null;

  const currentCard = cards[currentIndex];

  // Synthesize a beautiful soft wood block click sound using Web Audio API
  const playClickSound = (isFlip) => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'triangle';
      // Flip has a slightly higher frequency click, slide has a lower tap
      osc.frequency.setValueAtTime(isFlip ? 600 : 400, ctx.currentTime);
      
      gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch (e) {
      // Audio context error
    }
  };

  const handleCardClick = () => {
    playClickSound(true);
    setIsFlipped(!isFlipped);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    if (currentIndex < cards.length - 1) {
      playClickSound(false);
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex((prev) => prev + 1);
      }, 150); // Small delay to let card reset flip state
    }
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    if (currentIndex > 0) {
      playClickSound(false);
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex((prev) => prev - 1);
      }, 150);
    }
  };

  return (
    <div className="cozy-glass" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
      
      {/* Header Info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Layers size={18} style={{ color: 'var(--lavender)' }} />
          <h3 style={{ fontSize: '16px', fontWeight: '600' }}>Kartu Hafalan AI (Flashcards)</h3>
        </div>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          {currentIndex + 1} dari {cards.length} Kartu
        </span>
      </div>

      {/* 3D Flippable Card Container */}
      <div 
        onClick={handleCardClick}
        style={{
          perspective: '1000px',
          width: '100%',
          maxWidth: '360px',
          height: '200px',
          cursor: 'pointer',
          position: 'relative'
        }}
      >
        <div 
          style={{
            width: '100%',
            height: '100%',
            transition: 'transform 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
            transformStyle: 'preserve-3d',
            transform: isFlipped ? 'rotateY(180deg)' : 'none',
            position: 'relative'
          }}
        >
          {/* FRONT Side */}
          <div 
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              background: 'rgba(18, 14, 11, 0.6)',
              border: '2px solid var(--border-light)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '24px',
              textAlign: 'center',
              boxShadow: 'var(--shadow-cozy)'
            }}
          >
            <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--cozy-amber)', fontWeight: '700', marginBottom: '12px' }}>Pertanyaan</span>
            <p style={{ fontSize: '15px', fontWeight: '600', lineHeight: '1.4', overflowY: 'auto', maxHeight: '120px' }}>
              {currentCard.front}
            </p>
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center', marginTop: '16px', fontSize: '11px', color: 'var(--text-muted)' }}>
              <RefreshCw size={10} /> Klik untuk Balik
            </div>
          </div>

          {/* BACK Side (Rotated) */}
          <div 
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              background: 'rgba(26, 20, 16, 0.9)',
              border: '2px solid var(--matcha-green)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              padding: '24px',
              textAlign: 'center',
              boxShadow: '0 0 20px var(--matcha-glow)'
            }}
          >
            <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--matcha-green)', fontWeight: '700', marginBottom: '12px' }}>Jawaban Kuma</span>
            <p style={{ fontSize: '14px', fontWeight: '500', lineHeight: '1.4', overflowY: 'auto', maxHeight: '120px', color: 'var(--text-main)' }}>
              {currentCard.back}
            </p>
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center', marginTop: '16px', fontSize: '11px', color: 'var(--text-muted)' }}>
              <Zap size={10} style={{ color: 'var(--matcha-green)' }} /> Sudah Hafal!
            </div>
          </div>

        </div>
      </div>

      {/* Navigation Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '4px' }}>
        <button 
          onClick={handlePrev} 
          disabled={currentIndex === 0}
          className="cozy-btn cozy-btn-secondary"
          style={{ width: '40px', height: '40px', padding: '0', justifyContent: 'center', borderRadius: '50%' }}
        >
          <ChevronLeft size={20} />
        </button>

        <span style={{ fontSize: '13px', color: 'var(--text-muted)', minWidth: '60px', textAlign: 'center' }}>
          {currentIndex + 1} / {cards.length}
        </span>

        <button 
          onClick={handleNext} 
          disabled={currentIndex === cards.length - 1}
          className="cozy-btn cozy-btn-secondary"
          style={{ width: '40px', height: '40px', padding: '0', justifyContent: 'center', borderRadius: '50%' }}
        >
          <ChevronRight size={20} />
        </button>
      </div>

    </div>
  );
}
