// app.js — hubungkan input, solver, dan tampilan
const $ = s => document.querySelector(s);
const bersih = s => String(s).replace(/[<>"]/g, '');
const NM = { nwcr: 'NWCR', lc: 'Least Cost', vam: 'VAM', modi: 'MODI', ss: 'Stepping Stone' };
let P = []; try { P = JSON.parse(localStorage.getItem('tp') || '[]'); } catch (e) {}
P.forEach(p => { p.name = bersih(p.name); p.src = p.src.map(bersih); p.dst = p.dst.map(bersih); });
let cur = null, R = {};
const save = () => { try { localStorage.setItem('tp', JSON.stringify(P)); } catch (e) {} };

function tab(t) {
  document.querySelectorAll('.tab').forEach(e => e.hidden = e.id !== 't-' + t);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  if (t === 'list') renderList();
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => tab(b.dataset.t));

// ---------- Tambah project ----------
function buildForm() {
  const m = +$('#m').value, n = +$('#n').value; let h = '<table class="in"><tr><th></th>';
  for (let j = 0; j < n; j++) h += `<th><input id="cn${j}" value="Tujuan ${j + 1}"></th>`;
  h += '<th>Supply</th></tr>';
  for (let i = 0; i < m; i++) {
    h += `<tr><th><input id="rn${i}" value="Sumber ${i + 1}"></th>`;
    for (let j = 0; j < n; j++) h += `<td><input type="number" min="0" id="c${i}_${j}"></td>`;
    h += `<td><input type="number" min="0" id="s${i}"></td></tr>`;
  }
  h += '<tr><th>Demand</th>';
  for (let j = 0; j < n; j++) h += `<td><input type="number" min="0" id="d${j}"></td>`;
  $('#grid').innerHTML = h + '<td></td></tr></table>';
}
$('#mkgrid').onclick = buildForm;
$('#rand').onclick = () => document.querySelectorAll('[id^=c]:not([id^=cn])').forEach(e => e.value = 2 + Math.floor(Math.random() * 19));
$('#saveP').onclick = () => {
  const m = +$('#m').value, n = +$('#n').value, g = id => bersih($(id).value), num = id => parseFloat($(id).value);
  const p = { id: Date.now(), name: g('#pname') || 'Project', src: [], dst: [], cost: [], supply: [], demand: [], costs: {} };
  for (let i = 0; i < m; i++) { p.src.push(g('#rn' + i)); p.supply.push(num('#s' + i));
    p.cost.push([...Array(n).keys()].map(j => num(`#c${i}_${j}`))); }
  for (let j = 0; j < n; j++) { p.dst.push(g('#cn' + j)); p.demand.push(num('#d' + j)); }
  if ([...p.supply, ...p.demand, ...p.cost.flat()].some(x => isNaN(x) || x < 0)) { $('#err').textContent = 'Masih ada kotak kosong atau negatif. Lengkapi semua biaya, supply, dan demand ya.'; return; }
  $('#err').textContent = ''; P.push(p); save(); openP(p.id);
};

// ---------- Daftar project ----------
function renderList() {
  $('#list').innerHTML = P.length ? P.map(p => `<div class="card row"><b>${p.name}</b> <span class="hint">${p.src.length}×${p.dst.length}</span>
    <button class="sm" data-o="${p.id}">Buka</button><button class="sm alt" data-r="${p.id}">Ganti nama</button><button class="sm alt" data-x="${p.id}">Hapus</button></div>`).join('')
    : '<div class="card">Belum ada project. Buat dulu di menu “Riset Operasi”.</div>';
  $('#list').querySelectorAll('[data-o]').forEach(b => b.onclick = () => openP(+b.dataset.o));
  $('#list').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const p = P.find(x => x.id == b.dataset.r), n = prompt('Nama baru:', p.name); if (n) { p.name = bersih(n); save(); renderList(); } });
  $('#list').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if (confirm('Hapus project ini?')) { P = P.filter(x => x.id != b.dataset.x); save(); renderList(); } });
}

