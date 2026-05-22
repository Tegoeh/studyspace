"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Music, CloudRain, Wind, Play, Pause, Tv } from 'lucide-react';

export default function AmbientAudio() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedSound, setSelectedSound] = useState('rain'); // rain, wind, drone, lofi-youtube
  const [volume, setVolume] = useState(0.4);
  const [ytLink, setYtLink] = useState('https://www.youtube.com/embed/jfKfPfyJRdk'); // Default Lofi Girl Live Stream Embed

  // Web Audio API refs
  const audioCtxRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const gainNodeRef = useRef(null);

  // Initialize Web Audio Context
  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
  };

  // Synthesize rain, wind, or brown noise using Web Audio API
  const startSynthesizedSound = (type) => {
    initAudio();
    stopSynthesizedSound();

    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    // Synthesis formulas
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      
      if (type === 'drone') {
        // Brown noise synthesis for cozy deep drone
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5; // Compensate volume
      } else if (type === 'wind') {
        // Pink noise synthesis for wind rustling
        output[i] = (lastOut + (0.12 * white)) / 1.12;
        lastOut = output[i];
        output[i] *= 2.5;
      } else {
        // Rain sound (White noise with custom filters)
        output[i] = white * 0.5;
      }
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    // Filters
    const filter = ctx.createBiquadFilter();
    
    if (type === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1000;
      filter.Q.value = 1.0;
      
      // Gentle modulation for rain gusts
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 0.2; // Slow modulation (0.2 Hz)
      oscGain.gain.value = 300; // Vary frequency by 300Hz
      
      osc.connect(oscGain);
      oscGain.connect(filter.frequency);
      osc.start();
    } else if (type === 'wind') {
      filter.type = 'bandpass';
      filter.frequency.value = 400;
      filter.Q.value = 2.0;

      // Slow wind modulation
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 0.08; // Very slow modulation (0.08 Hz)
      oscGain.gain.value = 250; 
      
      osc.connect(oscGain);
      oscGain.connect(filter.frequency);
      osc.start();
    } else if (type === 'drone') {
      filter.type = 'lowpass';
      filter.frequency.value = 150; // Deep low pass for relaxing hum
    }

    // Gain (Volume) node
    const gainNode = ctx.createGain();
    gainNode.gain.value = volume;
    gainNodeRef.current = gainNode;

    whiteNoise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    whiteNoise.start();
    sourceNodeRef.current = whiteNoise;
  };

  const stopSynthesizedSound = () => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch (e) {
        // Already stopped
      }
      sourceNodeRef.current = null;
    }
  };

  // Adjust volume dynamically
  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = volume;
    }
  }, [volume]);

  // Handle Play/Pause toggle
  const handleTogglePlay = () => {
    if (isPlaying) {
      stopSynthesizedSound();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      if (selectedSound !== 'lofi-youtube') {
        startSynthesizedSound(selectedSound);
      }
    }
  };

  // Handle sound type switch
  const handleSoundChange = (soundType) => {
    setSelectedSound(soundType);
    if (isPlaying) {
      if (soundType === 'lofi-youtube') {
        stopSynthesizedSound();
      } else {
        startSynthesizedSound(soundType);
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopSynthesizedSound();
    };
  }, []);

  return (
    <div className="cozy-glass" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Music size={18} style={{ color: 'var(--cozy-amber)' }} />
        <h3 style={{ fontSize: '16px', fontWeight: '600' }}>Cozy Ambient Sound</h3>
      </div>

      {/* Sound Type Selection Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <button
          onClick={() => handleSoundChange('rain')}
          className="cozy-btn"
          style={{
            padding: '8px 10px',
            fontSize: '12px',
            background: selectedSound === 'rain' ? 'var(--bg-tertiary)' : 'transparent',
            borderColor: selectedSound === 'rain' ? 'var(--cozy-amber)' : 'rgba(230, 126, 34, 0.1)',
            justifyContent: 'center'
          }}
        >
          <CloudRain size={14} style={{ color: '#3498db' }} /> Hujan Kafe
        </button>
        <button
          onClick={() => handleSoundChange('wind')}
          className="cozy-btn"
          style={{
            padding: '8px 10px',
            fontSize: '12px',
            background: selectedSound === 'wind' ? 'var(--bg-tertiary)' : 'transparent',
            borderColor: selectedSound === 'wind' ? 'var(--cozy-amber)' : 'rgba(230, 126, 34, 0.1)',
            justifyContent: 'center'
          }}
        >
          <Wind size={14} style={{ color: '#2ecc71' }} /> Angin Hutan
        </button>
        <button
          onClick={() => handleSoundChange('drone')}
          className="cozy-btn"
          style={{
            padding: '8px 10px',
            fontSize: '12px',
            background: selectedSound === 'drone' ? 'var(--bg-tertiary)' : 'transparent',
            borderColor: selectedSound === 'drone' ? 'var(--cozy-amber)' : 'rgba(230, 126, 34, 0.1)',
            justifyContent: 'center'
          }}
        >
          <Volume2 size={14} style={{ color: 'var(--cozy-amber)' }} /> Deep Drone
        </button>
        <button
          onClick={() => handleSoundChange('lofi-youtube')}
          className="cozy-btn"
          style={{
            padding: '8px 10px',
            fontSize: '12px',
            background: selectedSound === 'lofi-youtube' ? 'var(--bg-tertiary)' : 'transparent',
            borderColor: selectedSound === 'lofi-youtube' ? 'var(--cozy-amber)' : 'rgba(230, 126, 34, 0.1)',
            justifyContent: 'center'
          }}
        >
          <Tv size={14} style={{ color: '#e74c3c' }} /> YouTube Lofi
        </button>
      </div>

      {/* Main controls (Volume + Play Button) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 0' }}>
        <button
          onClick={handleTogglePlay}
          className={`cozy-btn ${isPlaying ? 'cozy-btn-secondary' : 'cozy-btn-matcha'}`}
          style={{ width: '40px', height: '40px', padding: '0', display: 'flex', justifyContent: 'center', alignItems: 'center', borderRadius: '50%' }}
        >
          {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: '2px' }} />}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexGrow: 1 }}>
          {volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            style={{
              flexGrow: 1,
              height: '4px',
              borderRadius: '2px',
              accentColor: 'var(--cozy-amber)',
              background: 'var(--bg-primary)',
              outline: 'none',
              cursor: 'pointer'
            }}
          />
        </div>
      </div>

      {/* Embed YouTube if selected */}
      {selectedSound === 'lofi-youtube' && isPlaying && (
        <div style={{ borderRadius: 'var(--radius-sm)', overflow: 'hidden', height: '80px', background: '#000', border: '1px solid var(--border-light)' }}>
          <iframe
            width="100%"
            height="100%"
            src={`${ytLink}?autoplay=1&mute=0&controls=0&showinfo=0&rel=0`}
            title="Lofi Radio Live"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      {selectedSound === 'lofi-youtube' && (
        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          <span style={{ display: 'block', marginBottom: '4px' }}>Ubah Live Stream Embed URL (Opsional):</span>
          <input 
            type="text" 
            value={ytLink} 
            onChange={(e) => setYtLink(e.target.value)}
            className="cozy-input"
            style={{ fontSize: '10px', padding: '6px' }}
          />
        </div>
      )}
    </div>
  );
}
