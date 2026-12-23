// Fungsi serverless (Vercel). Kunci API hanya ada di server, tidak pernah dikirim ke browser.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST.' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'GEMINI_API_KEY belum dipasang di server.' });
  const prompt = req.body && req.body.prompt;
  if (typeof prompt !== 'string' || !prompt || prompt.length > 12000)
    return res.status(400).json({ error: 'Permintaan kosong atau terlalu panjang.' });
  // Model utama dulu; kalau sibuk, coba sekali lagi lalu pindah ke model cadangan.
  const utama = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const cadangan = process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite';
  const urutan = [utama, utama, cadangan, cadangan];
  let pesan = 'Tidak bisa menghubungi layanan AI.';
  for (let i = 0; i < urutan.length; i++) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${urutan[i]}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] }),
      });
      const j = await r.json();
      if (r.ok) {
        const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
        return res.status(200).json({ text });
      }
      pesan = 'AI menolak permintaan: ' + ((j.error && j.error.message) || r.status);
      if (![429, 500, 503].includes(r.status)) break;
    } catch (e) {
      pesan = 'Tidak bisa menghubungi layanan AI.';
    }
    if (i < urutan.length - 1) await new Promise(ok => setTimeout(ok, 1000));
  }
  return res.status(502).json({ error: pesan });
};
