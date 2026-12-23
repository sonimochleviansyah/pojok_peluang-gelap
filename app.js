(function(){
'use strict';
const {D,TIPE,solve,fmt}=Dist, $=id=>document.getElementById(id);
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e;};
const num=s=>{const t=String(s).trim().replace(',','.');return t===''?NaN:Number(t);};
const short=x=>Number.isFinite(x)?String(+x.toPrecision(5)):'';
const tex=(node,t,block=true)=>{if(window.katex)katex.render(t,node,{displayMode:block,throwOnError:false});else node.textContent=t;};
let key='binomial', last=null, riwayat=[], sim=null, hasilAI=null;
try{riwayat=JSON.parse(localStorage.getItem('pojok-riwayat'))||[];}catch(e){}

/* ---------- menu: tiap tombol bergambar bentuk distribusinya ---------- */
const ikon={binomial:[1,3,7,10,7,3,1],hipergeometrik:[2,7,10,6,2,1],geometrik:[10,7,5,3.5,2.4,1.6,1],poisson:[4,8,10,8,5,2.5,1],
 normal:'M2 28C16 28 20 3 28 3S40 28 54 28',uniform:'M2 28H12V9H44V28H54',gamma:'M2 28C8 2 16 2 22 11S38 27 54 27',beta:'M2 28C6 6 12 4 19 9C30 17 40 26 54 28'};
for(const jenis of ['diskrit','kontinu']){
  const g=el('div',{className:'grup'},el('span',{textContent:jenis[0].toUpperCase()+jenis.slice(1)}));
  for(const k in D) if(D[k].jenis===jenis){
    const i=ikon[k], inner=typeof i==='string'?`<path d="${i}"/>`:i.map((h,j)=>`<path d="M${6+j*44/(i.length-1)} 28v${-h*2.5}" stroke-width="3"/>`).join('');
    const b=el('button',{type:'button',onclick:()=>pilih(k)}); b.dataset.k=k;
    b.innerHTML=`<svg viewBox="0 0 56 30" aria-hidden="true">${inner}</svg>`; b.append(D[k].nama); g.append(b);
  }
  $('menu').append(g);
}

/* ---------- formulir ---------- */
function isiForm(P,Q){
  for(const [k] of D[key].params) $('p_'+k).value=P[k];
  $('tipe').value=Q.tipe; $('a').value=short(Q.a); $('b').value=short(Q.b); labelAB();
}
function labelAB(){
  const t=$('tipe').value;
  $('la').firstChild.textContent=t.startsWith('inv')?'Peluang (a)':'a';
  $('lb').hidden=t!=='between';
}
function pilih(k,P,Q){
  key=k; const d=D[k];
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.k===k));
  $('nama').textContent='Distribusi '+d.nama; $('ket').textContent=d.ket;
  $('params').replaceChildren(...d.params.map(([id,label])=>el('label',{},label,el('input',{id:'p_'+id,inputMode:'decimal',autocomplete:'off'}))));
  $('tipe').replaceChildren(...Object.entries(TIPE[d.jenis]).map(([v,t])=>new Option(t,v)));
  $('contoh').replaceChildren(new Option('Pilih contoh…',''),...d.contoh.map((c,i)=>new Option(c[0],i)));
  isiForm(P||Object.fromEntries(d.params.map(p=>[p[0],p[2]])),Q||d.q);
  hitung(false);
}
const baca=()=>({P:Object.fromEntries(D[key].params.map(([k])=>[k,num($('p_'+k).value)])),Q:{tipe:$('tipe').value,a:num($('a').value),b:num($('b').value)}});

