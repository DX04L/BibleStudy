// Bible Study 資料層：先讀 Firestore（LinFamily Firebase 專案），讀不到就用 data/bible-study.json。
// 音檔只存「來源＋id」，網址在這裡組出來；以後換主機只改 audioUrl()。
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBPcURIjgwtEVi_nTaZT569e_nwJb4IsUs",
  authDomain: "linfamily-31cb6.firebaseapp.com",
  projectId: "linfamily-31cb6",
  storageBucket: "linfamily-31cb6.firebasestorage.app",
  messagingSenderId: "299667187224",
  appId: "1:299667187224:web:8df32264698caad761c56d"
};
export const SDK = 'https://www.gstatic.com/firebasejs/11.10.0/';
export const COL_SERIES = 'bible_study_series';
export const COL_SERMONS = 'bible_study_sermons';
const SEED_URL = new URL('../data/bible-study.json', import.meta.url).href;

let fbPromise;
export function firebase() {
  fbPromise ||= Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-firestore.js')]).then(([app, fs]) => {
    const fb = app.getApps().find(a => a.name === '[DEFAULT]') || app.initializeApp(FIREBASE_CONFIG);
    return { app: fb, fs, db: fs.getFirestore(fb) };
  });
  return fbPromise;
}

export async function loadSeed() {
  const r = await fetch(SEED_URL, { cache: 'no-cache' });
  if (!r.ok) throw Error('seed ' + r.status);
  return r.json();
}

const byOrder = (a, b) => (a.order ?? 999) - (b.order ?? 999) || String(a.id).localeCompare(String(b.id));

async function loadFirestore() {
  const { fs, db } = await firebase();
  const [s, m] = await Promise.all([
    fs.getDocs(fs.query(fs.collection(db, COL_SERIES), fs.where('published', '==', true))),
    fs.getDocs(fs.query(fs.collection(db, COL_SERMONS), fs.where('published', '==', true)))
  ]);
  if (s.empty) throw Error('Firestore 尚無資料');
  return {
    series: s.docs.map(d => ({ ...d.data(), id: d.id })),
    sermons: m.docs.map(d => ({ ...d.data(), id: d.id }))
  };
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('timeout')), ms))]);

// 回傳 { series, sermons, source: 'firestore' | 'seed' }，只含已發布的資料、已排序。
export async function loadAll() {
  let data, source = 'firestore';
  try { data = await withTimeout(loadFirestore(), 6000); }
  catch (e) { console.info('[bible-study] 改用內建資料：', e.message); data = await loadSeed(); source = 'seed'; }
  const series = data.series.filter(s => s.published !== false).sort(byOrder);
  const sermons = data.sermons.filter(s => s.published !== false).sort(byOrder);
  return { series, sermons, source };
}

export function audioUrl(a) {
  if (!a) return '';
  if (a.provider === 'archive') return 'https://archive.org/download/' + encodeURIComponent(a.item) + '/' + a.file.split('/').map(encodeURIComponent).join('/');
  if (a.provider === 'drive') return 'https://drive.google.com/file/d/' + encodeURIComponent(a.fileId) + '/view';
  if (a.provider === 'url') return a.url;
  return '';
}
// 能不能用頁內 <audio> 播放（Google Drive 的分享頁不行，只能開新頁）
export const playable = a => !!a && (a.provider === 'archive' || (a.provider === 'url' && /\.(mp3|m4a|aac|ogg|wav)(\?|$)/i.test(a.url)));

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);
export const safeColor = (v, d) => /^#[0-9a-f]{3,8}$/i.test(v || '') ? v : d;
export const safeImage = v => /^[\w.\-\/]+\.(jpe?g|png|webp)$/i.test(v || '') || /^https:\/\/[^\s"'()]+$/.test(v || '') ? v : '';
