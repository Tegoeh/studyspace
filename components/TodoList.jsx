"use client";

import React, { useState, useEffect } from 'react';
import { CheckSquare, Square, Trash2, Plus, Calendar, Bookmark, FolderOpen } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../utils/supabaseClient';

export default function TodoList() {
  const [todos, setTodos] = useState([]);
  const [newTodo, setNewTodo] = useState('');
  const [category, setCategory] = useState('Matematika');
  const [dueDate, setDueDate] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Fetch todos from Supabase or LocalStorage
  const fetchTodos = async () => {
    setIsLoading(true);
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data, error } = await supabase
            .from('todos')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

          if (error) throw error;
          setTodos(data || []);
        }
      } catch (e) {
        console.error('Gagal mengambil data todo dari Supabase:', e);
      } finally {
        setIsLoading(false);
      }
    } else {
      // LocalStorage Fetch
      const localTodos = JSON.parse(typeof window !== 'undefined' ? localStorage.getItem('local_todos') || '[]' : '[]');
      setTodos(localTodos);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTodos();
  }, []);

  // Add a new Todo
  const handleAddTodo = async (e) => {
    e.preventDefault();
    if (!newTodo.trim()) return;

    const todoData = {
      task: newTodo.trim(),
      category: category,
      due_date: dueDate || null,
      is_completed: false
    };

    if (isSupabaseConfigured() && supabase) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data, error } = await supabase
            .from('todos')
            .insert([{ ...todoData, user_id: user.id }])
            .select();

          if (error) throw error;
          setTodos((prev) => [data[0], ...prev]);
        }
      } catch (e) {
        console.error('Gagal menyimpan todo ke Supabase:', e);
      }
    } else {
      // LocalStorage Insert
      const localTodos = JSON.parse(typeof window !== 'undefined' ? localStorage.getItem('local_todos') || '[]' : '[]');
      const newLocalTodo = { ...todoData, id: Date.now(), created_at: new Date().toISOString() };
      const updatedTodos = [newLocalTodo, ...localTodos];
      if (typeof window !== 'undefined') {
        localStorage.setItem('local_todos', JSON.stringify(updatedTodos));
      }
      setTodos(updatedTodos);
    }

    setNewTodo('');
    setDueDate('');
  };

  // Toggle todo completion
  const handleToggleComplete = async (todo) => {
    const updatedStatus = !todo.is_completed;

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase
          .from('todos')
          .update({ is_completed: updatedStatus })
          .eq('id', todo.id);

        if (error) throw error;
        setTodos((prev) =>
          prev.map((t) => (t.id === todo.id ? { ...t, is_completed: updatedStatus } : t))
        );
      } catch (e) {
        console.error('Gagal memperbarui status todo:', e);
      }
    } else {
      // LocalStorage update
      const localTodos = JSON.parse(typeof window !== 'undefined' ? localStorage.getItem('local_todos') || '[]' : '[]');
      const updatedTodos = localTodos.map((t) =>
        t.id === todo.id ? { ...t, is_completed: updatedStatus } : t
      );
      if (typeof window !== 'undefined') {
        localStorage.setItem('local_todos', JSON.stringify(updatedTodos));
      }
      setTodos(updatedTodos);
    }
  };

  // Delete a Todo
  const handleDeleteTodo = async (id) => {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase.from('todos').delete().eq('id', id);
        if (error) throw error;
        setTodos((prev) => prev.filter((t) => t.id !== id));
      } catch (e) {
        console.error('Gagal menghapus todo:', e);
      }
    } else {
      // LocalStorage delete
      const localTodos = JSON.parse(typeof window !== 'undefined' ? localStorage.getItem('local_todos') || '[]' : '[]');
      const updatedTodos = localTodos.filter((t) => t.id !== id);
      if (typeof window !== 'undefined') {
        localStorage.setItem('local_todos', JSON.stringify(updatedTodos));
      }
      setTodos(updatedTodos);
    }
  };

  return (
    <div className="cozy-glass" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <CheckSquare size={18} style={{ color: 'var(--cozy-amber)' }} />
        <h3 style={{ fontSize: '18px', fontWeight: '600' }}>Jadwal & Agenda Belajar</h3>
      </div>

      {/* Form Add Todo */}
      <form onSubmit={handleAddTodo} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <input
          type="text"
          placeholder="Tulis rencana belajar..."
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
          className="cozy-input"
          style={{ fontSize: '14px' }}
        />
        
        <div style={{ display: 'flex', gap: '8px' }}>
          {/* Category */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-primary)', borderRadius: 'var(--radius-sm)', padding: '0 8px', border: '1px solid var(--border-light)' }}>
            <Bookmark size={13} style={{ color: 'var(--text-muted)' }} />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-main)',
                fontSize: '11px',
                outline: 'none',
                width: '100%',
                padding: '6px 0',
                cursor: 'pointer'
              }}
            >
              <option value="Matematika">Matematika</option>
              <option value="Sains">Sains</option>
              <option value="Coding">Coding</option>
              <option value="Bahasa">Bahasa</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>

          {/* Due Date */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-primary)', borderRadius: 'var(--radius-sm)', padding: '0 8px', border: '1px solid var(--border-light)' }}>
            <Calendar size={13} style={{ color: 'var(--text-muted)' }} />
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-main)',
                fontSize: '11px',
                outline: 'none',
                width: '100%',
                cursor: 'pointer'
              }}
            />
          </div>
        </div>

        <button type="submit" className="cozy-btn cozy-btn-matcha" style={{ padding: '8px', justifyContent: 'center', fontSize: '13px' }}>
          <Plus size={16} /> Tambah Agenda
        </button>
      </form>

      {/* Todo List Content */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '300px', overflowY: 'auto', paddingRight: '4px' }}>
        {isLoading ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', padding: '16px' }}>Memuat tugas...</div>
        ) : todos.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', padding: '24px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <FolderOpen size={24} style={{ color: 'rgba(230, 126, 34, 0.2)' }} />
            <span>Belum ada agenda belajar.<br/>Buat rencana belajar baru di atas!</span>
          </div>
        ) : (
          todos.map((todo) => (
            <div
              key={todo.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                background: 'rgba(18, 14, 11, 0.45)',
                border: `1px solid ${todo.is_completed ? 'rgba(92, 160, 109, 0.15)' : 'rgba(230, 126, 34, 0.08)'}`,
                borderRadius: 'var(--radius-sm)',
                transition: 'all 0.3s ease'
              }}
            >
              {/* Left Column: Checkbox + Task Text */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexGrow: 1, marginRight: '8px' }}>
                <button
                  onClick={() => handleToggleComplete(todo)}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: todo.is_completed ? 'var(--matcha-green)' : 'var(--text-muted)', padding: '0', display: 'flex', alignItems: 'center' }}
                >
                  {todo.is_completed ? <CheckSquare size={18} /> : <Square size={18} />}
                </button>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <span style={{
                    fontSize: '13px',
                    fontWeight: '500',
                    color: todo.is_completed ? 'var(--text-muted)' : 'var(--text-main)',
                    textDecoration: todo.is_completed ? 'line-through' : 'none',
                    wordBreak: 'break-word',
                    lineHeight: '1.3'
                  }}>
                    {todo.task}
                  </span>
                  
                  {/* Category & Date badges */}
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: '9px',
                      background: todo.category === 'Coding' ? 'rgba(155, 140, 217, 0.15)' : (todo.category === 'Matematika' ? 'rgba(230, 126, 34, 0.15)' : 'rgba(255,255,255,0.06)'),
                      color: todo.category === 'Coding' ? 'var(--lavender)' : (todo.category === 'Matematika' ? 'var(--cozy-amber)' : 'var(--text-muted)'),
                      padding: '1px 5px',
                      borderRadius: '4px',
                      fontWeight: '600'
                    }}>
                      {todo.category}
                    </span>
                    {todo.due_date && (
                      <span style={{ fontSize: '9px', color: '#e74c3c', display: 'flex', alignItems: 'center', gap: '2px', fontWeight: '500' }}>
                        <Calendar size={8} /> {new Date(todo.due_date).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' })}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Delete Action */}
              <button
                onClick={() => handleDeleteTodo(todo.id)}
                className="cozy-btn"
                style={{
                  padding: '6px',
                  background: 'transparent',
                  borderColor: 'transparent',
                  color: 'rgba(231, 76, 60, 0.5)',
                  minHeight: 'auto'
                }}
                title="Hapus Tugas"
                onMouseEnter={(e) => e.currentTarget.style.color = '#e74c3c'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(231, 76, 60, 0.5)'}
              >
                <Trash2 size={14} />
              </button>

            </div>
          ))
        )}
      </div>

    </div>
  );
}
