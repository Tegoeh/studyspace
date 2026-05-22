"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Send, Sparkles, BookOpen, Key, RefreshCw, Terminal } from 'lucide-react';
import { 
  isGeminiConfigured, 
  summarizeMaterial, 
  generateFlashcards, 
  askStudyQuestion, 
  saveGeminiKey, 
  clearGeminiKey,
  getCustomGeminiKey
} from '../utils/geminiApi';
import Flashcards from './Flashcards';

export default function AIChatBot({ onFlashcardsGenerated }) {
  const [geminiKey, setGeminiKey] = useState('');
  const [isConfigured, setIsConfigured] = useState(true);
  const [hasCustomKey, setHasCustomKey] = useState(false);
  const [material, setMaterial] = useState('');
  const [activeContext, setActiveContext] = useState('');
  const [summary, setSummary] = useState('');
  
  // Chat States
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Halo! 🐻 Aku Lofi Kuma, asisten belajar AI pribadimu. Tempelkan materi pelajaranmu di panel sebelah kiri, dan aku akan merangkumnya, membuat kartu hafalan, serta membantumu memahaminya!' }
  ]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [flashcardsList, setFlashcardsList] = useState([]);
  
  const chatEndRef = useRef(null);

  // Check configuring status on load
  useEffect(() => {
    const configStatus = isGeminiConfigured();
    setIsConfigured(configStatus);
    
    const customKey = getCustomGeminiKey();
    setHasCustomKey(!!customKey);
  }, []);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle saving API key
  const handleSaveKey = (e) => {
    e.preventDefault();
    if (geminiKey.trim()) {
      saveGeminiKey(geminiKey);
      setIsConfigured(true);
      setHasCustomKey(true);
      setGeminiKey('');
      alert('API Key Gemini berhasil disimpan secara lokal! Halaman akan direfresh.');
    }
  };

  const handleClearKey = () => {
    clearGeminiKey();
    setHasCustomKey(false);
    alert('API Key kustom berhasil dihapus. Halaman akan direfresh.');
  };

  // Handle submitting material for AI processing (Summary & Flashcards)
  const handleProcessMaterial = async () => {
    if (!material.trim()) return;
    
    setIsProcessingAI(true);
    setSummary('');
    setFlashcardsList([]);

    try {
      // 1. Ask Gemini to summarize
      const summaryText = await summarizeMaterial(material);
      setSummary(summaryText);
      setActiveContext(material);

      // Add success message to chat
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: '🐻 Materi belajarmu sudah berhasil kuproses! Aku telah membuat ringkasan rapi di bawah, dan kartu hafalan di tab Flashcards. Silakan tanyakan apa saja padaku!' }
      ]);

      // 2. Ask Gemini to generate flashcards
      const cards = await generateFlashcards(material);
      setFlashcardsList(cards);
      if (onFlashcardsGenerated) {
        onFlashcardsGenerated(cards);
      }
    } catch (e) {
      console.error(e);
      // If server or custom key fails due to configuration
      if (e.message.includes('API Key') || e.message.includes('key') || e.message.includes('dikonfigurasi')) {
        setIsConfigured(false);
      }
      alert('Gagal memproses materi dengan AI Gemini: ' + e.message);
    } finally {
      setIsProcessingAI(false);
    }
  };

  // Handle sending a chat message to Gemini
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!userInput.trim() || isLoading) return;

    const userMsg = userInput.trim();
    setUserInput('');
    setIsLoading(true);

    // Append user message
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }]);

    try {
      // Form history block
      const historyText = messages
        .slice(-6) // Take last 6 messages to keep context window compact and save tokens
        .map((m) => `${m.role === 'user' ? 'Pengguna' : 'Lofi Kuma'}: ${m.text}`)
        .join('\n');

      const response = await askStudyQuestion(activeContext, historyText, userMsg);
      
      // Append AI response
      setMessages((prev) => [...prev, { role: 'assistant', text: response }]);
    } catch (e) {
      console.error(e);
      if (e.message.includes('API Key') || e.message.includes('key') || e.message.includes('dikonfigurasi')) {
        setIsConfigured(false);
      }
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: '🐻 Maaf, aku kesulitan memproses pertanyaanmu. ' + e.message }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Configuration Header Box (Visible only if key not set or in custom key setup) */}
      {!isConfigured ? (
        <div className="cozy-glass" style={{ padding: '20px', borderLeft: '4px solid var(--lavender)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <Key size={18} style={{ color: 'var(--lavender)' }} />
            <h4 style={{ fontSize: '15px' }}>Konfigurasi AI Gemini</h4>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: '1.4' }}>
            Kunci API server belum diatur, silakan masukkan **Google Gemini API Key** Anda sendiri secara lokal. Ini aman disimpan di browser Anda.
          </p>
          <form onSubmit={handleSaveKey} style={{ display: 'flex', gap: '8px' }}>
            <input
              type="password"
              placeholder="Masukkan API Key Gemini..."
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              className="cozy-input"
              style={{ fontSize: '12px', flexGrow: 1 }}
              required
            />
            <button type="submit" className="cozy-btn cozy-btn-lavender" style={{ padding: '8px 14px', fontSize: '12px' }}>
              Simpan
            </button>
          </form>
          <span style={{ display: 'block', fontSize: '10px', color: 'var(--text-muted)', marginTop: '8px' }}>
            *Kunci API disimpan secara lokal di browser Anda sendiri. Anda dapat membuatnya gratis di Google AI Studio.
          </span>
        </div>
      ) : hasCustomKey ? (
        <div className="cozy-glass" style={{ padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Sparkles size={12} style={{ color: 'var(--lavender)' }} /> Kunci API Klien Aktif (Local Key)
          </span>
          <button 
            onClick={handleClearKey} 
            style={{ background: 'transparent', border: 'none', color: '#e74c3c', cursor: 'pointer', fontSize: '11px' }}
          >
            Hapus Kunci Klien
          </button>
        </div>
      ) : (
        <div className="cozy-glass" style={{ padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Sparkles size={12} style={{ color: 'var(--lavender)' }} /> AI Gemini Server Aktif (1.5 Flash)
          </span>
          <button 
            onClick={() => setIsConfigured(false)} 
            style={{ background: 'transparent', border: 'none', color: 'var(--cozy-amber)', cursor: 'pointer', fontSize: '11px' }}
          >
            Gunakan Kunci Kustom
          </button>
        </div>
      )}

      {/* Main AI Workspace Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
        
        {/* Left Column: Material Uploader & Summarizer */}
        <div className="cozy-glass" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BookOpen size={18} style={{ color: 'var(--lavender)' }} />
            <h3 style={{ fontSize: '16px', fontWeight: '600' }}>Sumber Belajar (Bahan Ajar)</h3>
          </div>

          <textarea
            placeholder="Tempel materi pelajaran Anda di sini (catatan kelas, rangkuman, teks buku, artikel, dll.)..."
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            className="cozy-input"
            style={{ height: '140px', fontSize: '13px', resize: 'vertical', background: 'var(--bg-primary)' }}
            disabled={!isConfigured || isProcessingAI}
          />

          <button
            onClick={handleProcessMaterial}
            disabled={!isConfigured || !material.trim() || isProcessingAI}
            className="cozy-btn cozy-btn-lavender"
            style={{ width: '100%', justifyContent: 'center', padding: '10px' }}
          >
            {isProcessingAI ? (
              <><RefreshCw size={16} className="spinning" /> Sedang Memproses Ringkasan & Kuis...</>
            ) : (
              <><Sparkles size={16} /> Proses Materi dengan Gemini AI</>
            )}
          </button>

          {/* AI Generated Summary Display */}
          {summary && (
            <div style={{ marginTop: '10px', borderTop: '1px solid rgba(155, 140, 217, 0.15)', paddingTop: '16px' }}>
              <h4 style={{ fontSize: '14px', marginBottom: '8px', color: 'var(--lavender)' }}>✨ Rangkuman Materi Belajar:</h4>
              <div 
                className="summary-box" 
                style={{
                  background: 'rgba(18, 14, 11, 0.55)',
                  border: '1px solid rgba(155, 140, 217, 0.1)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '16px',
                  fontSize: '13px',
                  lineHeight: '1.5',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  textAlign: 'left'
                }}
              >
                {/* Basic rendering of Markdown styled lines */}
                {summary.split('\n').map((line, idx) => {
                  if (line.startsWith('# ')) return <h1 key={idx} style={{ fontSize: '18px', margin: '12px 0 6px', color: 'var(--lavender)' }}>{line.substring(2)}</h1>;
                  if (line.startsWith('## ')) return <h2 key={idx} style={{ fontSize: '15px', margin: '12px 0 6px', color: 'var(--lavender)' }}>{line.substring(3)}</h2>;
                  if (line.startsWith('### ')) return <h3 key={idx} style={{ fontSize: '14px', margin: '8px 0 4px' }}>{line.substring(4)}</h3>;
                  if (line.startsWith('- ') || line.startsWith('* ')) return <li key={idx} style={{ marginLeft: '12px', marginBottom: '4px' }}>{line.substring(2)}</li>;
                  return <p key={idx} style={{ marginBottom: '8px' }}>{line}</p>;
                })}
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Flashcards Render Tab (if cards generated) */}
        {flashcardsList.length > 0 && (
          <Flashcards cards={flashcardsList} />
        )}

        {/* Right Column: Chat Interactive Panel */}
        <div className="cozy-glass" style={{ padding: '20px', height: '400px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px' }}>
            <Terminal size={18} style={{ color: 'var(--lavender)' }} />
            <h3 style={{ fontSize: '16px', fontWeight: '600' }}>Tanya Lofi Kuma (Chat AI)</h3>
          </div>

          {/* Messages Display Window */}
          <div 
            style={{
              flexGrow: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              paddingRight: '4px',
              marginBottom: '14px',
              textAlign: 'left'
            }}
          >
            {messages.map((msg, idx) => (
              <div 
                key={idx}
                style={{
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                  background: msg.role === 'user' ? 'var(--bg-tertiary)' : 'rgba(155, 140, 217, 0.08)',
                  border: msg.role === 'user' ? '1px solid var(--border-light)' : '1px solid rgba(155, 140, 217, 0.15)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '10px 14px',
                  fontSize: '13px',
                  lineHeight: '1.4',
                  color: 'var(--text-main)'
                }}
              >
                <div style={{ 
                  fontWeight: '700', 
                  fontSize: '11px', 
                  color: msg.role === 'user' ? 'var(--cozy-amber)' : 'var(--lavender)',
                  marginBottom: '4px' 
                }}>
                  {msg.role === 'user' ? 'Anda' : '🐻 Lofi Kuma'}
                </div>
                <div>{msg.text}</div>
              </div>
            ))}
            {isLoading && (
              <div style={{ alignSelf: 'flex-start', background: 'rgba(155, 140, 217, 0.08)', border: '1px solid rgba(155, 140, 217, 0.15)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', fontSize: '13px', color: 'var(--text-muted)' }}>
                <span className="typing-loader">🐻 Kuma sedang berpikir...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Form Input Chat */}
          <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              placeholder={isConfigured ? "Tanyakan penjelasan materi..." : "Masukkan API Key di atas..."}
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              className="cozy-input"
              style={{ fontSize: '13px', flexGrow: 1 }}
              disabled={!isConfigured || isLoading}
            />
            <button
              type="submit"
              disabled={!isConfigured || !userInput.trim() || isLoading}
              className="cozy-btn cozy-btn-lavender"
              style={{ padding: '0 14px', height: '40px', borderRadius: 'var(--radius-sm)' }}
            >
              <Send size={16} />
            </button>
          </form>
        </div>

      </div>

      <style>{`
        .spinning {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
