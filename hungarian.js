// hungarian.js — logika metode Hungarian (minimasi & maksimasi), tanpa tampilan
const HG = {};
const hcp = M => M.map(r => [...r]);

// Garis penutup: mulai dari baris/kolom yang nolnya paling banyak (seri: baris dulu).
// Kalau hasilnya lebih banyak dari minimum, dipakai garis minimum (Kőnig).
HG.cover = (M, n) => {
  const R = new Set(), C = new Set(); let left = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (M[i][j] === 0) left.push([i, j]);
  while (left.length) {
    const rc = Array(n).fill(0), cc = Array(n).fill(0); left.forEach(([i, j]) => { rc[i]++; cc[j]++; });
    const mr = Math.max(...rc), mc = Math.max(...cc);
    if (mr >= mc) { const i = rc.indexOf(mr); R.add(i); left = left.filter(z => z[0] !== i); }
    else { const j = cc.indexOf(mc); C.add(j); left = left.filter(z => z[1] !== j); }
  }
  const mt = Array(n).fill(-1);
  const aug = (i, seen) => { for (let j = 0; j < n; j++) if (M[i][j] === 0 && !seen[j]) { seen[j] = 1; if (mt[j] < 0 || aug(mt[j], seen)) { mt[j] = i; return true; } } return false; };
  let m = 0; for (let i = 0; i < n; i++) if (aug(i, [])) m++;
  if (R.size + C.size > m) {
    const matched = new Set(mt.filter(x => x >= 0)), vr = new Set(), vc = new Set();
    const dfs = i => { vr.add(i); for (let j = 0; j < n; j++) if (M[i][j] === 0 && !vc.has(j)) { vc.add(j); if (mt[j] >= 0 && !vr.has(mt[j])) dfs(mt[j]); } };
    for (let i = 0; i < n; i++) if (!matched.has(i) && !vr.has(i)) dfs(i);
    R.clear(); C.clear(); for (let i = 0; i < n; i++) if (!vr.has(i)) R.add(i); vc.forEach(j => C.add(j));
  }
  return { R, C };
};

// Penugasan: dahulukan baris/kolom yang nolnya tinggal satu; kalau tak ada, yang nolnya paling sedikit;
// kalau mentok, coba pilihan nol lain (backtracking).
HG.assign = (M, n) => {
  let back = false;
  const go = (rows, cols, ord) => {
    if (!rows.length) return ord;
    const lines = [];
    rows.forEach(i => lines.push(cols.filter(j => M[i][j] === 0).map(j => [i, j])));
    cols.forEach(j => lines.push(rows.filter(i => M[i][j] === 0).map(i => [i, j])));
    let best = null;
    for (const l of lines) { if (!l.length) { back = true; return null; } if (!best || l.length < best.length) best = l; }
    for (const [i, j] of best) {
      const r = go(rows.filter(x => x !== i), cols.filter(x => x !== j), [...ord, [i, j]]);
      if (r) return r; back = true;
    }
    return null;
  };
  const idx = [...Array(n).keys()];
  return { ord: go(idx, idx, []), back };
};