function hitung(simpan){
  stop(); $('galat').textContent='';
  try{const {P,Q}=baca(); last=solve(key,P,Q);}
  catch(e){last=null;$('galat').textContent=e.message;$('jawab').textContent='';$('grafik').replaceChildren();$('statistik').textContent='';$('langkah').replaceChildren();resetSim();return;}
  $('jawab').replaceChildren(el('span',{textContent:last.teks}));
  $('grafik').innerHTML=grafik(last);
  const s=last.stat;
  $('statistik').replaceChildren(...[['Rata-rata',s.mean],['Varians',s.var],['Simpangan baku',s.sd]].map(([n,v])=>el('div',{},n+' ',el('b',{textContent:+v.toFixed(4)}))));
  $('langkah').replaceChildren(...last.steps.map(st=>el('li',{},el('strong',{textContent:st.judul}),...st.tex.map(t=>{const d=el('div',{className:'tex'});tex(d,t);return d;}))));
  resetSim();
  if(simpan){
    const item={nama:D[key].nama,key,P:last.P,Q:{tipe:last.Q.tipe,a:last.Q.a,b:last.Q.tipe==='between'?last.Q.b:null},teks:last.teks,mean:+s.mean.toFixed(4),sd:+s.sd.toFixed(4)};
    riwayat=riwayat.filter(r=>JSON.stringify([r.key,r.P,r.Q])!==JSON.stringify([item.key,item.P,item.Q]));
    riwayat.push(item); riwayat=riwayat.slice(-12); tampilRiwayat();
  }
}
function tampilRiwayat(){
  try{localStorage.setItem('pojok-riwayat',JSON.stringify(riwayat));}catch(e){}
  $('riwayat').replaceChildren(...(riwayat.length?riwayat.map(r=>el('li',{textContent:`${r.nama} (${Object.entries(r.P).map(([k,v])=>k+'='+v).join(', ')}): ${r.teks}`})):[el('li',{textContent:'Belum ada. Tekan Hitung untuk menambahkan.'})]));
}

