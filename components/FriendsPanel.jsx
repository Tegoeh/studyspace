"use client";

import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Trophy, Smile, Coffee, Heart, Send, Check } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../utils/supabaseClient';

export default function FriendsPanel() {
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'leaderboard' | 'add'
  const [searchUsername, setSearchUsername] = useState('');
  const [friends, setFriends] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fallback Cozy Mock Friends (when offline or not logged in)
  const MOCK_FRIENDS = [
    { id: '1', username: 'Miku 🎧', status: 'studying', level: 12, current_streak: 8, study_time: 140, active_task: 'Lofi Coding 💻' },
    { id: '2', username: 'Chihiro 🐉', status: 'studying', level: 8, current_streak: 5, study_time: 95, active_task: 'Belajar Kanji 📖' },
    { id: '3', username: 'Haru 🐱', status: 'break', level: 15, current_streak: 12, study_time: 180, active_task: 'Minum Teh 🍵' },
    { id: '4', username: 'Kiki 🧹', status: 'offline', level: 6, current_streak: 0, study_time: 45, active_task: '' }
  ];

  // Synthesize notification pop sound
  const playPopSound = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch (e) {}
  };

  const handleSendEncouragement = (friendName) => {
    playPopSound();
    alert(`☕ Anda mengirimkan secangkir kopi semangat ke ${friendName}! Kuma sudah menyampaikannya.`);
  };

  // Sync / Fetch friends from Supabase
  const fetchSupabaseFriends = async () => {
    if (!isSupabaseConfigured() || !supabase) {
      // Use Mock Data
      setFriends(MOCK_FRIENDS);
      setLeaderboard([...MOCK_FRIENDS].sort((a, b) => b.study_time - a.study_time));
      return;
    }

    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setFriends(MOCK_FRIENDS);
        setLeaderboard([...MOCK_FRIENDS].sort((a, b) => b.study_time - a.study_time));
        return;
      }

      // Fetch friendships where user is sender or receiver
      const { data: friendships, error } = await supabase
        .from('friendships')
        .select(`
          id, status, sender_id, receiver_id,
          sender:profiles!friendships_sender_id_fkey(id, username, level, current_streak, total_xp),
          receiver:profiles!friendships_receiver_id_fkey(id, username, level, current_streak, total_xp)
        `)
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);

      if (error) throw error;

      const acceptedFriends = [];
      const pendingRequests = [];

      friendships.forEach((f) => {
        const isSender = f.sender_id === user.id;
        const friendProfile = isSender ? f.receiver : f.sender;

        if (f.status === 'accepted') {
          acceptedFriends.push({
            id: f.id,
            friend_id: friendProfile.id,
            username: friendProfile.username,
            level: friendProfile.level,
            current_streak: friendProfile.current_streak,
            total_xp: friendProfile.total_xp,
            status: Math.random() > 0.5 ? 'studying' : 'offline', // Simulated active state dynamically
            active_task: 'Fokus Belajar ✍️'
          });
        } else if (f.status === 'pending' && !isSender) {
          pendingRequests.push({
            id: f.id,
            username: friendProfile.username
          });
        }
      });

      setFriends(acceptedFriends.length > 0 ? acceptedFriends : MOCK_FRIENDS);
      setRequests(pendingRequests);
      
      // Compute leaderboard
      const mergedLeaderboard = [...acceptedFriends, ...MOCK_FRIENDS].sort((a, b) => (b.total_xp || b.study_time * 10) - (a.total_xp || a.study_time * 10));
      setLeaderboard(mergedLeaderboard);

    } catch (e) {
      console.error("Gagal mengambil data teman dari Supabase:", e);
      setFriends(MOCK_FRIENDS);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSupabaseFriends();
  }, []);

  // Send friend request
  const handleAddFriend = async (e) => {
    e.preventDefault();
    if (!searchUsername.trim()) return;

    if (!isSupabaseConfigured() || !supabase) {
      playPopSound();
      alert(`Permintaan pertemanan terkirim ke "${searchUsername}"! (Simulasi Offline)`);
      setSearchUsername('');
      return;
    }

    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      // Search for the profile
      const { data: targetProfile, error: searchError } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', searchUsername.trim())
        .single();

      if (searchError || !targetProfile) {
        alert('Username tidak ditemukan di database.');
        return;
      }

      if (targetProfile.id === user.id) {
        alert('Anda tidak bisa berteman dengan diri sendiri!');
        return;
      }

      // Insert friendship
      const { error: insertError } = await supabase
        .from('friendships')
        .insert([{
          sender_id: user.id,
          receiver_id: targetProfile.id,
          status: 'pending'
        }]);

      if (insertError) throw insertError;
      alert(`Permintaan pertemanan berhasil dikirim ke ${searchUsername}!`);
      setSearchUsername('');
    } catch (e) {
      console.error(e);
      alert('Gagal mengirim permintaan pertemanan. Mungkin permintaan sudah ada.');
    } finally {
      setIsLoading(false);
    }
  };

  // Accept friend request
  const handleAcceptRequest = async (requestId) => {
    if (!isSupabaseConfigured() || !supabase) return;

    try {
      const { error } = await supabase
        .from('friendships')
        .update({ status: 'accepted' })
        .eq('id', requestId);

      if (error) throw error;
      playPopSound();
      alert('Permintaan pertemanan diterima!');
      fetchSupabaseFriends();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="cozy-glass" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Tabs Social Navigation */}
      <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <button 
          type="button"
          onClick={() => setActiveTab('list')}
          style={{
            flex: 1, padding: '10px 0', background: 'transparent', border: 'none',
            borderBottom: activeTab === 'list' ? '2px solid var(--cozy-amber)' : 'none',
            color: activeTab === 'list' ? 'var(--text-main)' : 'var(--text-muted)',
            fontWeight: '600', fontSize: '13px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px'
          }}
        >
          <Users size={14} /> Teman
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('leaderboard')}
          style={{
            flex: 1, padding: '10px 0', background: 'transparent', border: 'none',
            borderBottom: activeTab === 'leaderboard' ? '2px solid var(--cozy-amber)' : 'none',
            color: activeTab === 'leaderboard' ? 'var(--text-main)' : 'var(--text-muted)',
            fontWeight: '600', fontSize: '13px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px'
          }}
        >
          <Trophy size={14} /> Leaderboard
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('add')}
          style={{
            flex: 1, padding: '10px 0', background: 'transparent', border: 'none',
            borderBottom: activeTab === 'add' ? '2px solid var(--cozy-amber)' : 'none',
            color: activeTab === 'add' ? 'var(--text-main)' : 'var(--text-muted)',
            fontWeight: '600', fontSize: '13px', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px'
          }}
        >
          <UserPlus size={14} /> Cari
        </button>
      </div>

      {/* 1. Friends list tab */}
      {activeTab === 'list' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minHeight: '220px' }}>
          
          {/* Pending Requests Notice */}
          {requests.length > 0 && (
            <div style={{ background: 'rgba(155, 140, 217, 0.08)', border: '1px dashed var(--lavender)', borderRadius: 'var(--radius-sm)', padding: '10px' }}>
              <span style={{ fontSize: '11px', color: 'var(--lavender)', fontWeight: '600', display: 'block', marginBottom: '6px' }}>Permintaan Teman Masuk:</span>
              {requests.map((req) => (
                <div key={req.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                  <span>{req.username}</span>
                  <button onClick={() => handleAcceptRequest(req.id)} className="cozy-btn cozy-btn-matcha" style={{ padding: '2px 8px', fontSize: '10px', minHeight: 'auto' }}>
                    Terima <Check size={10} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* List of active friends */}
          {friends.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px 0', fontSize: '13px' }}>
              Belum ada teman. Undang mereka di tab Cari!
            </div>
          ) : (
            friends.map((f) => (
              <div 
                key={f.id} 
                style={{ 
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
                  padding: '10px 12px', background: 'rgba(18, 14, 11, 0.45)', borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${f.status === 'studying' ? 'rgba(92, 160, 109, 0.15)' : 'rgba(255,255,255,0.04)'}`
                }}
              >
                {/* Profile detail */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'left' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '13px', fontWeight: '700' }}>{f.username}</span>
                    <span style={{ fontSize: '9px', background: 'rgba(230,126,34,0.1)', color: 'var(--cozy-amber)', padding: '1px 4px', borderRadius: '4px' }}>Lv.{f.level}</span>
                  </div>
                  {f.status === 'studying' ? (
                    <span style={{ fontSize: '11px', color: 'var(--matcha-green)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      🟢 Sedang Belajar: <i>{f.active_task}</i>
                    </span>
                  ) : f.status === 'break' ? (
                    <span style={{ fontSize: '11px', color: 'var(--cozy-amber)' }}>
                      🟡 Sedang Rehat: {f.active_task}
                    </span>
                  ) : (
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>⚪ Offline</span>
                  )}
                </div>

                {/* Social interactive buttons */}
                {(f.status === 'studying' || f.status === 'break') && (
                  <button 
                    onClick={() => handleSendEncouragement(f.username)}
                    className="cozy-btn"
                    style={{ padding: '6px 8px', fontSize: '11px', minHeight: 'auto', background: 'rgba(230, 126, 34, 0.1)' }}
                    title="Kirim Semangat Belajar"
                  >
                    <Coffee size={12} style={{ color: 'var(--cozy-amber)' }} />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* 2. Leaderboard tab */}
      {activeTab === 'leaderboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minHeight: '220px' }}>
          {leaderboard.map((item, index) => (
            <div 
              key={item.id}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 12px', background: index === 0 ? 'rgba(241, 196, 15, 0.05)' : 'rgba(18, 14, 11, 0.45)',
                borderRadius: 'var(--radius-sm)', border: index === 0 ? '1px solid #f1c40f' : '1px solid rgba(255,255,255,0.04)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="pixel-text" style={{ fontSize: '18px', color: index === 0 ? '#f1c40f' : 'var(--text-muted)', width: '20px' }}>
                  #{index + 1}
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                  <span style={{ fontSize: '13px', fontWeight: '700' }}>{item.username}</span>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Streak: {item.current_streak} Hari 🔥</span>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--cozy-amber)' }}>
                  {item.study_time || Math.floor((item.total_xp || 0) / 10)} menit
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Add Friend tab */}
      {activeTab === 'add' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minHeight: '220px' }}>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
            Hubungkan akun belajar Anda dengan teman-teman! Cari username mereka untuk berteman.
          </p>

          <form onSubmit={handleAddFriend} style={{ display: 'flex', gap: '8px' }}>
            <input 
              type="text" 
              placeholder="Ketik username teman..."
              value={searchUsername}
              onChange={(e) => setSearchUsername(e.target.value)}
              className="cozy-input"
              style={{ fontSize: '13px' }}
            />
            <button type="submit" className="cozy-btn cozy-btn-matcha" style={{ padding: '0 14px' }}>
              <Send size={14} />
            </button>
          </form>
          
          <div style={{ borderTop: '1px dashed rgba(255,255,255,0.06)', paddingTop: '12px', marginTop: '8px', fontSize: '11px', color: 'var(--text-muted)', textAlign: 'left' }}>
            <Smile size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
            <span>Bagikan username Anda ke teman agar mereka bisa mengundang Anda!</span>
          </div>
        </div>
      )}

    </div>
  );
}
