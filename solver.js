// solver.js — logika hitung murni (tanpa tampilan)
const TP = {};
const sum = a => a.reduce((x, y) => x + y, 0);
const mk = (m, n) => Array.from({ length: m }, () => Array(n).fill(null));
const cp = X => X.map(r => [...r]);

// Seimbangkan supply & demand (tambah dummy kalau perlu)
TP.balance = p => {
  const c = p.cost.map(r => [...r]), s = [...p.supply], d = [...p.demand];
  const rn = [...p.src], cn = [...p.dst], S = sum(s), D = sum(d);
  let dm = null, note = `Supply ${S} = Demand ${D}, sudah seimbang ✨`;
  if (S > D) { c.forEach(r => r.push(0)); d.push(S - D); cn.push('Dummy'); dm = 'col';
    note = `Supply ${S} > Demand ${D}, selisih ${S - D} → ditambah KOLOM dummy (biaya 0)`; }
  else if (D > S) { c.push(c[0].map(() => 0)); s.push(D - S); rn.push('Dummy'); dm = 'row';
    note = `Demand ${D} > Supply ${S}, selisih ${D - S} → ditambah BARIS dummy (biaya 0)`; }
  return { c, s, d, rn, cn, dm, note, m: s.length, n: d.length };
};

TP.cost = (B, X) => { let t = 0; X.forEach((r, i) => r.forEach((x, j) => { if (x != null) t += x * B.c[i][j]; })); return t; };

// Cari jalur tertutup siku-siku dari sel (si,sj) lewat sel terisi
TP.cycle = (X, si, sj) => {
  const m = X.length, n = X[0].length, path = [[si, sj]];
  const has = (i, j) => path.some(p => p[0] === i && p[1] === j);
  const dfs = (i, j, horiz) => {
    if (horiz) { for (let jj = 0; jj < n; jj++) { if (jj === j) continue;
      if (i === si && jj === sj && path.length >= 4) return true;
      if (X[i][jj] != null && !has(i, jj)) { path.push([i, jj]); if (dfs(i, jj, false)) return true; path.pop(); } } }
    else { for (let ii = 0; ii < m; ii++) { if (ii === i) continue;
      if (ii === si && j === sj && path.length >= 4) return true;
      if (X[ii][j] != null && !has(ii, j)) { path.push([ii, j]); if (dfs(ii, j, true)) return true; path.pop(); } } }
    return false;
  };
  return dfs(si, sj, true) ? path : null;
};

// Pastikan jumlah sel terisi = m+n-1 (sel degenerate bernilai 0)
TP.fixBasis = (B, X) => {
  const need = B.m + B.n - 1;
  while (sum(X.map(r => r.filter(x => x != null).length)) < need) {
    let best = null;
    for (let i = 0; i < B.m; i++) for (let j = 0; j < B.n; j++)
      if (X[i][j] == null && (!best || B.c[i][j] < B.c[best[0]][best[1]]) && !TP.cycle(X, i, j)) best = [i, j];
    if (!best) break; X[best[0]][best[1]] = 0;
  }
};