// ---------- Tabel bergaya dosen: alokasi (biaya) ----------
function table(B, X, o = {}) {
  const { c, m, n } = B; let h = '<div class="sc"><table><tr><th></th>';
  B.cn.forEach((x, j) => h += `<th class="${B.dm === 'col' && j === n - 1 ? 'dm' : ''} ${o.ca && !o.ca[j] ? 'dead' : ''}">${x}${o.v ? `<br><small>v=${o.v[j]}</small>` : ''}</th>`);
  h += '<th>Suplai</th>' + (o.rp ? '<th class="pn">Penalty</th>' : '') + (o.u ? '<th class="uv">u</th>' : '') + '</tr>';
  for (let i = 0; i < m; i++) {
    h += `<tr class="${o.ra && !o.ra[i] ? 'dead' : ''}"><th class="${B.dm === 'row' && i === m - 1 ? 'dm' : ''}">${B.rn[i]}</th>`;
    for (let j = 0; j < n; j++) {
      const x = X ? X[i][j] : null, k = i + ',' + j, mk = o.mk && o.mk[k];
      const cl = [x != null ? 'fill' : '', (B.dm === 'col' && j === n - 1) || (B.dm === 'row' && i === m - 1) ? 'dm' : '', mk === '+' ? 'plus' : mk === '-' ? 'minus' : '', o.en === k ? 'enter' : ''].join(' ');
      const body = o.plain ? c[i][j] : `<b>${x == null ? '-' : x}</b> <small>(${c[i][j]})</small>`;
      const kk = o.K && x == null && o.K[i][j] != null ? `<em class="${o.K[i][j] < 0 ? 'neg' : ''}">k=${o.K[i][j]}</em>` : '';
      h += `<td class="${cl}">${mk ? `<i>${mk === '+' ? '+' : '−'}</i>` : ''}${body}${kk}</td>`;
    }
    h += `<td>${B.s[i]}</td>` + (o.rp ? `<td class="pn">${o.rp[i] < 0 ? '' : o.rp[i]}</td>` : '') + (o.u ? `<td class="uv">${o.u[i]}</td>` : '') + '</tr>';
  }
  h += '<tr><th>Kapasitas</th>' + B.d.map(x => `<td>${x}</td>`).join('') + `<td>${sum(B.d)}</td></tr>`;
  if (o.cp) h += '<tr><th class="pn">Penalty</th>' + o.cp.map(x => `<td class="pn">${x < 0 ? '' : x}</td>`).join('') + '</tr>';
  return h + '</table></div>';
}