/* ---------- grafik SVG ---------- */
const W=720,H=330,L=60,R=14,T=16,B=30;
function rentang(r){
  const d=D[r.key];
  if(d.jenis==='kontinu'){let [a,b]=d.view(r.P);
    const xs=r.invers?[r.hasil]:[r.Q.a,r.Q.tipe==='between'?r.Q.b:r.Q.a];
    const span=b-a; for(const x of xs){if(x<a&&x>a-span)a=x;if(x>b&&x<b+span)b=x;} return [a,b];}
  let [lo,hi]=d.range(r.P); const s=r.stat;
  const a=Math.max(lo,Math.floor(s.mean-4.5*s.sd-1)), b=Math.min(hi,Math.ceil(s.mean+4.5*s.sd+2)); return [a,Math.min(b,a+400)];
}
function terpilih(r){
  const {tipe,a,b}=r.Q, h=r.hasil, disc=D[r.key].jenis==='diskrit';
  return x=>tipe==='eq'?x===a:tipe==='le'?(disc?x<=a:x<=a):tipe==='lt'?x<a:tipe==='ge'?x>=a:tipe==='gt'?x>a:tipe==='between'?x>=a&&x<=b:tipe==='invbot'?x<=h:x>=h;
}
function sumbu(a,b,X,ymax,Y){
  let s=`<line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" stroke="#ececf1" stroke-width="1.5"/>`;
  for(let i=0;i<=4;i++){const v=ymax*i/4;s+=`<text x="${L-5}" y="${Y(v)+4}" text-anchor="end">${+v.toPrecision(2)}</text>`;}
  return s;
}
function grafik(r,sampel){
  const d=D[r.key],[a,b]=rentang(r),sel=terpilih(r);let s='';
  if(d.jenis==='diskrit'){
    const n=b-a+1, ys=Array.from({length:n},(_,i)=>d.pmf(r.P,a+i));
    const emp=sampel&&sampel.n?ys.map((_,i)=>(sampel.c.get(a+i)||0)/sampel.n):null;
    const ymax=Math.max(...ys,...(emp||[0]))*1.1||1, w=(W-L-R)/n;
    const X=x=>L+(x-a+.5)*w, Y=v=>H-B-v/ymax*(H-B-T), bw=Math.min(46,Math.max(1,w*.7)), step=Math.ceil(n/16);
    ys.forEach((v,i)=>{const x=a+i;
      if(emp){s+=`<rect x="${X(x)-bw/2}" y="${Y(emp[i])}" width="${bw}" height="${H-B-Y(emp[i])}" fill="#4cc9f0" opacity=".75"/><line x1="${X(x)-bw/2-1}" x2="${X(x)+bw/2+1}" y1="${Y(v)}" y2="${Y(v)}" stroke="#b14cf0" stroke-width="3"/>`;}
      else s+=`<rect x="${X(x)-bw/2}" y="${Y(v)}" width="${bw}" height="${H-B-Y(v)}" fill="${sel(x)?'#c8f04c':'#4cc9f0'}" ${sel(x)?'stroke="#ececf1" stroke-width="1.2"':''}><title>x=${x}: ${v.toFixed(6)}</title></rect>`;
      if(i%step===0)s+=`<text x="${X(x)}" y="${H-10}" text-anchor="middle">${x}</text>`;});
    s+=sumbu(a,b,X,ymax,Y);
  } else {
    const N=400,xs=Array.from({length:N+1},(_,i)=>a+(b-a)*i/N), ys=xs.map(x=>d.pdf(r.P,x));
    let emp=null;
    if(sampel&&sampel.n){const m=40,w=(b-a)/m,c=Array(m).fill(0);for(const v of sampel.v){const i=Math.floor((v-a)/w);if(i>=0&&i<m)c[i]++;}emp=c.map(k=>k/(sampel.n*w));}
    const fin=ys.filter(Number.isFinite).sort((p,q)=>p-q);
    let top=fin[fin.length-1]; const p97=fin[Math.floor(fin.length*.97)]; if(top>p97*4)top=p97*2; // kurva yang meledak di tepi dipotong
    const ymax=top*1.15||1, X=x=>L+(x-a)/(b-a)*(W-L-R), Y=v=>H-B-Math.min(v,ymax)/ymax*(H-B-T);
    const garis=pts=>pts.map(([x,y],i)=>(i?'L':'M')+X(x).toFixed(1)+' '+Y(y).toFixed(1)).join('');
    const kurva=garis(xs.map((x,i)=>[x,ys[i]]));
    if(emp)emp.forEach((v,i)=>{const w=(W-L-R)/40;s+=`<rect x="${L+i*w}" y="${Y(v)}" width="${w-1}" height="${H-B-Y(v)}" fill="#4cc9f0" opacity=".6"/>`;});
    else{const pts=xs.map((x,i)=>[x,ys[i]]).filter(p=>sel(p[0]));
      if(pts.length>1)s+=`<path d="${garis([[pts[0][0],0],...pts,[pts[pts.length-1][0],0]])}Z" fill="#c8f04c" opacity=".85"/>`;}
    s+=`<path d="${kurva}" fill="none" stroke="${emp?'#b14cf0':'#4cc9f0'}" stroke-width="2.5"/>`;
    for(let i=0;i<=6;i++){const v=a+(b-a)*i/6;s+=`<text x="${X(v)}" y="${H-10}" text-anchor="middle">${+v.toPrecision(4)}</text>`;}
    s+=sumbu(a,b,X,ymax,Y);
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik distribusi ${d.nama}">${s}</svg>`;
}

/* ---------- simulasi: hujan bola ---------- */
let jalan=null, bingkai=0, bola=[], kanvas=null;
function stop(){cancelAnimationFrame(jalan);jalan=null;$('main').textContent='Jatuhkan bola';}
function resetSim(){
  stop(); sim={n:0,kena:0}; bola=[]; bingkai=0;
  $('simangka').textContent=''; $('simgrafik').replaceChildren(); $('simgrafik').hidden=!last; $('main').disabled=!last;
  if(!last)return;
  kanvas=el('canvas',{width:720,height:360}); kanvas.setAttribute('aria-label','Animasi bola percobaan');
  $('simgrafik').append(kanvas); gambar();
}
const teori=()=>last.invers?last.Q.a:last.hasil;
function gambar(){
  const c=kanvas.getContext('2d'), p=sim.n?sim.kena/sim.n:0;
  c.clearRect(0,0,720,360); c.textAlign='center'; c.font='bold 15px sans-serif';
  [[180,p,'#c8f04c','KENA',sim.kena],[540,sim.n?1-p:0,'#b14cf0','MELESET',sim.n-sim.kena]].forEach(([x,isi,w,nama,jml])=>{
    c.globalAlpha=.45; c.fillStyle=w; c.fillRect(x-80,320-isi*230,160,isi*230); c.globalAlpha=1;
    c.strokeStyle=w; c.lineWidth=3; c.beginPath(); c.moveTo(x-80,80); c.lineTo(x-80,320); c.lineTo(x+80,320); c.lineTo(x+80,80); c.stroke();
    c.fillStyle='#ececf1'; c.fillText(`${nama}: ${jml}`,x,345);
  });
  const y=320-teori()*230; c.setLineDash([8,6]); c.strokeStyle='#4cc9f0'; c.beginPath(); c.moveTo(90,y); c.lineTo(270,y); c.stroke(); c.setLineDash([]);
  c.fillStyle='#4cc9f0'; c.fillText('teori',300,y+5);
  for(const o of bola){c.fillStyle=o.kena?'#c8f04c':'#b14cf0'; c.beginPath(); c.arc(o.x,o.y,15,0,7); c.fill();
    c.fillStyle='#0b0b0d'; c.font='bold 11px sans-serif'; c.fillText(o.nilai,o.x,o.y+4);}
}
function gerak(){
  if(bingkai++%5===0&&sim.n+bola.length<2000){
    const x=D[last.key].sample(last.P).x, kena=terpilih(last)(x);
    bola.push({x:360,y:16,vy:1,kena,tuju:(kena?180:540)+(Math.random()-.5)*120,nilai:String(+x.toFixed(Math.abs(x)<10?1:0))});
  }
  bola=bola.filter(o=>{o.vy+=.22;o.y+=o.vy;o.x+=(o.tuju-o.x)*.07;
    if(o.y<305)return true; sim.n++; if(o.kena)sim.kena++; return false;});
  gambar();
  if(sim.n)$('simangka').textContent=`${sim.n} bola | Simulasi ${(sim.kena/sim.n).toFixed(4)} | Teori ${teori().toFixed(4)}`;
  if(sim.n>=2000){stop();return;}
  jalan=requestAnimationFrame(gerak);
}
$('main').onclick=()=>{if(jalan)return stop(); if(sim.n>=2000)resetSim(); $('main').textContent='Jeda'; jalan=requestAnimationFrame(gerak);};
$('ulang').onclick=resetSim;

/* ---------- AI ---------- */
let sampler=window.claude&&window.claude.use?window.claude.use('sample'):null;
async function tanyaAI(prompt){
  if(sampler){const s=await sampler; if(s){const r=await s(prompt);return r.text;}
    throw new Error('AI tidak tersedia di tampilan ini. Buka halaman sambil login ke Claude.');}
  const res=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt})});
  const j=await res.json().catch(()=>({}));
  if(!res.ok||!j.text)throw new Error(j.error||'Server AI belum aktif. Pasang GEMINI_API_KEY di Vercel (lihat README).');
  return j.text;
}
function jsonDari(t){const i=t.indexOf('{'),j=t.lastIndexOf('}');if(i<0||j<0)throw new Error('Jawaban AI tidak terbaca. Coba tekan sekali lagi.');
  try{return JSON.parse(t.slice(i,j+1));}catch(e){throw new Error('Jawaban AI tidak terbaca. Coba tekan sekali lagi.');}}