// p = { mode:'min'|'max', rn, cn, cost }
HG.solve = p => {
  const rn = [...p.rn], cn = [...p.cn], V = p.cost.map(r => [...r]), m = rn.length, k = cn.length, n = Math.max(m, k), steps = [];
  let dm = null, note = '';
  if (m < k) { for (let x = 0; x < k - m; x++) { rn.push('Dummy' + (k - m > 1 ? ' ' + (x + 1) : '')); V.push(Array(k).fill(0)); } dm = 'row'; note = `Baris ${m} ≠ kolom ${k}, jadi ditambah ${k - m} baris dummy (nilai 0) supaya tabel jadi ${n}×${n}.`; }
  else if (k < m) { for (let x = 0; x < m - k; x++) cn.push('Dummy' + (m - k > 1 ? ' ' + (x + 1) : '')); V.forEach(r => { for (let x = 0; x < m - k; x++) r.push(0); }); dm = 'col'; note = `Baris ${m} ≠ kolom ${k}, jadi ditambah ${m - k} kolom dummy (nilai 0) supaya tabel jadi ${n}×${n}.`; }
  const orig = hcp(V); let M = hcp(V);
  steps.push({ title: 'Tabel awal', text: note || `Tabel ${n}×${n}, sudah persegi.`, M: hcp(M) });
  if (p.mode === 'max') {
    const mx = Math.max(...V.flat());
    const notes = M.map(r => r.map(v => `${mx}-${v}=${mx - v}`)); M = M.map(r => r.map(v => mx - v));
    steps.push({ title: `Konversi: angka terbesar (${mx}) dikurangi tiap sel`, text: 'Untuk maksimasi, tabel diubah dulu supaya bisa dikerjakan seperti minimasi.', M: hcp(M), notes });
  }
  const rm = M.map(r => Math.min(...r)); M = M.map((r, i) => r.map(v => v - rm[i]));
  steps.push({ title: 'Reduksi baris', text: 'Tiap baris dikurangi angka terkecil di baris itu.', M: hcp(M), rm });
  const cm = M[0].map((_, j) => Math.min(...M.map(r => r[j])));
  if (cm.some(x => x > 0)) { M = M.map(r => r.map((v, j) => v - cm[j])); steps.push({ title: 'Reduksi kolom', text: 'Ada kolom yang belum punya angka 0, jadi tiap kolom dikurangi angka terkecilnya.', M: hcp(M), cm }); }
  else steps.push({ title: 'Reduksi kolom (tidak perlu)', text: 'Setiap kolom sudah punya angka 0, jadi langkah ini dilewati.', M: hcp(M) });
  for (let it = 0; it < 60; it++) {
    const c = HG.cover(M, n), lines = c.R.size + c.C.size, cov = { R: [...c.R], C: [...c.C] };
    steps.push({ title: `Tutup semua nol dengan garis (${lines} garis)`, text: lines >= n ? `Jumlah garis = ${n} = ukuran tabel → lanjut ke penugasan.` : `Jumlah garis ${lines} < ${n} → perlu revisi (modifikasi matriks).`, M: hcp(M), cov });
    if (lines >= n) break;
    let th = Infinity; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!c.R.has(i) && !c.C.has(j)) th = Math.min(th, M[i][j]);
    const notes = M.map(r => r.map(() => ''));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a = c.R.has(i), b = c.C.has(j);
      if (!a && !b) { notes[i][j] = `${M[i][j]}-${th}=${M[i][j] - th}`; M[i][j] -= th; }
      else if (a && b) { notes[i][j] = `${M[i][j]}+${th}=${M[i][j] + th}`; M[i][j] += th; }
    }
    steps.push({ title: 'Revisi matriks', text: `Angka terkecil di luar garis = ${th}. Sel di luar garis dikurangi ${th}, sel di perpotongan dua garis ditambah ${th}, sel yang kena satu garis tetap.`, M: hcp(M), cov, notes });
  }
  const a = HG.assign(M, n);
  steps.push({ title: 'Menentukan penugasan', text: 'Ambil baris/kolom yang nolnya tinggal satu, tetapkan sebagai penugasan, lalu coret baris dan kolomnya. Kolom Urutan menunjukkan urutan penetapan.' + (a.back ? ' Pilihan pertama sempat mentok, jadi dicoba pilihan nol yang lain.' : ''), M: hcp(M), asg: a.ord, back: a.back });
  const pairs = a.ord.map(([i, j], k) => [i, j, orig[i][j], k + 1]).sort((x, y) => x[0] - y[0]);
  return { steps, pairs, total: pairs.reduce((s, x) => s + x[2], 0), rn, cn, dm, mode: p.mode, orig };
};

if (typeof module !== 'undefined') module.exports = HG;
