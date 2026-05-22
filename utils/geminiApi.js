// Fungsi pembantu untuk mendeteksi sisi browser (client-side)
const isBrowser = () => typeof window !== 'undefined';

// Mengambil Custom API Key dari LocalStorage (jika ada, sebagai fallback)
export const getCustomGeminiKey = () => {
  return isBrowser() ? localStorage.getItem('gemini_api_key') || null : null;
};

// Cek apakah Gemini terkonfigurasi.
// Karena API key utama disembunyikan di sisi server (.env.local), kita kembalikan true 
// agar user dapat langsung mencoba, dan jika gagal barulah panel API key ditampilkan.
export const isGeminiConfigured = () => {
  if (isBrowser()) {
    // Jika ada custom key di localstorage, berarti terkonfigurasi secara lokal
    if (localStorage.getItem('gemini_api_key')) return true;
  }
  return true;
};

// Fungsi inti untuk memanggil proxy API Route server /api/gemini
const callServerGemini = async (action, material, additionalParams = {}) => {
  const customApiKey = getCustomGeminiKey();
  
  const response = await fetch('/api/gemini', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      action,
      material,
      customApiKey,
      ...additionalParams
    })
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || 'Terjadi kesalahan pemrosesan AI');
  }

  return data.result;
};

/**
 * Ringkas materi pelajaran di server
 */
export const summarizeMaterial = async (material) => {
  return await callServerGemini('summarize', material);
};

/**
 * Hasilkan flashcard JSON dari materi pelajaran di server
 */
export const generateFlashcards = async (material) => {
  return await callServerGemini('generateFlashcards', material);
};

/**
 * Tanya jawab materi pelajaran dengan kepribadian Lofi Kuma di server
 */
export const askStudyQuestion = async (materialContext, chatHistory, newQuestion) => {
  return await callServerGemini('askQuestion', materialContext, {
    chatHistory,
    newQuestion
  });
};

// Simpan kunci API kustom di local browser
export const saveGeminiKey = (key) => {
  if (isBrowser() && key) {
    localStorage.setItem('gemini_api_key', key.trim());
    window.location.reload();
    return true;
  }
  return false;
};

// Hapus kunci API kustom
export const clearGeminiKey = () => {
  if (isBrowser()) {
    localStorage.removeItem('gemini_api_key');
    window.location.reload();
  }
};