// ---------- Halaman hitung ----------
function openP(id) { cur = P.find(p => p.id === id); R = {}; tab('solve'); renderSolve(); }
function renderSolve() {
  const B = TP.balance(cur);
  $('#solve').innerHTML = `<div class="card"><h2>${cur.name}</h2><div class="note">${B.note}</div>${table(B, null, { plain: 1 })}
    ${B.dm ? '<p class="hint">Sel kuning = dummy: tujuan/sumber “pura-pura” supaya total seimbang. Isinya kelak berarti stok tak terpakai (atau permintaan tak terpenuhi).</p>' : ''}
    <h3>Pilih solusi awal</h3><div class="btns">${['nwcr', 'lc', 'vam'].map(k => `<button data-m="${k}">${NM[k]}</button>`).join('')}</div><div id="chips"></div><div class="btns"><button id="xl" class="alt">Export ke Excel</button></div></div><div id="out"></div>`;
  $('#solve').querySelectorAll('[data-m]').forEach(b => b.onclick = () => runInit(b.dataset.m));
  $('#xl').onclick = exportXL;
}
function chips() {
  const ks = Object.keys(R), min = Math.min(...ks.map(k => R[k].total));
  $('#chips').innerHTML = ks.map(k => `<span class="chip ${R[k].total === min ? 'best' : ''}">${NM[k]}: ${R[k].total}</span>`).join('');
}
function runInit(m) {
  const B = TP.balance(cur), r = TP.run(B, m); R[m] = r; chips();
  let h = `<div class="card" id="c-${m}"><h2>${NM[m]}</h2>`;
  r.steps.forEach((s, k) => {
    const d = `Isi <b>${B.rn[s.a]}→${B.cn[s.b]}</b> sebanyak <b>${s.q}</b>`;
    if (m === 'vam') h += `<div class="step"><b>Iterasi ${k + 1}</b>: ${s.why}. ${d}.${table(B, s.X, { rp: s.rp, cp: s.cp, ra: s.ra, ca: s.ca })}</div>`;
    else h += `<div class="step">Langkah ${k + 1}: ${d}</div>`;
  });
  h += `<h3>Hasil akhir</h3>${table(B, r.X)}<p class="total">Total biaya = ${r.total}</p>
    <h3>Lanjut ke optimal?</h3><div class="btns"><button data-o="modi">MODI</button><button data-o="ss">Stepping Stone</button></div><div class="opt"></div></div>`;
  const old = $('#c-' + m); if (old) old.remove(); $('#out').insertAdjacentHTML('beforeend', h);
  const card = $('#c-' + m);
  card.querySelectorAll('[data-o]').forEach(b => b.onclick = () => runOpt(m, b.dataset.o, card.querySelector('.opt')));
  card.scrollIntoView({ behavior: 'smooth' });
}
function runOpt(m, kind, el) {
  const B = TP.balance(cur), r = TP.optimize(B, R[m].X, kind), L = x => B.rn[x[0]] + '-' + B.cn[x[1]];
  (R[m].opt = R[m].opt || {})[kind] = r;
  let h = `<h3>${NM[kind]}</h3>`;
  r.steps.forEach((s, k) => {
    h += `<div class="step"><b>Iterasi ${k + 1}</b> — total sekarang ${s.total}`;
    const en = s.enter && s.enter.i + ',' + s.enter.j, mk = {};
    if (s.cy) s.cy.forEach(([i, j], q) => mk[i + ',' + j] = q % 2 ? '-' : '+');
    if (kind === 'ss') {
      h += table(B, s.X) + `<p><b>Pengujian seluruh sel kosong</b> (${s.list.length} sel):</p>`;
      s.list.forEach(l => {
        const c = l.cy, f = c ? c.map(([i, j], q) => L([i, j]) + (q % 2 ? '(-)' : '(+)')).join(' → ') + ' → ' + L([l.i, l.j]) : '-';
        const e = c ? c.map(([i, j], q) => (q ? (q % 2 ? ' - ' : ' + ') : '+') + B.c[i][j]).join('') : '';
        h += `<div class="${l.k < 0 ? 'neg' : ''}">Sel ${L([l.i, l.j])}: ${f} ⇒ ${e} = <b>${l.k > 0 ? '+' : ''}${l.k}</b></div>`;
      });
      if (s.done) h += '<p class="total">Semua sel kosong bernilai ≥ 0, jadi solusi sudah optimal </p>';
      else {
        const minus = s.cy.filter((_, q) => q % 2);
        h += `<p class="neg">Sel terpilih: ${L([s.enter.i, s.enter.j])} (paling negatif = ${s.enter.k})</p>${table(B, s.X, { mk, en })}
          <p>Angka terkecil di sel (−): ${minus.map(([i, j]) => `${L([i, j])} = ${s.X[i][j]}`).join(', ')} → geser <b>${s.theta}</b> unit:</p>
          ${s.cy.map(([i, j], q) => `<div>${L([i, j])} (${q % 2 ? '-' : '+'}): ${s.X[i][j] ?? 0} ${q % 2 ? '−' : '+'} ${s.theta} = <b>${s.after[i][j] ?? 0}</b></div>`).join('')}
          <p>Tabel baru → total ${s.afterTotal}</p>`;
      }
    } else {
      const F = n => n < 0 ? `(${n})` : n, C = (i, j) => `<sub>${B.rn[i]}-${B.cn[j]}</sub>`;
      h += `<p><b>① Cari u dan v</b> (dari kotak <u>terisi</u>). Rumus: <code>C = u + v</code>. Baris pertama dipatok <code>u<sub>${B.rn[0]}</sub> = 0</code>.</p>`;
      s.eqs.forEach(q => {
        const c = B.c[q.i][q.j], U = `u<sub>${B.rn[q.i]}</sub>`, V = `v<sub>${B.cn[q.j]}</sub>`;
        h += q.solve === 'v'
          ? `<div>C${C(q.i, q.j)} = ${U} + ${V} → ${c} = ${F(s.u[q.i])} + ${V} → ${V} = <b>${s.v[q.j]}</b></div>`
          : `<div>C${C(q.i, q.j)} = ${U} + ${V} → ${c} = ${U} + ${F(s.v[q.j])} → ${U} = <b>${s.u[q.i]}</b></div>`;
      });
      h += `<p><b>② Cari k</b> (dari kotak <u>kosong</u>). Rumus: <code>k = C − u − v</code>. Kalau k negatif, kotak itu bisa menghemat biaya.</p>`;
      s.X.forEach((row, i) => row.forEach((x, j) => { if (x != null) return;
        const k = s.K[i][j];
        h += `<div class="${k < 0 ? 'neg' : ''}">k${C(i, j)} = C − u − v = ${B.c[i][j]} − ${F(s.u[i])} − ${F(s.v[j])} = <b>${k}</b></div>`; }));
      h += `<p>Ringkasan:</p>${table(B, s.X, { u: s.u, v: s.v, K: s.K, en })}`;
      if (s.done) h += '<p class="total">Semua k ≥ 0 → sudah optimal </p>';
      else {
        const minus = s.cy.filter((_, q) => q % 2);
        h += `<p class="neg">③ Sel masuk = k paling negatif: ${L([s.enter.i, s.enter.j])} (k = ${s.enter.k})</p>${table(B, s.X, { mk, en })}
          <p>Angka terkecil di sel (−): ${minus.map(([i, j]) => `${L([i, j])} = ${s.X[i][j]}`).join(', ')} → geser <b>${s.theta}</b> unit:</p>
          ${s.cy.map(([i, j], q) => `<div>${L([i, j])} (${q % 2 ? '-' : '+'}): ${s.X[i][j] ?? 0} ${q % 2 ? '−' : '+'} ${s.theta} = <b>${s.after[i][j] ?? 0}</b></div>`).join('')}
          <p>Tabel baru → total ${s.afterTotal}</p>`;
      }
    }
    h += '</div>';
  });
  h += `<h3>Hasil optimal</h3>${table(B, r.X)}<p class="total">Total biaya minimum = ${r.total} (awal ${R[m].total}, hemat ${R[m].total - r.total})</p>`;
  el.innerHTML = h;
}

buildForm();
