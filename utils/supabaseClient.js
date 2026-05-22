import { createClient } from '@supabase/supabase-js';

// Fungsi pembantu untuk mendeteksi apakah kita berjalan di sisi browser (client-side)
const isBrowser = () => typeof window !== 'undefined';

// Get credentials from environment variables or fallback to LocalStorage (for client-side configuration)
const getCredentials = () => {
  // 1. Coba ambil dari Environment Variable Next.js
  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const envKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  if (envUrl && envKey) {
    return { url: envUrl, key: envKey, source: 'env' };
  }
  
  // 2. Jika di browser, coba ambil dari LocalStorage
  if (isBrowser()) {
    const localUrl = localStorage.getItem('supabase_url');
    const localKey = localStorage.getItem('supabase_anon_key');
    
    if (localUrl && localKey) {
      return { url: localUrl, key: localKey, source: 'local' };
    }
  }
  
  return { url: null, key: null, source: 'none' };
};

// Inisialisasi konfigurasi awal (bisa berubah dinamis di browser)
let credentials = getCredentials();

export const supabaseConfig = {
  get url() {
    return credentials.url;
  },
  get key() {
    return credentials.key;
  },
  get source() {
    return credentials.source;
  }
};

export const isSupabaseConfigured = () => {
  const creds = getCredentials();
  return creds.url !== null && creds.key !== null;
};

// Inisialisasi instance client jika kredensial tersedia secara statis
export const supabase = (isBrowser() && isSupabaseConfigured())
  ? createClient(getCredentials().url, getCredentials().key)
  : null;

// Helper to save credentials locally and reload
export const saveSupabaseCredentials = (newUrl, newKey) => {
  if (isBrowser() && newUrl && newKey) {
    localStorage.setItem('supabase_url', newUrl.trim());
    localStorage.setItem('supabase_anon_key', newKey.trim());
    window.location.reload();
    return true;
  }
  return false;
};

// Helper to clear credentials
export const clearSupabaseCredentials = () => {
  if (isBrowser()) {
    localStorage.removeItem('supabase_url');
    localStorage.removeItem('supabase_anon_key');
    window.location.reload();
  }
};
