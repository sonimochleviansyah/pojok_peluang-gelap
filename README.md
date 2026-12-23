# Pojok Peluang

Web distribusi probabilitas diskrit (Binomial, Hipergeometrik, Geometrik, Poisson) dan kontinu (Normal, Uniform, Gamma, Beta).

## Isi
- `index.html`, `style.css` : tampilan
- `dist.js` : rumus, langkah penyelesaian, pembangkit bilangan acak
- `app.js` : formulir, grafik, simulasi, pemanggilan AI
- `api/ai.js` : backend (fungsi serverless Vercel) yang memanggil AI

## Deploy ke Vercel (gratis)
1. Buat API key di https://aistudio.google.com/apikey
2. Buat repository baru di GitHub, lalu upload semua isi folder ini (folder `api` harus ikut).
3. Di https://vercel.com pilih **Add New > Project**, impor repository tadi. Framework Preset: **Other**.
4. Di **Environment Variables** tambahkan `GEMINI_API_KEY` berisi kunci dari langkah 1.
5. Tekan **Deploy**. Alamat web berbentuk `https://nama-proyek.vercel.app`.

Jika kunci ditambahkan setelah deploy, lakukan **Redeploy**.
Model AI bisa diganti lewat variabel `GEMINI_MODEL` (bawaan: `gemini-flash-latest`).
Alamat `/api/ai` terbuka untuk umum, jadi pakai kunci kuota gratis agar tidak ada tagihan.

## Coba di komputer
Buka `index.html` di browser (perlu internet untuk font dan KaTeX). Fitur AI hanya jalan setelah deploy, atau dengan `npx vercel dev`.
