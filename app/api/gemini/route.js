import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// POST handler for secure server-side AI processing
export async function POST(request) {
  try {
    const body = await request.json();
    const { action, material, newQuestion, chatHistory, customApiKey } = body;

    // 1. Resolve API Key: Prefer server-side process.env.GEMINI_API_KEY, fallback to client-supplied key (for custom setups)
    const apiKey = process.env.GEMINI_API_KEY || customApiKey;
    
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Gemini API Key belum dikonfigurasi di server maupun klien.' },
        { status: 400 }
      );
    }

    // Initialize Gemini AI
    const genAI = new GoogleGenerativeAI(apiKey);
    
    // Using gemini-1.5-flash for super fast and lightweight text processing
    const modelName = 'gemini-1.5-flash';

    // 2. Route based on requested action
    if (action === 'summarize') {
      const systemInstruction = 
        "Anda adalah asisten belajar yang cerdas dan bersahabat. Tugas Anda adalah meringkas materi belajar yang " +
        "diberikan ke dalam format Markdown yang sangat rapi, mudah dipahami, menarik, dan informatif. " +
        "Gunakan bullet points, tebalkan kata-kata penting (bold), dan kelompokkan ke dalam bagian-bagian logis.";
      
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: systemInstruction,
      });

      const prompt = `Tolong buat ringkasan yang menarik dan terstruktur dari materi belajar berikut:\n\n${material}`;
      const result = await model.generateContent(prompt);
      const response = await result.response;
      
      return NextResponse.json({ result: response.text() });
    } 
    
    else if (action === 'generateFlashcards') {
      const systemInstruction = 
        "Anda adalah pembuat kartu hafalan (flashcards) otomatis. Buatlah daftar pertanyaan dan jawaban " +
        "berdasarkan materi yang diberikan. Anda WAJIB merespons HANYA dalam format JSON array mentah seperti contoh berikut: " +
        '[{"front": "Apa ibu kota Indonesia?", "back": "Jakarta"}, {"front": "2 + 2 = ?", "back": "4"}] ' +
        "Tanpa tag code markdown (seperti ```json), tanpa teks pengantar, dan tanpa teks penutup. Hasilkan minimal 5 flashcards jika materi cukup panjang.";

      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: systemInstruction,
      });

      const prompt = `Buatkan flashcards berkualitas dari materi berikut:\n\n${material}`;
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const responseText = response.text();

      try {
        // Clean up markdown wraps if any
        const cleanText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsedJson = JSON.parse(cleanText);
        return NextResponse.json({ result: parsedJson });
      } catch (err) {
        console.error('API Route - Gagal mengurai JSON flashcard:', responseText);
        return NextResponse.json({ 
          result: [
            { front: "Gagal membuat flashcards otomatis", back: "Silakan coba lagi dengan materi yang lebih terstruktur." }
          ] 
        });
      }
    } 
    
    else if (action === 'askQuestion') {
      const systemInstruction = 
        "Anda adalah Lofi Kuma, beruang belajar piksel yang lucu dan cerdas di StudySpace. Anda bersikap sangat ramah, " +
        "mendukung, suka memotivasi, dan sesekali menggunakan emoji beruang (🐻) atau kopi (☕). " +
        "Bantu pengguna menjawab pertanyaan mereka tentang materi belajar yang disediakan. Jawablah dengan jelas, " +
        "sederhana, dan edukatif.";

      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: systemInstruction,
      });

      const contextPrompt = 
        `Materi Belajar yang Sedang Dibahas:\n"""\n${material || 'Tidak ada dokumen yang diunggah. Bantu jawab pertanyaan umum.'}\n"""\n\n` +
        `Riwayat Percakapan:\n${chatHistory || ''}\n\n` +
        `Pertanyaan baru pengguna: ${newQuestion}`;

      const result = await model.generateContent(contextPrompt);
      const response = await result.response;
      
      return NextResponse.json({ result: response.text() });
    }

    return NextResponse.json({ error: 'Aksi (action) tidak dikenali.' }, { status: 400 });

  } catch (error) {
    console.error('API Route Gemini Error:', error);
    return NextResponse.json({ error: 'Terjadi kegagalan pemrosesan internal server: ' + error.message }, { status: 500 });
  }
}