const skema=()=>Object.entries(D).map(([k,d])=>`- "${k}": params {${d.params.map(p=>`"${p[0]}" = ${p[1]}`).join(', ')}}; tipe: ${Object.keys(TIPE[d.jenis]).join('|')}`).join('\n')+
 '\nArti tipe: eq X=a, le X<=a, lt X<a, ge X>=a, gt X>a, between a..b, invbot cari x dengan P(X<x)=a, invtop cari x dengan P(X>x)=a. Untuk gamma, beta adalah parameter skala.';
const pesan=e=>e.code==='rate_limited'?'Batas pemakaian AI tercapai. Tunggu sebentar lalu coba lagi.':e.code==='not_granted'?'Izin AI ditolak. Muat ulang halaman jika ingin mengizinkan.':(e.message||'AI gagal menjawab. Coba lagi.');
async function sibuk(btn,ket,teks,fn){btn.disabled=true;ket.textContent=teks;try{await fn();}catch(e){ket.textContent=pesan(e);}btn.disabled=false;}
const angka=o=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[k,Number(v)]));
function kunciDari(s){const Q={tipe:s.tipe,a:Number(s.a),b:s.b==null?NaN:Number(s.b)};return solve(s.distribusi,angka(s.params),Q);}

$('baca').onclick=()=>{const c=$('cerita').value.trim(); if(!c){$('bacaket').textContent='Tulis atau tempel soalnya dulu.';return;}
  sibuk($('baca'),$('bacaket'),'AI sedang membaca soal…',async()=>{
    const j=jsonDari(await tanyaAI(`Kamu asisten statistika. Tentukan distribusi dan parameter untuk soal berikut. Jangan menghitung peluangnya.\n\nPilihan:\n${skema()}\n\nSoal:\n"""${c.slice(0,2000)}"""\n\nBalas HANYA JSON: {"distribusi":"","params":{},"tipe":"","a":0,"b":null,"alasan":"satu atau dua kalimat bahasa Indonesia"}. Jika data kurang, balas {"alasan":"data apa yang kurang"}.`));
    if(!D[j.distribusi]){$('bacaket').textContent=j.alasan||'Soal ini tidak cocok dengan delapan distribusi di sini.';return;}
    const r=kunciDari(j); pilih(r.key,r.P,r.Q); hitung(true);
    $('bacaket').textContent=`Dipilih ${D[r.key].nama}. ${j.alasan||''} Jawaban: ${r.teks}`; $('form').scrollIntoView({behavior:'smooth'});
  });};

