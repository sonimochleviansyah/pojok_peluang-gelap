/* dist.js — semua hitungan peluang (deterministik, tanpa AI) */
(function (root) {
'use strict';
const LG = [676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
function lgamma(z){ if(z<0.5) return Math.log(Math.PI/Math.abs(Math.sin(Math.PI*z)))-lgamma(1-z);
  z-=1; let x=0.99999999999980993; for(let i=0;i<8;i++) x+=LG[i]/(z+i+1); const t=z+7.5;
  return 0.5*Math.log(2*Math.PI)+(z+0.5)*Math.log(t)-t+Math.log(x); }
const lchoose=(n,k)=> lgamma(n+1)-lgamma(k+1)-lgamma(n-k+1);
const choose=(n,k)=> (k<0||k>n)?0:Math.exp(lchoose(n,k));
/* gamma tak lengkap teregulasi P(a,x) */
function gammaP(a,x){ if(x<=0) return 0;
  const pre=Math.exp(-x+a*Math.log(x)-lgamma(a));
  if(x<a+1){ let ap=a,d=1/a,s=d; for(let i=0;i<2000;i++){ap++;d*=x/ap;s+=d;if(Math.abs(d)<Math.abs(s)*1e-15)break;} return Math.min(1,s*pre); }
  let b=x+1-a,c=1e300,d=1/b,h=d;
  for(let i=1;i<2000;i++){const an=-i*(i-a);b+=2;d=an*d+b;if(Math.abs(d)<1e-300)d=1e-300;c=b+an/c;if(Math.abs(c)<1e-300)c=1e-300;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<1e-15)break;}
  return Math.max(0,1-pre*h); }
/* beta tak lengkap teregulasi I_x(a,b) */
function betaCF(a,b,x){ const T=1e-300; let c=1,d=1-(a+b)*x/(a+1); if(Math.abs(d)<T)d=T; d=1/d; let h=d;
  for(let m=1;m<1000;m++){const m2=2*m; let aa=m*(b-m)*x/((a-1+m2)*(a+m2));
    d=1+aa*d;if(Math.abs(d)<T)d=T;c=1+aa/c;if(Math.abs(c)<T)c=T;d=1/d;h*=d*c;
    aa=-(a+m)*(a+b+m)*x/((a+m2)*(a+1+m2));
    d=1+aa*d;if(Math.abs(d)<T)d=T;c=1+aa/c;if(Math.abs(c)<T)c=T;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<1e-15)break;}
  return h; }
function betaI(a,b,x){ if(x<=0)return 0; if(x>=1)return 1;
  const bt=Math.exp(lgamma(a+b)-lgamma(a)-lgamma(b)+a*Math.log(x)+b*Math.log(1-x));
  return x<(a+1)/(a+b+2)? bt*betaCF(a,b,x)/a : 1-bt*betaCF(b,a,1-x)/b; }
const normCdf=z=> z===0?0.5 : 0.5*(1+Math.sign(z)*gammaP(0.5,z*z/2));

/* ---------- acak ---------- */
const U=()=>{let u;do{u=Math.random();}while(u===0);return u;};
const rNorm=()=>Math.sqrt(-2*Math.log(U()))*Math.cos(2*Math.PI*Math.random());
function rGamma(a){ if(a<1) return rGamma(a+1)*Math.pow(U(),1/a);
  const d=a-1/3,c=1/Math.sqrt(9*d);
  for(;;){let x,v;do{x=rNorm();v=1+c*x;}while(v<=0);v=v*v*v;const u=U();
    if(Math.log(u)<0.5*x*x+d-d*v+d*Math.log(v)) return d*v;} }
function rPois(m){ let k=0; while(m>0){const s=Math.min(m,30);m-=s;const L=Math.exp(-s);let p=U();while(p>L){k++;p*=U();}} return k; }

/* ---------- format ---------- */
function fmt(x,d=4){ if(!isFinite(x)) return x>0?'∞':'-∞'; if(x===0) return '0';
  const a=Math.abs(x); if(a<0.00005||a>=1e9){const [m,e]=x.toExponential(3).split('e');return m+'\\times 10^{'+(+e)+'}';}
  return String(+x.toFixed(d)); }
const isInt=x=>Math.abs(x-Math.round(x))<1e-9;
function need(c,msg){ if(!c) throw new Error(msg); }

/* ---------- definisi distribusi ---------- */
const D={
binomial:{nama:'Binomial',jenis:'diskrit',
 ket:'Jumlah sukses dari n percobaan yang saling bebas dengan peluang sukses tetap.',
 params:[['n','Jumlah percobaan (n)',6],['p','Peluang sukses (p)',0.25]],
 q:{tipe:'eq',a:2},
 check:({n,p})=>{need(isInt(n)&&n>=1&&n<=1000,'n harus bilangan bulat 1 sampai 1000.');need(p>0&&p<1,'p harus di antara 0 dan 1.');},
 pmf:({n,p},x)=>Math.exp(lchoose(n,x)+x*Math.log(p)+(n-x)*Math.log1p(-p)),
 range:({n})=>[0,n], stat:({n,p})=>({mean:n*p,var:n*p*(1-p)}),
 rumus:'P(X=x)={}^{n}C_{x}\\,p^{x}(1-p)^{n-x}',
 isi:({n,p},x)=>`P(X=${x})={}^{${n}}C_{${x}}(${p})^{${x}}(${fmt(1-p,6)})^{${n-x}}`,
 urai:({n,p},x)=>`=${fmt(choose(n,x),0)}\\times ${fmt(Math.pow(p,x),6)}\\times ${fmt(Math.pow(1-p,n-x),6)}`,
 rumusStat:['\\mu=np','\\sigma^2=np(1-p)'],
 sample:({n,p})=>{const t=[];let k=0;for(let i=0;i<n;i++){const s=Math.random()<p;k+=s;if(i<60)t.push(s);}return {x:k,trial:t};},
 contoh:[['Modul 7.1: tidak ada terlambat',{n:6,p:.25},{tipe:'eq',a:0}],['Modul 7.1: paling banyak 3',{n:6,p:.25},{tipe:'le',a:3}],['Modul 7.1: paling sedikit 4',{n:6,p:.25},{tipe:'ge',a:4}],['Pendekatan normal: lebih dari 60',{n:250,p:.2},{tipe:'gt',a:60}]]},
hipergeometrik:{nama:'Hipergeometrik',jenis:'diskrit',
 ket:'Jumlah sukses pada sampel yang diambil tanpa pengembalian dari populasi terbatas.',
 params:[['N','Ukuran populasi (N)',20],['S','Sukses di populasi (S)',8],['n','Ukuran sampel (n)',5]],
 q:{tipe:'eq',a:3},
 check:({N,S,n})=>{need(isInt(N)&&N>=1&&N<=100000,'N harus bilangan bulat 1 sampai 100000.');need(isInt(S)&&S>=0&&S<=N,'S harus bilangan bulat 0 sampai N.');need(isInt(n)&&n>=1&&n<=Math.min(N,1000),'n harus bilangan bulat 1 sampai N (maksimal 1000).');},
 pmf:({N,S,n},x)=>(x<0||x>S||n-x>N-S||x>n)?0:Math.exp(lchoose(S,x)+lchoose(N-S,n-x)-lchoose(N,n)),
 range:({N,S,n})=>[Math.max(0,n-(N-S)),Math.min(n,S)],
 stat:({N,S,n})=>({mean:n*S/N,var:N>1?n*(S/N)*(1-S/N)*(N-n)/(N-1):0}),
 rumus:'P(X=x)=\\dfrac{({}^{S}C_{x})({}^{N-S}C_{n-x})}{{}^{N}C_{n}}',
 isi:({N,S,n},x)=>`P(X=${x})=\\dfrac{({}^{${S}}C_{${x}})({}^{${N-S}}C_{${n-x}})}{{}^{${N}}C_{${n}}}`,
 urai:({N,S,n},x)=>`=\\dfrac{${fmt(choose(S,x),0)}\\times ${fmt(choose(N-S,n-x),0)}}{${fmt(choose(N,n),0)}}`,
 rumusStat:['\\mu=n\\dfrac{S}{N}','\\sigma^2=n\\dfrac{S}{N}\\left(1-\\dfrac{S}{N}\\right)\\dfrac{N-n}{N-1}'],
 sample:({N,S,n})=>{let s=S,r=N,k=0;const t=[];for(let i=0;i<n;i++){const h=Math.random()<s/r;if(h){s--;k++;}r--;if(i<60)t.push(h);}return {x:k,trial:t};},
 contoh:[['Modul 7.2: 3 dari 5 karyawan',{N:20,S:8,n:5},{tipe:'eq',a:3}]]},
geometrik:{nama:'Geometrik',jenis:'diskrit',
 ket:'Banyaknya percobaan sampai sukses pertama muncul.',
 params:[['p','Peluang sukses (p)',0.2]], q:{tipe:'eq',a:3},
 check:({p})=>need(p>=0.001&&p<=1,'p harus antara 0.001 dan 1.'),
 pmf:({p},x)=>x<1?0:p*Math.pow(1-p,x-1),
 range:({p})=>[1,p===1?1:Math.ceil(Math.log(1e-9)/Math.log(1-p))],
 stat:({p})=>({mean:1/p,var:(1-p)/(p*p)}),
 rumus:'P(X=x)=(1-p)^{x-1}p,\\quad x=1,2,3,\\dots',
 isi:({p},x)=>`P(X=${x})=(${fmt(1-p,6)})^{${x-1}}(${p})`,
 urai:({p},x)=>`=${fmt(Math.pow(1-p,x-1),6)}\\times ${p}`,
 rumusStat:['\\mu=\\dfrac{1}{p}','\\sigma^2=\\dfrac{1-p}{p^2}'],
 sample:({p})=>{const k=p===1?1:Math.max(1,Math.ceil(Math.log(U())/Math.log(1-p)));return {x:k,trial:Array.from({length:Math.min(k,60)},(_,i)=>i===k-1)};},
 contoh:[['Sukses pertama di percobaan ke-3',{p:.2},{tipe:'eq',a:3}],['Butuh lebih dari 5 percobaan',{p:.2},{tipe:'gt',a:5}]]},
poisson:{nama:'Poisson',jenis:'diskrit',
 ket:'Banyaknya kejadian dalam satu selang waktu, jarak, luas, atau volume.',
 params:[['lambda','Rata-rata per satuan selang (λ)',5],['t','Panjang selang (t)',1]], q:{tipe:'eq',a:2},
 check:({lambda,t})=>{need(lambda>0&&t>0,'λ dan t harus lebih dari 0.');need(lambda*t<=500,'λ × t maksimal 500.');},
 pmf:({lambda,t},x)=>x<0?0:Math.exp(-lambda*t+x*Math.log(lambda*t)-lgamma(x+1)),
 range:({lambda,t})=>[0,Math.ceil(lambda*t+12*Math.sqrt(lambda*t)+20)],
 stat:({lambda,t})=>({mean:lambda*t,var:lambda*t}),
 rumus:'P(X=x)=\\dfrac{e^{-\\mu}\\mu^{x}}{x!},\\quad \\mu=\\lambda t',
 isi:({lambda,t},x)=>`P(X=${x})=\\dfrac{e^{-${fmt(lambda*t)}}(${fmt(lambda*t)})^{${x}}}{${x}!}`,
 urai:({lambda,t},x)=>x<=12?`=\\dfrac{${fmt(Math.exp(-lambda*t),6)}\\times ${fmt(Math.pow(lambda*t,x),4)}}{${fmt(Math.exp(lgamma(x+1)),0)}}`:'',
 rumusStat:['\\mu=\\lambda t','\\sigma^2=\\mu'],
 sample:({lambda,t})=>({x:rPois(lambda*t)}),
 contoh:[['Modul 7.3: tidak ada nasabah',{lambda:5,t:1},{tipe:'eq',a:0}],['Modul 7.3: paling tidak 2',{lambda:5,t:1},{tipe:'ge',a:2}],['Modul 7.3: paling banyak 2',{lambda:5,t:1},{tipe:'le',a:2}]]},
normal:{nama:'Normal',jenis:'kontinu',
 ket:'Kurva lonceng simetris; rata-rata, median, dan modus sama.',
 params:[['mu','Rata-rata (μ)',4200],['sigma','Simpangan baku (σ)',225]], q:{tipe:'between',a:4200,b:4600},
 check:({sigma})=>need(sigma>0,'σ harus lebih dari 0.'),
 pdf:({mu,sigma},x)=>Math.exp(-0.5*((x-mu)/sigma)**2)/(sigma*Math.sqrt(2*Math.PI)),
 cdf:({mu,sigma},x)=>normCdf((x-mu)/sigma),
 view:({mu,sigma})=>[mu-4*sigma,mu+4*sigma], support:()=>[-Infinity,Infinity],
 stat:({mu,sigma})=>({mean:mu,var:sigma*sigma}),
 rumus:'f(x)=\\dfrac{1}{\\sigma\\sqrt{2\\pi}}e^{-\\frac{1}{2}\\left(\\frac{x-\\mu}{\\sigma}\\right)^2},\\quad Z=\\dfrac{X-\\mu}{\\sigma}',
 rumusStat:['E(X)=\\mu','\\operatorname{Var}(X)=\\sigma^2'],
 cdfStep:({mu,sigma},x)=>{const z=(x-mu)/sigma;return [`Z=\\dfrac{${x}-${mu}}{${sigma}}=${fmt(z)}`,`P(X\\le ${fmt(x)})=\\Phi(${fmt(z)})=${fmt(normCdf(z))}`];},
 sample:({mu,sigma})=>({x:mu+sigma*rNorm()}),
 contoh:[['Modul 7.5a: harga 4200 sampai 4600',{mu:4200,sigma:225},{tipe:'between',a:4200,b:4600}],['Modul 7.5b: harga di atas 4500',{mu:4200,sigma:225},{tipe:'ge',a:4500}],['Modul 7.5c: harga 3900 sampai 4600',{mu:4200,sigma:225},{tipe:'between',a:3900,b:4600}],['Modul 7.5d: batas 15% tertinggi',{mu:4200,sigma:225},{tipe:'invtop',a:.15}]]},
uniform:{nama:'Uniform',jenis:'kontinu',
 ket:'Semua nilai di antara a dan b sama mungkinnya.',
 params:[['min','Nilai minimum (a)',70],['max','Nilai maksimum (b)',90]], q:{tipe:'between',a:75,b:85},
 check:({min,max})=>need(max>min,'b harus lebih besar dari a.'),
 pdf:({min,max},x)=>(x<min||x>max)?0:1/(max-min),
 cdf:({min,max},x)=>Math.min(1,Math.max(0,(x-min)/(max-min))),
 view:({min,max})=>[min-(max-min)*.2,max+(max-min)*.2], support:({min,max})=>[min,max],
 stat:({min,max})=>({mean:(min+max)/2,var:(max-min)**2/12}),
 rumus:'f(x)=\\dfrac{1}{b-a},\\quad a\\le x\\le b',
 rumusStat:['\\mu=\\dfrac{a+b}{2}','\\sigma^2=\\dfrac{(b-a)^2}{12}'],
 cdfStep:({min,max},x)=>{const c=Math.min(max,Math.max(min,x));return [`P(X\\le ${fmt(x)})=\\dfrac{${fmt(c)}-${min}}{${max}-${min}}=${fmt((c-min)/(max-min))}`];},
 sample:({min,max})=>({x:min+Math.random()*(max-min)}),
 contoh:[['Modul 7.4b: 75 sampai 85 menit',{min:70,max:90},{tipe:'between',a:75,b:85}],['Modul 7.4c: kurang dari 85',{min:70,max:90},{tipe:'le',a:85}],['Modul 7.4d: lebih dari 80',{min:70,max:90},{tipe:'ge',a:80}]]},
gamma:{nama:'Gamma',jenis:'kontinu',
 ket:'Waktu tunggu sampai α kejadian; miring ke kanan. β adalah parameter skala.',
 params:[['alpha','Bentuk (α)',3],['beta','Skala (β)',2]], q:{tipe:'le',a:5},
 check:({alpha,beta})=>{need(alpha>=0.1&&alpha<=200,'α harus antara 0.1 dan 200.');need(beta>0,'β harus lebih dari 0.');},
 pdf:({alpha:a,beta:b},x)=>{if(x<0)return 0;if(x===0)return a<1?Infinity:a===1?1/b:0;return Math.exp((a-1)*Math.log(x)-x/b-lgamma(a)-a*Math.log(b));},
 cdf:({alpha,beta},x)=>gammaP(alpha,x/beta),
 view:({alpha,beta})=>[0,alpha*beta+4.5*Math.sqrt(alpha)*beta], support:()=>[0,Infinity],
 stat:({alpha,beta})=>({mean:alpha*beta,var:alpha*beta*beta}),
 rumus:'f(x)=\\dfrac{x^{\\alpha-1}e^{-x/\\beta}}{\\beta^{\\alpha}\\,\\Gamma(\\alpha)},\\quad x>0',
 rumusStat:['\\mu=\\alpha\\beta','\\sigma^2=\\alpha\\beta^2'],
 cdfStep:({alpha,beta},x)=>{const y=Math.max(0,x/beta),v=gammaP(alpha,y);
   if(isInt(alpha)&&alpha<=8){const s=Array.from({length:Math.round(alpha)},(_,k)=>k===0?'1':k===1?fmt(y):`\\frac{${fmt(y)}^{${k}}}{${k}!}`).join('+');
     return [`P(X\\le ${fmt(x)})=1-e^{-x/\\beta}\\sum_{k=0}^{\\alpha-1}\\dfrac{(x/\\beta)^k}{k!}`,`=1-e^{-${fmt(y)}}\\left(${s}\\right)=${fmt(v)}`];}
   return [`P(X\\le ${fmt(x)})=\\dfrac{\\gamma(\\alpha,x/\\beta)}{\\Gamma(\\alpha)}=\\dfrac{\\gamma(${alpha},${fmt(y)})}{\\Gamma(${alpha})}=${fmt(v)}`];},
 sample:({alpha,beta})=>({x:rGamma(alpha)*beta}),
 contoh:[['Waktu layanan 3 nasabah ≤ 5 menit',{alpha:3,beta:2},{tipe:'le',a:5}],['Lebih dari 10',{alpha:3,beta:2},{tipe:'ge',a:10}]]},
beta:{nama:'Beta',jenis:'kontinu',
 ket:'Variabel berupa proporsi antara 0 dan 1.',
 params:[['alpha','Parameter α',2],['beta','Parameter β',5]], q:{tipe:'le',a:0.3},
 check:({alpha,beta})=>need(alpha>=0.1&&beta>=0.1&&alpha<=200&&beta<=200,'α dan β harus antara 0.1 dan 200.'),
 pdf:({alpha:a,beta:b},x)=>{if(x<0||x>1)return 0;const B=lgamma(a)+lgamma(b)-lgamma(a+b);
   if(x===0)return a<1?Infinity:a===1?Math.exp(-B):0; if(x===1)return b<1?Infinity:b===1?Math.exp(-B):0;
   return Math.exp((a-1)*Math.log(x)+(b-1)*Math.log(1-x)-B);},
 cdf:({alpha,beta},x)=>betaI(alpha,beta,x),
 view:()=>[0,1], support:()=>[0,1],
 stat:({alpha:a,beta:b})=>({mean:a/(a+b),var:a*b/((a+b)**2*(a+b+1))}),
 rumus:'f(x)=\\dfrac{\\Gamma(\\alpha+\\beta)}{\\Gamma(\\alpha)\\Gamma(\\beta)}x^{\\alpha-1}(1-x)^{\\beta-1},\\quad 0\\le x\\le 1',
 rumusStat:['\\mu=\\dfrac{\\alpha}{\\alpha+\\beta}','\\sigma^2=\\dfrac{\\alpha\\beta}{(\\alpha+\\beta)^2(\\alpha+\\beta+1)}'],
 cdfStep:({alpha:a,beta:b},x)=>{const c=Math.min(1,Math.max(0,x)),v=betaI(a,b,c);
   if(isInt(a)&&isInt(b)&&a+b<=40){const m=Math.round(a+b-1);
     return [`P(X\\le ${fmt(x)})=\\sum_{j=\\alpha}^{\\alpha+\\beta-1}{}^{\\alpha+\\beta-1}C_j\\,x^j(1-x)^{\\alpha+\\beta-1-j}`,`=\\sum_{j=${a}}^{${m}}{}^{${m}}C_j\\,(${fmt(c)})^j(${fmt(1-c)})^{${m}-j}=${fmt(v)}`];}
   return [`P(X\\le ${fmt(x)})=I_{${fmt(c)}}(${a},${b})=${fmt(v)}`];},
 sample:({alpha,beta})=>{const g=rGamma(alpha),h=rGamma(beta);return {x:g+h>0?g/(g+h):(Math.random()<alpha/(alpha+beta)?1:0)};},
 contoh:[['Proporsi cacat ≤ 30%',{alpha:2,beta:5},{tipe:'le',a:.3}],['Proporsi 20% sampai 50%',{alpha:2,beta:5},{tipe:'between',a:.2,b:.5}]]}
};

const TIPE={diskrit:{eq:'tepat x = a',le:'paling banyak (X ≤ a)',lt:'kurang dari (X < a)',ge:'paling sedikit (X ≥ a)',gt:'lebih dari (X > a)',between:'antara (a ≤ X ≤ b)'},
  kontinu:{le:'kurang dari (X < a)',ge:'lebih dari (X > a)',between:'antara (a < X < b)',invbot:'cari batas x: peluang di bawahnya = a',invtop:'cari batas x: peluang di atasnya = a'}};

/* ---------- penyelesaian ---------- */
function solve(key,P,Q){
  const d=D[key]; need(d,'Distribusi tidak dikenal.');
  for(const [k,label] of d.params) need(typeof P[k]==='number'&&isFinite(P[k]),'Isi dulu: '+label+'.');
  d.check(P);
  const {tipe,a,b}=Q; need(TIPE[d.jenis][tipe],'Jenis pertanyaan tidak cocok.');
  need(isFinite(a),'Isi nilai a.'); if(tipe==='between') need(isFinite(b)&&b>=a,'Isi nilai b, dan b tidak boleh lebih kecil dari a.');
  const st=d.stat(P); st.sd=Math.sqrt(st.var);
  const steps=[], add=(judul,...tex)=>steps.push({judul,tex:tex.filter(Boolean)});
  add('Tulis yang diketahui',d.params.map(([k])=>`${({lambda:'\\lambda',mu:'\\mu',sigma:'\\sigma',alpha:'\\alpha',beta:'\\beta',min:'a',max:'b'})[k]||k}=${P[k]}`).join(',\\;'));
  add('Gunakan rumus distribusi '+d.nama,d.rumus);
  let hasil,label,notasi;

  if(d.jenis==='diskrit'){
    need(isInt(a)&&(tipe!=='between'||isInt(b)),'Untuk distribusi diskrit, a dan b harus bilangan bulat.');
    const [lo,hi]=d.range(P);
    let from=lo,to=hi;
    if(tipe==='eq'){from=to=a;} if(tipe==='le')to=a; if(tipe==='lt')to=a-1; if(tipe==='ge')from=a; if(tipe==='gt')from=a+1; if(tipe==='between'){from=a;to=b;}
    notasi={eq:`P(X=${a})`,le:`P(X\\le ${a})`,lt:`P(X<${a})`,ge:`P(X\\ge ${a})`,gt:`P(X>${a})`,between:`P(${a}\\le X\\le ${b})`}[tipe];
    const f=Math.max(from,lo), t=Math.min(to,hi);
    const sum=(u,v)=>{let s=0;for(let x=u;x<=v;x++)s+=d.pmf(P,x);return s;};
    /* ekor kanan tak hingga: geometrik punya bentuk tertutup */
    if(key==='geometrik'&&(tipe==='ge'||tipe==='gt')){const k=Math.max(0,from-1);hasil=Math.pow(1-P.p,k);
      add('Ekor kanan geometrik: semua '+k+' percobaan pertama gagal',`${notasi}=(1-p)^{${k}}=(${fmt(1-P.p,6)})^{${k}}=${fmt(hasil,6)}`);
    } else if(f>t){ hasil=0; add('Nilai yang ditanyakan di luar kemungkinan',`${notasi}=0`);
    } else if(f===t){ hasil=d.pmf(P,f);
      add('Masukkan angka ke rumus',d.isi(P,f),d.urai(P,f),`=${fmt(hasil,6)}`);
    } else {
      const komplemen=(t===hi && f>lo && f-lo<t-f+1);
      const u=komplemen?lo:f, v=komplemen?f-1:t;
      const s=sum(u,v); hasil=komplemen?1-s:s;
      if(komplemen) add('Pakai aturan komplemen',`${notasi}=1-P(X\\le ${v})`);
      else add('Uraikan menjadi jumlah peluang',`${notasi}=\\sum_{x=${u}}^{${v}}P(X=x)`);
      const xs=[]; for(let x=u;x<=v;x++)xs.push(x);
      const tampil=xs.length>8?[...xs.slice(0,5),null,...xs.slice(-2)]:xs;
      add('Hitung tiap suku',...tampil.map(x=>x===null?'\\vdots':`${d.isi(P,x)}=${fmt(d.pmf(P,x),6)}`));
      add('Jumlahkan',komplemen?`${notasi}=1-${fmt(s,6)}=${fmt(hasil,6)}`:`${notasi}=${fmt(hasil,6)}`);
    }
    label=notasi;
  } else {
    const F=x=>d.cdf(P,x);
    if(tipe==='invbot'||tipe==='invtop'){
      need(a>0&&a<1,'Peluang a harus di antara 0 dan 1, misalnya 0.15.');
      const q=tipe==='invbot'?a:1-a; let [lo,hi]=d.support(P); const [vl,vh]=d.view(P);
      if(!isFinite(lo)){lo=vl;while(F(lo)>q)lo-=vh-vl;} if(!isFinite(hi)){hi=vh;while(F(hi)<q)hi*=2;}
      for(let i=0;i<200;i++){const m=(lo+hi)/2; if(F(m)<q)lo=m;else hi=m;}
      hasil=(lo+hi)/2; notasi='x'; label=tipe==='invbot'?`P(X<x)=${a}`:`P(X>x)=${a}`;
      add('Ubah menjadi peluang kumulatif',`P(X\\le x)=${fmt(q)}`);
      if(key==='normal'){const z=(hasil-P.mu)/P.sigma;add('Cari nilai Z lalu kembalikan ke x',`Z=\\Phi^{-1}(${fmt(q)})=${fmt(z)}`,`x=\\mu+Z\\sigma=${P.mu}+(${fmt(z)})(${P.sigma})=${fmt(hasil)}`);}
      else if(key==='uniform') add('Balik rumus luas persegi panjang',`x=a+${fmt(q)}(b-a)=${fmt(hasil)}`);
      else add('Selesaikan secara numerik (metode bagi dua)',`F(x)=${fmt(q)}\\;\\Rightarrow\\; x\\approx ${fmt(hasil)}`);
    } else {
      notasi=tipe==='le'?`P(X<${a})`:tipe==='ge'?`P(X>${a})`:`P(${a}<X<${b})`; label=notasi;
      if(tipe==='le'){hasil=F(a);add('Hitung luas di kiri a',...d.cdfStep(P,a));}
      else if(tipe==='ge'){hasil=1-F(a);add('Hitung luas di kiri a',...d.cdfStep(P,a));add('Ambil sisanya di kanan',`${notasi}=1-${fmt(F(a))}=${fmt(hasil)}`);}
      else {hasil=F(b)-F(a);add('Hitung luas di kiri b',...d.cdfStep(P,b));add('Hitung luas di kiri a',...d.cdfStep(P,a));add('Kurangkan',`${notasi}=${fmt(F(b))}-${fmt(F(a))}=${fmt(hasil)}`);}
    }
  }
  add('Rata-rata, varians, dan simpangan baku',`${d.rumusStat[0]}=${fmt(st.mean)}`,`${d.rumusStat[1]}=${fmt(st.var)}`,`\\sigma=${fmt(st.sd)}`);

  if(key==='binomial'&&P.n*P.p>=5&&P.n*(1-P.p)>=5){
    const z=x=>(x-st.mean)/st.sd, C=x=>normCdf(z(x));
    let lo=null,hi=null; if(tipe==='eq'){lo=a-.5;hi=a+.5;} if(tipe==='le')hi=a+.5; if(tipe==='lt')hi=a-.5; if(tipe==='ge')lo=a-.5; if(tipe==='gt')lo=a+.5; if(tipe==='between'){lo=a-.5;hi=b+.5;}
    const v=(hi===null?1:C(hi))-(lo===null?0:C(lo));
    add('Pembanding: pendekatan normal (modul 7.3.3)',`np=${fmt(P.n*P.p)}\\ge5,\\; n(1-p)=${fmt(P.n*(1-P.p))}\\ge5`,
      lo!==null?`Z_1=\\dfrac{${lo}-${fmt(st.mean)}}{${fmt(st.sd)}}=${fmt(z(lo))}`:'', hi!==null?`Z_${lo===null?1:2}=\\dfrac{${hi}-${fmt(st.mean)}}{${fmt(st.sd)}}=${fmt(z(hi))}`:'',
      `${notasi}\\approx ${fmt(v)}\\quad(\\text{eksak: }${fmt(hasil)})`);
  }
  const inv=tipe.startsWith('inv');
  return {key,P:{...P},Q:{...Q},hasil,label,invers:inv,stat:st,steps,
    teks: inv?`x ≈ ${+hasil.toFixed(4)} (${label})`:`${label.replace(/\\le/g,'≤').replace(/\\ge/g,'≥')} = ${+hasil.toFixed(6)}`};
}
const api={D,TIPE,solve,fmt,lgamma,gammaP,betaI,normCdf};
if(typeof module!=='undefined') module.exports=api; else root.Dist=api;
})(this);
