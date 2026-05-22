"use client";

import React, { useState, useEffect } from 'react';
import { 
  supabase, 
  isSupabaseConfigured, 
  saveSupabaseCredentials, 
  clearSupabaseCredentials, 
  supabaseConfig 
} from '../utils/supabaseClient';
import PomodoroTimer from '../components/PomodoroTimer';
import TodoList from '../components/TodoList';
import AIChatBot from '../components/AIChatBot';
import AmbientAudio from '../components/AmbientAudio';
import FriendsPanel from '../components/FriendsPanel';
import AnalyticsDashboard from '../components/AnalyticsDashboard';
import { 
  Flame, Settings, LogOut, Database, Sparkles, Coffee, 
  ChevronRight, X, RefreshCw 
} from 'lucide-react';

export default function Home() {
  // SSR Mounting State
  const [mounted, setMounted] = useState(false);

  // Auth & Connection States
  const [session, setSession] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'signup'
  
  // Auth Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Settings States
  const [showSettings, setShowSettings] = useState(false);
  const [supabaseUrlInput, setSupabaseUrlInput] = useState('');
  const [supabaseKeyInput, setSupabaseKeyInput] = useState('');
  const [geminiKeyInput, setGeminiKeyInput] = useState('');

  // Global Profile state (syncs across Pomodoro actions)
  const [profile, setProfile] = useState({
    username: 'Guest Scholar 🐻',
    avatar_url: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=guest',
    level: 1,
    total_xp: 0,
    current_streak: 0
  });

  // Pastikan inisialisasi hanya berjalan di client-side
  useEffect(() => {
    setMounted(true);
    setSupabaseUrlInput(supabaseConfig.url || '');
    setSupabaseKeyInput(supabaseConfig.key || '');
    setGeminiKeyInput(localStorage.getItem('gemini_api_key') || '');
  }, []);

  // Fetch / Sync profile from Supabase or LocalStorage
  const fetchProfile = async () => {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

          if (error && error.code !== 'PGRST116') throw error;
          
          if (data) {
            setProfile({
              username: data.username || 'Scholar 🐻',
              avatar_url: data.avatar_url || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${data.username || 'user'}`,
              level: data.level || 1,
              total_xp: data.total_xp || 0,
              current_streak: data.current_streak || 0
            });
          } else {
            // Jika data profil belum ada di database, buat profil default
            const fallbackUsername = user.email.split('@')[0];
            const defaultAvatar = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${fallbackUsername}`;
            
            const { error: insertError } = await supabase
              .from('profiles')
              .insert([
                { 
                  id: user.id, 
                  username: fallbackUsername, 
                  avatar_url: defaultAvatar,
                  level: 1,
                  total_xp: 0,
                  current_streak: 0
                }
              ]);

            if (!insertError) {
              setProfile({
                username: fallbackUsername,
                avatar_url: defaultAvatar,
                level: 1,
                total_xp: 0,
                current_streak: 0
              });
            }
          }
        }
      } catch (e) {
        console.error('Gagal mengambil profil dari Supabase:', e);
      }
    } else {
      // Local Guest Profile fallback
      const localProfile = JSON.parse(localStorage.getItem('local_profile') || 'null');
      if (localProfile) {
        setProfile({
          username: 'Guest Scholar 🐻',
          avatar_url: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=guest',
          level: localProfile.level || 1,
          total_xp: localProfile.total_xp || 0,
          current_streak: localProfile.current_streak || 0
        });
      } else {
        const defaultProfile = { level: 1, total_xp: 0, current_streak: 0 };
        localStorage.setItem('local_profile', JSON.stringify(defaultProfile));
      }
    }
  };

  // Check auth session
  useEffect(() => {
    if (!mounted) return;

    if (isSupabaseConfigured() && supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        if (session) {
          fetchProfile();
        } else {
          // Jika belum ada sesi aktif, tampilkan modal masuk tapi perbolehkan guest
          setShowAuthModal(true);
        }
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
        if (session) {
          setShowAuthModal(false);
          fetchProfile();
        }
      });

      return () => subscription.unsubscribe();
    } else {
      // Tidak terkonfigurasi = gunakan Guest Mode
      setIsGuest(true);
      fetchProfile();
    }
  }, [mounted]);

  // Handler XP / Level completed
  const handleXPAdded = (newXp, newLevel) => {
    setProfile((prev) => ({
      ...prev,
      total_xp: newXp,
      level: newLevel
    }));
  };

  // Handler Streak completed
  const handleStreakUpdated = (newStreak) => {
    setProfile((prev) => ({
      ...prev,
      current_streak: newStreak
    }));
  };

  // Auth Operations
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) return;
    
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setShowAuthModal(false);
    } catch (error) {
      alert(`Gagal Login: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) return;

    setIsLoading(true);
    try {
      const cleanUsername = username.trim();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: cleanUsername
          }
        }
      });
      if (error) throw error;
      
      // Catat profil di database profiles jika pendaftaran berhasil
      if (data?.user) {
        await supabase.from('profiles').insert([
          {
            id: data.user.id,
            username: cleanUsername,
            avatar_url: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${cleanUsername}`,
            level: 1,
            total_xp: 0,
            current_streak: 0
          }
        ]);
      }
      
      alert('Pendaftaran berhasil! Akun Anda sudah dibuat dan masuk otomatis.');
      setShowAuthModal(false);
    } catch (error) {
      alert(`Gagal Mendaftar: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured() && supabase) {
      await supabase.auth.signOut();
      setSession(null);
      setIsGuest(true);
      fetchProfile();
    } else {
      setIsGuest(true);
      fetchProfile();
    }
  };

  const startAsGuest = () => {
    setIsGuest(true);
    setShowAuthModal(false);
    fetchProfile();
  };

  // Settings Save
  const handleSaveSettings = (e) => {
    e.preventDefault();
    
    // Simpan Gemini Key jika dimasukkan
    if (geminiKeyInput.trim()) {
      localStorage.setItem('gemini_api_key', geminiKeyInput.trim());
    } else {
      localStorage.removeItem('gemini_api_key');
    }

    // Simpan Supabase credentials jika dimasukkan keduanya
    if (supabaseUrlInput.trim() && supabaseKeyInput.trim()) {
      saveSupabaseCredentials(supabaseUrlInput.trim(), supabaseKeyInput.trim());
    } else {
      window.location.reload();
    }
  };

  // Render loading state saat inisialisasi awal SSR
  if (!mounted) {
    return (
      <div style={{
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh', 
        background: '#120e0b', 
        color: '#e67e22',
        fontFamily: 'var(--font-pixel), monospace'
      }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw size={48} className="spinning" style={{ marginBottom: '16px' }} />
          <h2 style={{ fontSize: '24px' }}>MEMUAT COZY CAFE...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Partikel debu ambient */}
      <div className="ambient-bg" />
      <div className="dust-container">
        {[...Array(20)].map((_, i) => (
          <div 
            key={i} 
            className="dust" 
            style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 12}s`,
              animationDuration: `${10 + Math.random() * 15}s`
            }} 
          />
        ))}
      </div>

      {/* Header Utama / Navigasi */}
      <header className="cozy-header">
        <div className="cozy-logo">
          <Coffee size={24} style={{ color: 'var(--cozy-amber)' }} />
          <h1>StudySpace</h1>
          <span className="cozy-badge" style={{ fontSize: '11px', background: 'rgba(230,126,34,0.1)', color: 'var(--cozy-amber)', padding: '2px 8px', borderRadius: '12px', fontWeight: '600' }}>
            {isSupabaseConfigured() ? (session ? 'Supabase Sync 🟢' : 'Belum Login 👤') : 'Guest Mode Offline 👤'}
          </span>
        </div>

        {/* Info Cepat Pengguna */}
        <div className="user-controls">
          <div className="cozy-glass user-card-info" style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 14px', borderRadius: 'var(--radius-sm)' }}>
            <img 
              src={profile.avatar_url} 
              alt="Avatar" 
              style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--bg-primary)', border: '1px solid var(--border-light)' }} 
            />
            <div style={{ textAlign: 'left', fontSize: '12px' }}>
              <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>{profile.username}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                <span>Level {profile.level}</span>
                <Flame size={12} fill="var(--cozy-amber)" style={{ color: 'var(--cozy-amber)' }} />
                <span>{profile.current_streak} Streak</span>
              </div>
            </div>
          </div>

          {/* Tombol aksi */}
          <button onClick={() => setShowSettings(true)} className="cozy-btn cozy-btn-secondary" title="Pengaturan Koneksi DB / AI">
            <Settings size={16} />
          </button>

          {isSupabaseConfigured() && session ? (
            <button onClick={handleSignOut} className="cozy-btn" style={{ borderColor: 'rgba(231,76,60,0.3)', color: '#e74c3c' }} title="Log Out">
              <LogOut size={16} />
            </button>
          ) : (
            isSupabaseConfigured() && (
              <button onClick={() => setShowAuthModal(true)} className="cozy-btn cozy-btn-matcha">
                Login / Signup
              </button>
            )
          )}
        </div>
      </header>

      {/* Layout Grid 3-Kolom Cozy Cafe */}
      <main className="main-content">
        <div className="study-grid">
          
          {/* Kolom 1 (Kiri): TodoList, Analytics, AmbientAudio */}
          <div className="grid-column">
            <TodoList />
            <AnalyticsDashboard />
            <AmbientAudio />
          </div>

          {/* Kolom 2 (Tengah - FOKUS): Pomodoro Timer */}
          <div className="grid-column">
            <PomodoroTimer 
              onXPAdded={handleXPAdded} 
              onStreakUpdated={handleStreakUpdated} 
              userProfile={profile} 
            />
          </div>

          {/* Kolom 3 (Kanan): Gemini AI Chat & Friends */}
          <div className="grid-column">
            <AIChatBot />
            <FriendsPanel />
          </div>

        </div>
      </main>

      {/* ====================================================================
          MODALS & OVERLAYS
          ==================================================================== */}

      {/* 1. Supabase Auth Modal (SignUp/Login) */}
      {showAuthModal && isSupabaseConfigured() && (
        <div className="auth-overlay">
          <div className="cozy-glass auth-card">
            
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
              <div style={{ width: '48px', height: '48px', background: 'rgba(230,126,34,0.1)', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <Coffee size={24} style={{ color: 'var(--cozy-amber)' }} />
              </div>
            </div>

            <h2 style={{ fontSize: '20px', marginBottom: '6px' }}>Selamat Datang di StudySpace</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '24px' }}>
              Masuk untuk menyelaraskan catatan belajar, strek harian, dan teman secara real-time.
            </p>

            {/* Tabs */}
            <div className="auth-tabs">
              <button 
                onClick={() => setAuthTab('login')} 
                className={`auth-tab ${authTab === 'login' ? 'active' : ''}`}
              >
                Log In
              </button>
              <button 
                onClick={() => setAuthTab('signup')} 
                className={`auth-tab ${authTab === 'signup' ? 'active' : ''}`}
              >
                Sign Up
              </button>
            </div>

            {/* Auth Form */}
            <form onSubmit={authTab === 'login' ? handleLogin : handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {authTab === 'signup' && (
                <input 
                  type="text" 
                  placeholder="Buat Username Anda..."
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="cozy-input"
                  required
                />
              )}
              
              <input 
                type="email" 
                placeholder="Masukkan Email..."
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="cozy-input"
                required
              />

              <input 
                type="password" 
                placeholder="Masukkan Password..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="cozy-input"
                required
              />

              <button type="submit" disabled={isLoading} className="cozy-btn cozy-btn-matcha" style={{ justifyContent: 'center', padding: '12px', marginTop: '6px' }}>
                {isLoading ? <RefreshCw size={16} className="spinning" /> : (authTab === 'login' ? 'Masuk ke Kafe' : 'Daftar Akun Baru')}
              </button>
            </form>

            <div style={{ margin: '16px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }} />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Atau</span>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }} />
            </div>

            {/* Guest Mode fallback */}
            <button 
              onClick={startAsGuest} 
              className="cozy-btn cozy-btn-secondary" 
              style={{ width: '100%', justifyContent: 'center', padding: '10px' }}
            >
              Mulai sebagai Tamu (Mode Offline) <ChevronRight size={14} />
            </button>

          </div>
        </div>
      )}

      {/* 2. Global Settings Modal */}
      {showSettings && (
        <div className="auth-overlay">
          <div className="cozy-glass auth-card" style={{ maxWidth: '500px', textAlign: 'left' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Settings size={18} style={{ color: 'var(--cozy-amber)' }} />
                <h3 style={{ fontSize: '16px', fontWeight: '700' }}>Pengaturan Koneksi Kafe</h3>
              </div>
              <button 
                onClick={() => setShowSettings(false)} 
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Gemini Section */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--lavender)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={14} /> Gemini AI API Key (Lokal)
                </span>
                <input 
                  type="password" 
                  placeholder="Masukkan Kunci API Gemini..."
                  value={geminiKeyInput}
                  onChange={(e) => setGeminiKeyInput(e.target.value)}
                  className="cozy-input"
                  style={{ fontSize: '12px' }}
                />
                <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                  Catatan: Aplikasi memprioritaskan API Key aman dari sisi server. Isi field ini jika Anda ingin menimpa atau menggunakan API Key mandiri di sisi klien.
                </span>
              </div>

              <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)' }} />

              {/* Supabase Section */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--cozy-amber)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Database size={14} /> Supabase Credentials (Database)
                </span>
                
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Project URL:</span>
                <input 
                  type="text" 
                  placeholder="https://xxxx.supabase.co"
                  value={supabaseUrlInput}
                  onChange={(e) => setSupabaseUrlInput(e.target.value)}
                  className="cozy-input"
                  style={{ fontSize: '11px' }}
                />

                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>API Anon Key:</span>
                <input 
                  type="password" 
                  placeholder="eyJhbGciOi..."
                  value={supabaseKeyInput}
                  onChange={(e) => setSupabaseKeyInput(e.target.value)}
                  className="cozy-input"
                  style={{ fontSize: '11px' }}
                />
                
                <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                  Digunakan untuk menyimpan streaks harian, todo-list, dan daftar teman secara online.
                </span>
              </div>

              {isSupabaseConfigured() && (
                <button 
                  type="button"
                  onClick={clearSupabaseCredentials}
                  className="cozy-btn"
                  style={{ borderColor: 'rgba(231,76,60,0.3)', color: '#e74c3c', fontSize: '11px', justifyContent: 'center', padding: '6px' }}
                >
                  Putuskan Koneksi Supabase & Reset ke Offline Mode
                </button>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" className="cozy-btn cozy-btn-matcha" style={{ flex: 1, justifyContent: 'center' }}>
                  Simpan Konfigurasi
                </button>
                <button type="button" onClick={() => setShowSettings(false)} className="cozy-btn cozy-btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
                  Tutup
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