$('buat').onclick=()=>{
  sibuk($('buat'),$('aiket'),'AI sedang membuat soal (bisa sampai 1 menit)…',async()=>{
    const bahan=riwayat.length?`Hasil hitungan mahasiswa, pakai distribusi yang ada di sini:\n${JSON.stringify(riwayat)}`:'Belum ada hasil hitungan, pilih sendiri distribusi yang beragam.';
    const j=jsonDari(await tanyaAI(`Kamu dosen probabilitas. ${bahan}\n\nBuat 5 soal studi kasus BARU dalam bahasa Indonesia, berlatar kehidupan di Indonesia, dengan angka yang berbeda-beda. Cerita harus memuat semua angka yang dibutuhkan dan cocok persis dengan params. Jangan tulis jawabannya.\n\nDistribusi yang tersedia:\n${skema()}\n\nBalas HANYA JSON: {"soal":[{"judul":"","cerita":"","pertanyaan":"","distribusi":"","params":{},"tipe":"","a":0,"b":null}]}`));
    const soal=[];
    for(const s of j.soal||[]){try{soal.push({...s,r:kunciDari(s)});}catch(e){}} // soal dengan parameter tidak sah dibuang
    if(!soal.length)throw new Error('AI belum menghasilkan soal yang sah. Coba tekan sekali lagi.');
    hasilAI={soal};
    $('aiket').textContent='';
    $('soal').replaceChildren(...soal.map(s=>{
      const kunci=el('div',{className:'kunci',hidden:true,textContent:`Distribusi ${D[s.r.key].nama}. Jawaban: ${s.r.teks}`});
      const b=el('button',{type:'button',textContent:'Lihat kunci',onclick:()=>{kunci.hidden=!kunci.hidden;b.textContent=kunci.hidden?'Lihat kunci':'Tutup kunci';}});
      const buka=el('button',{type:'button',textContent:'Lihat langkah dan grafik',onclick:()=>{pilih(s.r.key,s.r.P,s.r.Q);$('form').scrollIntoView({behavior:'smooth'});}});
      return el('li',{},el('strong',{textContent:s.judul||'Studi kasus'}),el('p',{textContent:s.cerita+' '+s.pertanyaan}),b,buka,kunci);}));
    $('unduh').hidden=false;
  });};
$('unduh').onclick=async()=>{
  const md=['# Soal latihan distribusi probabilitas','',...hasilAI.soal.map((s,i)=>`${i+1}. ${s.cerita} ${s.pertanyaan}`),'','## Kunci',...hasilAI.soal.map((s,i)=>`${i+1}. ${D[s.r.key].nama}: ${s.r.teks}`)].join('\n');
  if(window.claude&&window.claude.use){const dl=await window.claude.use('downloads');if(dl){try{await dl.save({filename:'soal-peluang.md',data:md});}catch(e){$('aiket').textContent='Unduhan dibatalkan.';}}else $('aiket').textContent='Unduhan tidak tersedia di tampilan ini.';return;}
  const u=URL.createObjectURL(new Blob([md],{type:'text/markdown'}));el('a',{href:u,download:'soal-peluang.md'}).click();setTimeout(()=>URL.revokeObjectURL(u),1000);
};
$('hapus').onclick=()=>{riwayat=[];tampilRiwayat();};

$('form').onsubmit=e=>{e.preventDefault();hitung(true);};
$('tipe').onchange=()=>{labelAB();if($('tipe').value.startsWith('inv'))$('a').value=0.15;else if(last&&last.invers)$('a').value=short(+last.hasil.toFixed(2));};
$('contoh').onchange=()=>{const i=$('contoh').value;if(i==='')return;const [,P,Q]=D[key].contoh[i];isiForm(P,Q);hitung(true);};
tampilRiwayat(); pilih('binomial');
})();
