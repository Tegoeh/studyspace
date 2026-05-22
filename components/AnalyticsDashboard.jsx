"use client";

import React, { useState, useEffect } from 'react';
import { BarChart3, PieChart, Calendar, TrendingUp, BookOpen, Clock } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../utils/supabaseClient';

export default function AnalyticsDashboard() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Default Mock Logs (when offline / fresh profile)
  const MOCK_LOGS = [
    { duration_minutes: 25, category: 'Coding', created_at: new Date(Date.now() - 5 * 86400000).toISOString() },
    { duration_minutes: 50, category: 'Matematika', created_at: new Date(Date.now() - 4 * 86400000).toISOString() },
    { duration_minutes: 25, category: 'Sains', created_at: new Date(Date.now() - 3 * 86400000).toISOString() },
    { duration_minutes: 75, category: 'Coding', created_at: new Date(Date.now() - 2 * 86400000).toISOString() },
    { duration_minutes: 25, category: 'Bahasa', created_at: new Date(Date.now() - 1 * 86400000).toISOString() },
    { duration_minutes: 50, category: 'Coding', created_at: new Date().toISOString() },
  ];

  // Fetch study logs from Supabase or LocalStorage
  const fetchLogs = async () => {
    setLoading(true);
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data, error } = await supabase
            .from('study_logs')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

          if (error) throw error;
          setLogs(data || []);
        }
      } catch (e) {
        console.error('Gagal mengambil data log dari Supabase:', e);
        setLogs(MOCK_LOGS);
      } finally {
        setLoading(false);
      }
    } else {
      // LocalStorage
      const localLogs = JSON.parse(typeof window !== 'undefined' ? localStorage.getItem('local_study_logs') || '[]' : '[]');
      setLogs(localLogs.length > 0 ? localLogs : MOCK_LOGS);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // 1. Process 7-day study history for Bar Chart
  const get7DayHistory = () => {
    const history = [];
    const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    
    // Initialize last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      history.push({
        date: dateStr,
        dayLabel: days[d.getDay()],
        minutes: 0
      });
    }

    // Accumulate logs into corresponding dates
    logs.forEach((log) => {
      const logDate = log.created_at.split('T')[0];
      const match = history.find((h) => h.date === logDate);
      if (match) {
        match.minutes += log.duration_minutes;
      }
    });

    return history;
  };

  const chartData = get7DayHistory();
  const maxMinutes = Math.max(...chartData.map((d) => d.minutes), 30); // scale factor

  // 2. Process Categories for Donut Chart
  const getCategoryData = () => {
    const categories = {};
    let total = 0;
    
    logs.forEach((log) => {
      categories[log.category] = (categories[log.category] || 0) + log.duration_minutes;
      total += log.duration_minutes;
    });

    return {
      distribution: Object.keys(categories).map((cat) => ({
        name: cat,
        minutes: categories[cat],
        percent: total > 0 ? Math.round((categories[cat] / total) * 100) : 0
      })),
      totalMinutes: total
    };
  };

  const { distribution, totalMinutes } = getCategoryData();

  // Colors mapping for charts
  const CAT_COLORS = {
    'Matematika': '#e67e22',
    'Sains': '#3498db',
    'Coding': '#9b8cd9',
    'Bahasa': '#2ecc71',
    'Lainnya': '#95a5a6'
  };

  return (
    <div className="cozy-glass" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BarChart3 size={18} style={{ color: 'var(--cozy-amber)' }} />
          <h3 style={{ fontSize: '18px', fontWeight: '600' }}>Ringkasan Produktivitas (Statistik)</h3>
        </div>
        <button 
          onClick={fetchLogs} 
          className="cozy-btn cozy-btn-secondary" 
          style={{ padding: '4px 8px', fontSize: '11px', minHeight: 'auto' }}
        >
          Refresh
        </button>
      </div>

      {/* Mini Stat Summary Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div style={{ background: 'rgba(18,14,11,0.45)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Clock size={20} style={{ color: 'var(--cozy-amber)' }} />
          <div style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Total Belajar</span>
            <span style={{ fontSize: '16px', fontWeight: '700' }}>{totalMinutes} Menit</span>
          </div>
        </div>
        <div style={{ background: 'rgba(18,14,11,0.45)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <BookOpen size={20} style={{ color: 'var(--lavender)' }} />
          <div style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Sesi Selesai</span>
            <span style={{ fontSize: '16px', fontWeight: '700' }}>{logs.length} Sesi</span>
          </div>
        </div>
      </div>

      {/* SVG Bar Chart: 7 Days study time */}
      <div style={{ textAlign: 'left' }}>
        <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Calendar size={13} /> Waktu Belajar 7 Hari Terakhir (Menit)
        </h4>

        {/* SVG Drawing */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', height: '110px', padding: '0 8px', background: 'rgba(18,14,11,0.25)', borderRadius: 'var(--radius-sm)', paddingTop: '10px' }}>
          {chartData.map((d, idx) => {
            const barHeight = (d.minutes / maxMinutes) * 80; // Calculate height (max 80px)
            return (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexGrow: 1, gap: '6px' }}>
                {/* Minute Tooltip above bar */}
                {d.minutes > 0 && (
                  <span style={{ fontSize: '9px', fontWeight: '700', color: 'var(--cozy-amber)' }}>{d.minutes}</span>
                )}
                {/* SVG Bar */}
                <div 
                  style={{
                    width: '18px',
                    height: `${Math.max(barHeight, 4)}px`,
                    background: d.minutes > 0 
                      ? 'linear-gradient(to top, var(--cozy-amber), #f39c12)' 
                      : 'rgba(255,255,255,0.06)',
                    borderRadius: '4px 4px 0 0',
                    boxShadow: d.minutes > 0 ? '0 0 10px var(--cozy-amber-glow)' : 'none',
                    transition: 'all 0.6s ease-out'
                  }}
                />
                {/* Day label */}
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600' }}>{d.dayLabel}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pie/Donut Chart: Kategori distribution */}
      <div style={{ borderTop: '1px dashed rgba(255,255,255,0.06)', paddingTop: '16px', textAlign: 'left' }}>
        <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <PieChart size={13} /> Pembagian Topik Pelajaran
        </h4>

        {distribution.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px', padding: '16px 0' }}>
            Belum ada pembagian topik pelajaran. Selesaikan sesi belajarmu!
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            
            {/* Custom SVG Donut Render */}
            <div style={{ position: 'relative', width: '80px', height: '80px' }}>
              <svg width="80" height="80" viewBox="0 0 32 32">
                <circle cx="16" cy="16" r="14" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="4" />
                {/* Render colored arcs */}
                {(() => {
                  let accumulatedPercent = 0;
                  return distribution.map((item, idx) => {
                    const strokeDasharray = `${item.percent} ${100 - item.percent}`;
                    const strokeDashoffset = 100 - accumulatedPercent + 25; // +25 to start at 12 o'clock
                    accumulatedPercent += item.percent;
                    return (
                      <circle
                        key={idx}
                        cx="16"
                        cy="16"
                        r="14"
                        fill="transparent"
                        stroke={CAT_COLORS[item.name] || '#95a5a6'}
                        strokeWidth="4"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        pathLength="100"
                        style={{ transformOrigin: 'center' }}
                      />
                    );
                  });
                })()}
              </svg>
              {/* Inner cutout hole to make it a donut chart */}
              <div style={{ position: 'absolute', top: '25%', left: '25%', width: '50%', height: '50%', background: 'var(--bg-secondary)', borderRadius: '50%' }} />
            </div>

            {/* Labels Legend */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flexGrow: 1 }}>
              {distribution.slice(0, 3).map((item, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: CAT_COLORS[item.name] || '#95a5a6' }} />
                    <span>{item.name}</span>
                  </div>
                  <span style={{ fontWeight: '700', color: 'var(--text-muted)' }}>{item.percent}%</span>
                </div>
              ))}
              {distribution.length > 3 && (
                <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontStyle: 'italic', paddingLeft: '14px' }}>
                  + {distribution.length - 3} topik lainnya
                </span>
              )}
            </div>

          </div>
        )}
      </div>

    </div>
  );
}