// Solusi awal: method = 'nwcr' | 'lc' | 'vam'
TP.run = (B, method) => {
  const { c, m, n } = B; let S = [...B.s], D = [...B.d], X = mk(m, n);
  const ra = Array(m).fill(1), ca = Array(n).fill(1), steps = []; let ci = 0, cj = 0;
  const cells = () => { const a = []; for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) if (ra[i] && ca[j]) a.push([i, j]); return a; };
  const better = (a, b) => !b || c[a[0]][a[1]] < c[b[0]][b[1]] ||
    (c[a[0]][a[1]] === c[b[0]][b[1]] && Math.min(S[a[0]], D[a[1]]) > Math.min(S[b[0]], D[b[1]]));
  const pen = a => { const s = [...a].sort((x, y) => x - y); return s.length > 1 ? s[1] - s[0] : s[0]; };
  while (ra.some(x => x) && ca.some(x => x)) {
    let pick = null, rp, cpn, why = '';
    if (method === 'nwcr') pick = [ci, cj];
    else if (method === 'lc') cells().forEach(a => { if (better(a, pick)) pick = a; });
    else {
      rp = c.map((r, i) => ra[i] ? pen(r.filter((_, j) => ca[j])) : -1);
      cpn = c[0].map((_, j) => ca[j] ? pen(c.filter((_, i) => ra[i]).map(r => r[j])) : -1);
      const mx = Math.max(...rp, ...cpn), ri = rp.indexOf(mx);
      if (ri >= 0) { cells().filter(a => a[0] === ri).forEach(a => { if (better(a, pick)) pick = a; }); why = `Penalty terbesar ${mx} di baris ${B.rn[ri]}`; }
      else { const j = cpn.indexOf(mx); cells().filter(a => a[1] === j).forEach(a => { if (better(a, pick)) pick = a; }); why = `Penalty terbesar ${mx} di kolom ${B.cn[j]}`; }
    }
    const [a, b] = pick, q = Math.min(S[a], D[b]); X[a][b] = q; S[a] -= q; D[b] -= q;
    steps.push({ a, b, q, rp, cp: cpn, why, ra: [...ra], ca: [...ca], X: cp(X) });
    if (S[a] === 0 && (ra.filter(x => x).length > 1 || D[b] !== 0)) { ra[a] = 0; if (method === 'nwcr') ci++; }
    else { ca[b] = 0; if (method === 'nwcr') cj++; }
  }
  TP.fixBasis(B, X);
  return { X, steps, total: TP.cost(B, X) };
};

// Skor baris (u) & kolom (v) untuk MODI
TP.uv = (B, X) => {
  const u = Array(B.m).fill(null), v = Array(B.n).fill(null), eqs = []; u[0] = 0;
  for (let ch = true; ch;) { ch = false;
    for (let i = 0; i < B.m; i++) for (let j = 0; j < B.n; j++) if (X[i][j] != null) {
      if (u[i] != null && v[j] == null) { v[j] = B.c[i][j] - u[i]; eqs.push({ i, j, solve: 'v' }); ch = true; }
      else if (u[i] == null && v[j] != null) { u[i] = B.c[i][j] - v[j]; eqs.push({ i, j, solve: 'u' }); ch = true; } } }
  return { u, v, eqs };
};

// Optimasi: method = 'modi' | 'ss'. Hasil sama; beda tampilan (ss menyimpan jalur tiap sel kosong)
TP.optimize = (B, X0, method) => {
  let X = cp(X0); const steps = [];
  for (let t = 0; t < 60; t++) {
    const { u, v, eqs } = TP.uv(B, X), K = mk(B.m, B.n), list = []; let best = null;
    for (let i = 0; i < B.m; i++) for (let j = 0; j < B.n; j++) if (X[i][j] == null) {
      const k = B.c[i][j] - u[i] - v[j]; K[i][j] = k;
      if (method === 'ss') list.push({ i, j, k, cy: TP.cycle(X, i, j) });
      if (k < 0 && (!best || k < best.k)) best = { i, j, k };
    }
    const st = { X: cp(X), u, v, eqs, K, list, total: TP.cost(B, X) }; steps.push(st);
    if (!best) { st.done = true; break; }
    const cy = TP.cycle(X, best.i, best.j); if (!cy) break;
    const theta = Math.min(...cy.filter((_, k) => k % 2).map(([i, j]) => X[i][j]));
    let out = false;
    cy.forEach(([i, j], k) => {
      if (k % 2 === 0) X[i][j] = (X[i][j] || 0) + theta;
      else { X[i][j] -= theta; if (X[i][j] === 0 && !out) { X[i][j] = null; out = true; } }
    });
    Object.assign(st, { enter: best, cy, theta, after: cp(X), afterTotal: TP.cost(B, X) });
  }
  return { steps, X, total: TP.cost(B, X) };
};

if (typeof module !== 'undefined') module.exports = TP;
