// hungarian-ui.js — tab Hungarian (form, tampilan langkah, simpan, export Excel)
(function () {
  const $ = s => document.querySelector(s), root = $('#t-hg');
  let H = []; try { H = JSON.parse(localStorage.getItem('hg') || '[]'); } catch (e) {}
  const sv = () => { try { localStorage.setItem('hg', JSON.stringify(H)); } catch (e) {} };
  const aman = s => String(s).replace(/[<>"]/g, '');
  H.forEach(p => { p.name = aman(p.name); p.rn = p.rn.map(aman); p.cn = p.cn.map(aman); });
  let last = null;
  root.innerHTML = `<div class="card">
    <h2>Metode Hungarian (Penugasan)</h2>
    <div class="row">
      <label>Nama project <input id="hn" value="Penugasan 1"></label>
      <label>Tujuan <select id="hm"><option value="min">Minimasi (biaya/waktu)</option><option value="max">Maksimasi (keuntungan)</option></select></label>
      <label>Baris <input id="hr" type="number" min="1" max="12" value="4"></label>
      <label>Kolom <input id="hc" type="number" min="1" max="12" value="4"></label>
      <button id="hb">Buat tabel</button></div>
    <p class="hint">Kalau baris ≠ kolom, dummy bernilai 0 ditambah otomatis supaya tabelnya persegi.</p>
    <div class="sc" id="hg"></div>
    <div class="row"><button id="hrnd" class="alt">Isi acak</button><button id="hgo">Hitung</button><button id="hsv" class="alt">Simpan</button></div>
    <p id="herr" class="err"></p></div><div id="hout"></div>`;

  function build(v) {
    const m = +$('#hr').value, n = +$('#hc').value; let h = '<table class="in"><tr><th></th>';
    for (let j = 0; j < n; j++) h += `<th><input id="hcn${j}" value="${v ? v.cn[j] : 'Kolom ' + (j + 1)}"></th>`;
    h += '</tr>';
    for (let i = 0; i < m; i++) {
      h += `<tr><th><input id="hrn${i}" value="${v ? v.rn[i] : 'Baris ' + (i + 1)}"></th>`;
      for (let j = 0; j < n; j++) h += `<td><input type="number" id="hc${i}_${j}" value="${v ? v.cost[i][j] : ''}"></td>`;
      h += '</tr>';
    }
    $('#hg').innerHTML = h + '</table>';
  }
  function read() {
    const m = +$('#hr').value, n = +$('#hc').value, g = id => aman($(id).value), p = { name: g('#hn') || 'Project', mode: g('#hm'), rn: [], cn: [], cost: [] };
    for (let j = 0; j < n; j++) p.cn.push(g('#hcn' + j));
    for (let i = 0; i < m; i++) { p.rn.push(g('#hrn' + i)); p.cost.push([...Array(n).keys()].map(j => parseFloat(g(`#hc${i}_${j}`)))); }
    if (p.cost.flat().some(x => isNaN(x))) { $('#herr').textContent = 'Masih ada kotak kosong. Lengkapi semua angka ya.'; return null; }
    $('#herr').textContent = ''; return p;
  }
  $('#hb').onclick = () => build();
  $('#hrnd').onclick = () => document.querySelectorAll('[id^=hc]:not([id^=hcn])').forEach(e => e.value = 10 + Math.floor(Math.random() * 21));

  // kelas sel: dipakai tampilan web dan Excel
  const cls = (st, i, j, ord) => {
    const R = st.cov ? st.cov.R : [], C = st.cov ? st.cov.C : [], a = R.includes(i), b = C.includes(j);
    if (st.asg) return ord[i + ',' + j] ? 'enter' : st.M[i][j] === 0 ? 'fill' : '';
    return a && b ? 'cv2' : a || b ? 'cv1' : st.M[i][j] === 0 ? 'fill' : '';
  };
  const ordOf = st => { const o = {}; (st.asg || []).forEach(([i, j], k) => o[i + ',' + j] = k + 1); return o; };

  function tbl(r, st) {
    const R = st.cov ? st.cov.R : [], C = st.cov ? st.cov.C : [];
    let h = '<table><tr><th></th>' + r.cn.map(x => `<th>${x}</th>`).join('') + (st.rm ? '<th class="mn">Min baris</th>' : '') + '</tr>';
    st.M.forEach((row, i) => {
      h += `<tr><th>${r.rn[i]}</th>` + row.map((v, j) => `<td class="${v === 0 ? 'fill' : ''}">${st.notes && st.notes[i][j] ? st.notes[i][j] : v}</td>`).join('') + (st.rm ? `<td class="mn">−${st.rm[i]}</td>` : '') + '</tr>';
    });
    if (st.cm) h += '<tr><th class="mn">Min kolom</th>' + st.cm.map(x => `<td class="mn">−${x}</td>`).join('') + '</tr>';
    return `<div class="sc"><div class="lw" data-r="${JSON.stringify(R)}" data-c="${JSON.stringify(C)}">${h}</table></div></div>`;
  }
  // tabel pembagian tugas + hasil akhir (tulisan merah)
  function asgTbl(r) {
    const max = r.mode === 'max', word = max ? 'Keuntungan maksimum' : 'Biaya minimum';
    return `<div class="sc"><table><tr><th>Urutan</th><th>Baris</th><th>Ditugaskan ke</th><th>${max ? 'Keuntungan' : 'Biaya'}</th></tr>` +
      r.pairs.map(([i, j, v, o]) => `<tr><td>(${o})</td><th>${r.rn[i]}</th><td>${r.dm && (r.rn[i].startsWith('Dummy') || r.cn[j].startsWith('Dummy')) ? r.cn[j] + ' (tidak ditugaskan)' : r.cn[j]}</td><td>${v}</td></tr>`).join('') +
      `<tr><th>Jumlah</th><th></th><th></th><th>${r.total}</th></tr></table></div><p class="total">${word} = ${r.pairs.map(x => x[2]).join(' + ')} = ${r.total}</p>`;
  }
  // garis penutup digambar sungguhan di atas tabel
  function drawLines() {
    document.querySelectorAll('#hout .lw').forEach(w => {
      w.querySelectorAll('.ln').forEach(x => x.remove());
      const R = JSON.parse(w.dataset.r), C = JSON.parse(w.dataset.c), t = w.querySelector('table');
      if (!t || (!R.length && !C.length)) return;
      const n = t.rows.length - 1, W = w.getBoundingClientRect();
      const bx = el => { const b = el.getBoundingClientRect(); return { l: b.left - W.left, r: b.right - W.left, t: b.top - W.top, b: b.bottom - W.top }; };
      const a = bx(t.rows[1].cells[1]), z = bx(t.rows[n].cells[n]);
      const add = (l, tp, wd, ht) => { const d = document.createElement('div'); d.className = 'ln'; d.style.cssText = `left:${l}px;top:${tp}px;width:${wd}px;height:${ht}px`; w.appendChild(d); };
      R.forEach(i => { const c = bx(t.rows[i + 1].cells[1]); add(a.l - 8, (c.t + c.b) / 2 - 2, z.r - a.l + 16, 4); });
      C.forEach(j => { const c = bx(t.rows[1].cells[j + 1]); add((c.l + c.r) / 2 - 2, a.t - 8, 4, z.b - a.t + 16); });
    });
  }
  window.addEventListener('resize', drawLines); if (document.fonts) document.fonts.ready.then(drawLines);

  function render(r) {
    let h = `<div class="card"><h2>${r.name} — ${r.mode === 'max' ? 'Maksimasi' : 'Minimasi'}</h2><p class="hint">Garis merah = garis penutup nol. Sel pink = angka 0.</p>`;
    r.steps.forEach((st, k) => { h += `<div class="step"><b>${k + 1}. ${st.title}</b><p>${st.text}</p>${st.asg ? asgTbl(r) : tbl(r, st)}</div>`; });
    $('#hout').innerHTML = h + '</div>'; drawLines();
  }
  $('#hgo').onclick = () => { const p = read(); if (!p) return; last = { ...HG.solve(p), name: p.name }; render(last); $('#hout').scrollIntoView({ behavior: 'smooth' }); };

  // simpan & daftar
  function list() {
    $('#hlist').innerHTML = H.length ? H.map(p => `<div class="card row"><b>${p.name}</b> <span class="hint">${p.mode === 'max' ? 'Maks' : 'Min'} ${p.rn.length}×${p.cn.length}</span><button class="sm" data-o="${p.id}">Buka</button><button class="sm alt" data-x="${p.id}">Hapus</button></div>`).join('') : '<div class="card">Belum ada project Hungarian. Simpan dulu dari menu “Hungarian”.</div>';
    $('#hlist').querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const p = H.find(x => x.id == b.dataset.o); tab('hg'); last = null; $('#hout').innerHTML = ''; $('#herr').textContent = ''; $('#hn').value = p.name; $('#hm').value = p.mode; $('#hr').value = p.rn.length; $('#hc').value = p.cn.length; build(p); });
    $('#hlist').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if (confirm('Hapus project ini?')) { H = H.filter(x => x.id != b.dataset.x); sv(); list(); } });
  }
  $('#hsv').onclick = () => { const p = read(); if (!p) return; H.push({ ...p, id: Date.now() }); sv(); list(); $('#herr').textContent = 'Tersimpan di Project Saya, bagian Hungarian.'; };

  // export Excel (semua langkah)
  window.exportHG = async function () {
    if (!last) { alert('Klik Hitung dulu ya '); return; }
    if (typeof ExcelJS === 'undefined') { alert('Library Excel belum termuat. Nyalakan internet lalu refresh.'); return; }
    const r = last, wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Hungarian', { views: [{ showGridLines: false }] });
    const LAV = 'FFEADDE0', F = { fill: 'FFF2C4CE', cv1: 'FFC9A3AB', cv2: 'FF7A0E2A', enter: 'FF7A0E2A', '': 'FFFBF3F4' };
    ws.getColumn(1).width = 22; for (let c = 2; c <= r.cn.length + 2; c++) ws.getColumn(c).width = 14;
    let row = 1; const put = (c, v, f, b, w) => { const x = ws.getCell(row, c); x.value = v; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: f } }; x.alignment = { horizontal: 'center' }; x.font = { bold: !!b, color: { argb: w || /^FF(7A0E2A|5C0A20)$/.test(f) ? 'FFFFFFFF' : 'FF1F1216' } }; };
    const txt = (t, b) => { const x = ws.getCell(row++, 1); x.value = t; x.font = { bold: !!b, size: b ? 12 : 11, color: { argb: 'FF1F1216' } }; };
    txt(`Metode Hungarian — ${r.mode === 'max' ? 'Maksimasi' : 'Minimasi'}: ${r.name}`, 1); row++;
    r.steps.forEach((st, k) => {
      txt(`${k + 1}. ${st.title}`, 1); txt(st.text);
      if (st.asg) {
        ['Urutan', 'Baris', 'Ditugaskan ke', r.mode === 'max' ? 'Keuntungan' : 'Biaya'].forEach((t, c) => put(c + 1, t, 'FF5C0A20', 1)); row++;
        r.pairs.forEach(([i, j, v, o]) => { put(1, '(' + o + ')', F['']); put(2, r.rn[i], F['']); put(3, r.cn[j], F['']); put(4, v, F['']); row++; });
        put(1, 'Jumlah', 'FFF2C4CE', 1); put(4, r.total, 'FFF2C4CE', 1); row++;
        const x = ws.getCell(row++, 1); x.value = `${r.mode === 'max' ? 'Keuntungan maksimum' : 'Biaya minimum'} = ${r.pairs.map(q => q[2]).join(' + ')} = ${r.total}`; x.font = { bold: true, color: { argb: 'FFA01035' } };
        return;
      }
      put(1, '', 'FF5C0A20'); r.cn.forEach((x, j) => put(j + 2, x, 'FF5C0A20', 1)); if (st.rm) put(r.cn.length + 2, 'Min baris', LAV, 1); row++;
      const ord = ordOf(st);
      st.M.forEach((rw, i) => {
        const o = Object.keys(ord).find(q => q.split(',')[0] == i);
        put(1, r.rn[i] + (o ? ` (${ord[o]})` : ''), 'FF5C0A20', 1);
        rw.forEach((v, j) => { const c = cls(st, i, j, ord); put(j + 2, st.notes && st.notes[i][j] ? st.notes[i][j] : v, F[c], c === 'cv2' || c === 'enter', c === 'cv2' || c === 'enter'); });
        if (st.rm) put(r.cn.length + 2, '-' + st.rm[i], LAV, 1); row++;
      });
      if (st.cm) { put(1, 'Min kolom', LAV, 1); st.cm.forEach((x, j) => put(j + 2, '-' + x, LAV, 1)); row++; }
      row++;
    });
    const buf = await wb.xlsx.writeBuffer(), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = 'Hungarian - ' + (r.name || 'project').replace(/[^\w\- ]/g, '') + '.xlsx'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const xb = document.createElement('button'); xb.className = 'alt'; xb.textContent = 'Export ke Excel'; xb.onclick = () => window.exportHG();
  $('#hsv').after(xb);
  build(); list();
})();
