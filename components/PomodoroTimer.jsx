"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, SkipForward, Flame, Bell, Award, Coffee, BookOpen } from 'lucide-react';
import StudyPet from './StudyPet';
import { supabase, isSupabaseConfigured } from '../utils/supabaseClient';

export default function PomodoroTimer({ onXPAdded, onStreakUpdated, userProfile }) {
  // Modes: 'focus' | 'shortBreak' | 'longBreak'
  const [mode, setMode] = useState('focus');
  const [isActive, setIsActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [sessionSeconds, setSessionSeconds] = useState(0); // Tracks current continuous study seconds
  const [category, setCategory] = useState('Matematika'); // Math, Science, Language, Coding, General

  // Default times in seconds
  const TIMES = {
    focus: 25 * 60,
    shortBreak: 5 * 60,
    longBreak: 15 * 60
  };

  const timerRef = useRef(null);

  // Synthesize a beautiful copper chime/Tibetan bell when timer finishes
  const playBellSound = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      // Node creation
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 (main tone)

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(880, ctx.currentTime); // A5 (overtone)
      
      gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
      // Exponential decay for beautiful bell chime ring out
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3.0);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 3.0);
      osc2.stop(ctx.currentTime + 3.0);
    } catch (e) {
      console.error("Gagal memutar bell chime:", e);
    }
  };

  // Toggle Timer
  const handleToggle = () => {
    setIsActive(!isActive);
  };

  // Reset Timer
  const handleReset = () => {
    setIsActive(false);
    setSecondsLeft(TIMES[mode]);
    if (mode === 'focus') {
      setSessionSeconds(0);
    }
  };

  // Switch modes manually
  const handleModeChange = (newMode) => {
    setIsActive(false);
    setMode(newMode);
    setSecondsLeft(TIMES[newMode]);
    if (newMode === 'focus') {
      setSessionSeconds(0);
    }
  };

  // Log study session completion to Supabase / LocalStorage
  const logStudySession = async (minutes) => {
    const studyLog = {
      duration_minutes: minutes,
      category: category,
      notes: `Sesi Pomodoro Fokus ${category} berhasil diselesaikan.`
    };

    if (isSupabaseConfigured() && supabase) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          // Log to supabase
          const { error } = await supabase
            .from('study_logs')
            .insert([{ ...studyLog, user_id: user.id }]);
          
          if (error) throw error;
          
          // Update profile XP & Streaks
          const xpGained = minutes * 10;
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

          if (profile) {
            const todayStr = new Date().toISOString().split('T')[0];
            let newStreak = profile.current_streak;
            
            if (profile.last_study_date !== todayStr) {
              if (profile.last_study_date === new Date(Date.now() - 86400000).toISOString().split('T')[0] || !profile.last_study_date) {
                newStreak += 1;
              } else {
                newStreak = 1;
              }
            }

            const newTotalXp = profile.total_xp + xpGained;
            const newLevel = Math.floor(newTotalXp / 1000) + 1;

            const { error: profileError } = await supabase
              .from('profiles')
              .update({
                total_xp: newTotalXp,
                level: newLevel,
                current_streak: newStreak,
                last_study_date: todayStr,
                updated_at: new Date().toISOString()
              })
              .eq('id', user.id);

            if (profileError) throw profileError;

            // Trigger parent updates
            if (onXPAdded) onXPAdded(newTotalXp, newLevel);
            if (onStreakUpdated) onStreakUpdated(newStreak);
          }
        }
      } catch (e) {
        console.error("Gagal mencatat log ke Supabase:", e);
      }
    } else {
      // LocalStorage Fallback logging
      const localLogs = JSON.parse(localStorage.getItem('local_study_logs') || '[]');
      localLogs.push({ ...studyLog, id: Date.now(), created_at: new Date().toISOString() });
      localStorage.setItem('local_study_logs', JSON.stringify(localLogs));

      // Local Profile calculations
      const xpGained = minutes * 10;
      const localProfile = JSON.parse(localStorage.getItem('local_profile') || '{"total_xp":0,"level":1,"current_streak":0,"last_study_date":null}');
      
      const todayStr = new Date().toISOString().split('T')[0];
      let newStreak = localProfile.current_streak;
      
      if (localProfile.last_study_date !== todayStr) {
        if (localProfile.last_study_date === new Date(Date.now() - 86400000).toISOString().split('T')[0] || !localProfile.last_study_date) {
          newStreak += 1;
        } else {
          newStreak = 1;
        }
      }

      const newTotalXp = localProfile.total_xp + xpGained;
      const newLevel = Math.floor(newTotalXp / 1000) + 1;

      const updatedProfile = {
        total_xp: newTotalXp,
        level: newLevel,
        current_streak: newStreak,
        last_study_date: todayStr
      };

      localStorage.setItem('local_profile', JSON.stringify(updatedProfile));
      
      if (onXPAdded) onXPAdded(newTotalXp, newLevel);
      if (onStreakUpdated) onStreakUpdated(newStreak);
    }
  };

  // Timer Tick Core Logic
  useEffect(() => {
    if (isActive && secondsLeft > 0) {
      timerRef.current = setInterval(() => {
        setSecondsLeft((prev) => prev - 1);
        if (mode === 'focus') {
          setSessionSeconds((prev) => prev + 1);
        }
      }, 1000);
    } else if (secondsLeft === 0) {
      setIsActive(false);
      playBellSound();
      
      // Auto session completion
      if (mode === 'focus') {
        const completedMinutes = Math.round(TIMES.focus / 60);
        logStudySession(completedMinutes);
        alert(`Selamat! Anda telah menyelesaikan sesi belajar ${completedMinutes} menit. Kuma bangga dengan Anda!`);
        // Switch to Break automatically
        handleModeChange('shortBreak');
      } else {
        alert("Waktu istirahat selesai! Ayo bersiap fokus belajar lagi.");
        handleModeChange('focus');
      }
    }

    return () => clearInterval(timerRef.current);
  }, [isActive, secondsLeft, mode]);

  // Format seconds to MM:SS
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  // Circular progress math
  const totalTime = TIMES[mode];
  const progressRatio = secondsLeft / totalTime;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* 2-Column Core Study Layout (Pet + Timer) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px', width: '100%' }}>
        
        {/* Render Study Pet */}
        <StudyPet sessionSeconds={sessionSeconds} isStudying={isActive && mode === 'focus'} />

        {/* Circular Countdown Timer Screen */}
        <div className="cozy-glass" style={{ padding: '30px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          
          {/* Mode Switch Tabs */}
          <div style={{ display: 'flex', gap: '6px', background: 'var(--bg-primary)', padding: '4px', borderRadius: 'var(--radius-sm)', marginBottom: '24px' }}>
            <button 
              onClick={() => handleModeChange('focus')} 
              className="cozy-btn"
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                background: mode === 'focus' ? 'var(--matcha-green)' : 'transparent',
                color: mode === 'focus' ? 'var(--text-dark)' : 'var(--text-main)',
                border: 'none'
              }}
            >
              <BookOpen size={13} /> Fokus
            </button>
            <button 
              onClick={() => handleModeChange('shortBreak')} 
              className="cozy-btn"
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                background: mode === 'shortBreak' ? 'var(--cozy-amber)' : 'transparent',
                color: mode === 'shortBreak' ? 'var(--text-dark)' : 'var(--text-main)',
                border: 'none'
              }}
            >
              <Coffee size={13} /> Rehat Pendek
            </button>
            <button 
              onClick={() => handleModeChange('longBreak')} 
              className="cozy-btn"
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                background: mode === 'longBreak' ? 'var(--cozy-amber)' : 'transparent',
                color: mode === 'longBreak' ? 'var(--text-dark)' : 'var(--text-main)',
                border: 'none'
              }}
            >
              <Coffee size={13} /> Rehat Panjang
            </button>
          </div>

          {/* Subject Kategori Selector (Only for Focus Mode) */}
          {mode === 'focus' && (
            <div style={{ marginBottom: '20px', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Topik Belajar:</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="cozy-input"
                style={{ width: '140px', padding: '6px 10px', fontSize: '13px', background: 'var(--bg-primary)' }}
              >
                <option value="Matematika">Matematika</option>
                <option value="Sains">Sains</option>
                <option value="Coding">Coding</option>
                <option value="Bahasa">Bahasa</option>
                <option value="Sosial">Ilmu Sosial</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
          )}

          {/* Circular SVG Timer Display */}
          <div style={{ position: 'relative', width: '180px', height: '180px', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '24px' }}>
            <svg width="180" height="180" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
              {/* Background circle */}
              <circle cx="50" cy="50" r="45" fill="transparent" stroke="var(--bg-primary)" strokeWidth="6" />
              {/* Animated Progress circle */}
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="transparent"
                stroke={mode === 'focus' ? 'var(--matcha-green)' : 'var(--cozy-amber)'}
                strokeWidth="6"
                strokeDasharray="282.7"
                strokeDashoffset={282.7 - (282.7 * (1 - progressRatio))}
                strokeLinecap="round"
                style={{ 
                  transition: isActive ? 'stroke-dashoffset 1s linear' : 'stroke-dashoffset 0.4s ease',
                  filter: `drop-shadow(0 0 6px ${mode === 'focus' ? 'var(--matcha-glow)' : 'var(--cozy-amber-glow)'})`
                }}
              />
            </svg>

            {/* Centered Timer Text */}
            <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
              <span className="pixel-text" style={{ fontSize: '38px', letterSpacing: '0', fontWeight: 'bold' }}>
                {formatTime(secondsLeft)}
              </span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '2px' }}>
                {mode === 'focus' ? '⚡ Fokus' : '☕ Istirahat'}
              </span>
            </div>
          </div>

          {/* Timer Playback Buttons */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              onClick={handleToggle} 
              className={`cozy-btn ${isActive ? 'cozy-btn-secondary' : (mode === 'focus' ? 'cozy-btn-matcha' : 'cozy-btn-lavender')}`}
              style={{ padding: '10px 24px', fontSize: '15px' }}
            >
              {isActive ? <><Pause size={16} /> Jeda</> : <><Play size={16} /> Mulai</>}
            </button>
            <button 
              onClick={handleReset} 
              className="cozy-btn cozy-btn-secondary" 
              title="Reset Timer"
              style={{ width: '42px', padding: '0', justifyContent: 'center' }}
            >
              <RotateCcw size={16} />
            </button>
            <button 
              onClick={() => handleModeChange(mode === 'focus' ? 'shortBreak' : 'focus')} 
              className="cozy-btn cozy-btn-secondary" 
              title="Skip Mode"
              style={{ width: '42px', padding: '0', justifyContent: 'center' }}
            >
              <SkipForward size={16} />
            </button>
          </div>

          {/* User Quick Stat Mini Badge */}
          <div style={{ display: 'flex', gap: '16px', marginTop: '24px', borderTop: '1px solid rgba(230,126,34,0.1)', paddingTop: '16px', width: '100%', justifyContent: 'space-around', fontSize: '12px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-muted)' }}>XP Level</span>
              <span style={{ fontWeight: '700', fontSize: '14px', color: 'var(--cozy-amber)' }}>{userProfile.level}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-muted)' }}>Streak Harian</span>
              <span style={{ fontWeight: '700', fontSize: '14px', color: 'var(--cozy-amber)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <Flame size={12} fill="currentColor" /> {userProfile.current_streak} Hari
              </span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
