// export.js — export Excel rapi (ExcelJS): semua tabel iterasi + penjelasan
const XC = { pink: 'FFF2C4CE', pink2: 'FF7A0E2A', pink3: 'FFE58A9C', blue: 'FF5C0A20', blue2: 'FFC9A3AB', yel: 'FFF6E7C8', yel2: 'FFE8C77E', soft: 'FFFBF3F4', neg: 'FFFFD9DF', ink: 'FF1F1216', gray: 'FF9C8A8E', red: 'FFA01035' };
const xFill = c => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: c } });
const xB = { style: 'thin', color: { argb: 'FFFFFFFF' } }, xBorder = { top: xB, left: xB, bottom: xB, right: xB };
const xFont = o => ({ name: 'Calibri', size: 11, color: { argb: XC.ink }, ...o });
const NEG = { bold: true, color: { argb: XC.red } };

function sheetW(wb, name, ncols) {
  const ws = wb.addWorksheet(name.slice(0, 31), { views: [{ showGridLines: false }] });
  ws.columns = Array.from({ length: ncols }, (_, i) => ({ width: i ? 14 : 20 }));
  let r = 1;
  const put = (rr, cc, v, f, o = {}) => { const x = ws.getCell(rr, cc); x.value = v; x.fill = xFill(f); x.border = xBorder; x.font = xFont(/^FF(7A0E2A|5C0A20)$/.test(f) ? { ...o, color: { argb: 'FFFFFFFF' } } : o); x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; };
  const w = {
    text(t, o = {}) { const c = ws.getCell(r, 1); c.value = t; c.font = xFont(o); r++; },
    gap() { r++; },
    title(t) { w.text(t, { size: 16, bold: true, color: { argb: XC.pink2 } }); },
    h(t) { w.text(t, { size: 12, bold: true }); },
    // tabel sederhana: baris pertama = header; best = indeks baris yang disorot
    grid(aoa, best = -1) { aoa.forEach((row, i) => { row.forEach((v, j) => put(r, j + 1, v, i === 0 || j === 0 ? XC.blue : i === best ? XC.pink : XC.soft, { bold: i === 0 || j === 0 || i === best })); r++; }); r++; },
    // tabel transportasi bergaya web: alokasi (biaya)
    table(B, X, o = {}) {
      const { c, m, n } = B, dmC = j => B.dm === 'col' && j === n - 1, dmR = i => B.dm === 'row' && i === m - 1;
      put(r, 1, '', XC.blue);
      B.cn.forEach((x, j) => put(r, j + 2, x + (o.v ? `\nv=${o.v[j]}` : ''), dmC(j) ? XC.yel : XC.blue, { bold: true, color: { argb: o.ca && !o.ca[j] ? XC.gray : XC.ink } }));
      put(r, n + 2, 'Supply', XC.blue, { bold: true });
      let ex = n + 3; if (o.rp) put(r, ex++, 'Penalty', XC.pink, { bold: true }); if (o.u) put(r, ex++, 'u', XC.blue, { bold: true });
      if (o.v) ws.getRow(r).height = 32; r++;
      for (let i = 0; i < m; i++) {
        put(r, 1, B.rn[i], dmR(i) ? XC.yel : XC.blue, { bold: true, color: { argb: o.ra && !o.ra[i] ? XC.gray : XC.ink } });
        for (let j = 0; j < n; j++) {
          const x = X ? X[i][j] : null, k = i + ',' + j, mk = o.mk && o.mk[k], dm = dmC(j) || dmR(i), isK = o.K && x == null && o.K[i][j] != null;
          let t = o.plain ? `${c[i][j]}` : `${x == null ? '-' : x} (${c[i][j]})`;
          if (mk) t += mk === '+' ? ' +' : ' −'; if (isK) t += `\nk=${o.K[i][j]}`;
          const dead = (o.ra && !o.ra[i]) || (o.ca && !o.ca[j]);
          let f = x != null ? (dm ? XC.yel2 : XC.pink) : dm ? XC.yel : XC.soft, fo = { bold: x != null, color: { argb: dead ? XC.gray : XC.ink } };
          if (mk === '+') f = XC.pink3; if (mk === '-') f = XC.blue2;
          if (isK && o.K[i][j] < 0) { f = XC.neg; fo = { bold: true, color: { argb: XC.red } }; }
          if (o.en === k) { f = XC.pink2; fo = { bold: true, color: { argb: 'FFFFFFFF' } }; }
          put(r, j + 2, t, f, fo);
        }
        put(r, n + 2, B.s[i], XC.soft); let e = n + 3;
        if (o.rp) put(r, e++, o.rp[i] < 0 ? '' : o.rp[i], 'FFF8DDE2'); if (o.u) put(r, e++, o.u[i], 'FFEFE4E6');
        if (o.K) ws.getRow(r).height = 32; r++;
      }
      put(r, 1, 'Demand', XC.blue, { bold: true }); B.d.forEach((x, j) => put(r, j + 2, x, XC.soft)); put(r, n + 2, sum(B.d), XC.soft); r++;
      if (o.cp) { put(r, 1, 'Penalty', XC.pink, { bold: true }); o.cp.forEach((x, j) => put(r, j + 2, x < 0 ? '' : x, 'FFF8DDE2')); r++; }
      r++;
    }
  };
  return w;
}

async function exportXL() {
  if (!Object.keys(R).length) { alert('Jalankan minimal satu metode dulu ya '); return; }
  if (typeof ExcelJS === 'undefined') { alert('Library Excel belum termuat. Nyalakan internet lalu refresh halaman.'); return; }
  const B = TP.balance(cur), wb = new ExcelJS.Workbook(), nc = B.n + 4;
  const L = x => B.rn[x[0]] + '-' + B.cn[x[1]], F = n => n < 0 ? `(${n})` : n;
  const calc = X => { const t = []; X.forEach((r, i) => r.forEach((x, j) => { if (x) t.push(`${x}×${B.c[i][j]}`); })); return t.join(' + ') + ' = ' + TP.cost(B, X); };
  const DESC = {
    nwcr: 'NWCR: mulai dari pojok kiri atas, isi sebanyak mungkin (yang terkecil antara supply dan demand), lalu geser ke bawah atau ke kanan.',
    lc: 'Least Cost: pilih kotak berbiaya terkecil, isi sebanyak mungkin, coret baris/kolom yang habis, lalu ulangi.',
    vam: 'VAM: hitung penalty (selisih dua biaya terkecil) tiap baris/kolom, ambil penalty terbesar, isi kotak berbiaya terkecil di baris/kolom itu.'
  };
  const shift = (w, s) => {
    const mk = {}; s.cy.forEach(([i, j], q) => mk[i + ',' + j] = q % 2 ? '-' : '+');
    w.text(`Sel terpilih: ${L([s.enter.i, s.enter.j])} (paling negatif, k = ${s.enter.k})`, NEG);
    w.table(B, s.X, { mk, en: s.enter.i + ',' + s.enter.j });
    w.text(`Angka terkecil di sel (−): ${s.cy.filter((_, q) => q % 2).map(([i, j]) => `${L([i, j])} = ${s.X[i][j]}`).join(', ')} → geser ${s.theta} unit:`);
    s.cy.forEach(([i, j], q) => w.text(`   ${L([i, j])} (${q % 2 ? '-' : '+'}): ${s.X[i][j] ?? 0} ${q % 2 ? '−' : '+'} ${s.theta} = ${s.after[i][j] ?? 0}`));
    w.text(`Tabel baru → total biaya ${s.afterTotal}`, { bold: true }); w.gap();
  };

  // Ringkasan
  let w = sheetW(wb, 'Ringkasan', nc); w.title('Ringkasan Project'); w.text('Project: ' + cur.name, { bold: true }); w.text(B.note); w.gap();
  w.h('Tabel biaya per unit'); w.table(B, null, { plain: 1 });
  const cmp = [['Metode', 'Total biaya']];
  Object.keys(R).forEach(m => { cmp.push([NM[m], R[m].total]); Object.keys(R[m].opt || {}).forEach(k => cmp.push([NM[m] + ' + ' + NM[k], R[m].opt[k].total])); });
  const mn = Math.min(...cmp.slice(1).map(x => x[1])); w.h('Perbandingan total biaya'); w.grid(cmp, cmp.findIndex((x, i) => i && x[1] === mn));

  // Solusi awal
  Object.keys(R).forEach(m => {
    const r = R[m]; w = sheetW(wb, NM[m], nc);
    w.title('Solusi Awal: ' + NM[m]); w.text(DESC[m]); w.text(B.note); w.gap();
    r.steps.forEach((s, k) => {
      w.h(`${m === 'vam' ? 'Iterasi' : 'Langkah'} ${k + 1}`);
      w.text((s.why ? s.why + '. ' : '') + `Isi ${L([s.a, s.b])} sebanyak ${s.q}`);
      w.table(B, s.X, { rp: s.rp, cp: s.cp, ra: s.ra, ca: s.ca });
    });
    w.h('Hasil akhir'); w.table(B, r.X); w.text('Total biaya = ' + calc(r.X), { bold: true, color: { argb: XC.red } });

    // Optimalisasi
    Object.keys(r.opt || {}).forEach(kind => {
      const o = r.opt[kind]; w = sheetW(wb, NM[m] + ' + ' + NM[kind], nc);
      w.title(`${NM[m]} dilanjut ${NM[kind]}`);
      w.text(kind === 'ss' ? 'Stepping Stone: untuk tiap kotak kosong buat jalur tertutup (+ − + −), jumlahkan biayanya → k. k negatif = bisa hemat.'
        : 'MODI: cari u & v dari kotak terisi (C = u + v), lalu k = C − u − v untuk kotak kosong. k negatif = bisa hemat.'); w.gap();
      o.steps.forEach((s, k) => {
        w.h(`Iterasi ${k + 1} — total sekarang ${s.total}`);
        if (kind === 'ss') {
          w.table(B, s.X); w.text('Pengujian seluruh sel kosong:', { bold: true });
          s.list.forEach(l => {
            const c = l.cy, f = c ? c.map(([i, j], q) => L([i, j]) + (q % 2 ? '(-)' : '(+)')).join(' → ') + ' → ' + L([l.i, l.j]) : '-';
            const e = c ? c.map(([i, j], q) => (q ? (q % 2 ? ' - ' : ' + ') : '+') + B.c[i][j]).join('') : '';
            w.text(`Sel ${L([l.i, l.j])}: ${f} ⇒ ${e} = ${l.k > 0 ? '+' : ''}${l.k}`, l.k < 0 ? NEG : {});
          });
        } else {
          w.text(`① Cari u dan v (kotak terisi). Rumus: C = u + v. Baris pertama dipatok u ${B.rn[0]} = 0`, { bold: true });
          s.eqs.forEach(q => { const c = B.c[q.i][q.j], U = 'u ' + B.rn[q.i], V = 'v ' + B.cn[q.j];
            w.text(q.solve === 'v' ? `C ${L([q.i, q.j])} = ${U} + ${V} → ${c} = ${F(s.u[q.i])} + ${V} → ${V} = ${s.v[q.j]}`
              : `C ${L([q.i, q.j])} = ${U} + ${V} → ${c} = ${U} + ${F(s.v[q.j])} → ${U} = ${s.u[q.i]}`); });
          w.gap(); w.text('② Cari k (kotak kosong). Rumus: k = C − u − v. Kalau k negatif, kotak itu bisa menghemat biaya.', { bold: true });
          s.X.forEach((row, i) => row.forEach((x, j) => { if (x != null) return; const kv = s.K[i][j];
            w.text(`k ${L([i, j])} = C − u − v = ${B.c[i][j]} − ${F(s.u[i])} − ${F(s.v[j])} = ${kv}`, kv < 0 ? NEG : {}); }));
          w.gap(); w.text('Ringkasan:', { bold: true });
          w.table(B, s.X, { u: s.u, v: s.v, K: s.K, en: s.enter && s.enter.i + ',' + s.enter.j });
        }
        if (s.done) { w.text('Semua nilai ≥ 0 → solusi sudah optimal ', { bold: true, color: { argb: XC.red } }); w.gap(); }
        else shift(w, s);
      });
      w.h('Hasil optimal'); w.table(B, o.X);
      w.text('Total biaya minimum = ' + calc(o.X), { bold: true, color: { argb: XC.red } });
      w.text(`Total awal ${r.total} → hemat ${r.total - o.total}`);
    });
  });

  const buf = await wb.xlsx.writeBuffer(), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = (cur.name || 'project').replace(/[^\w\- ]/g, '') + '.xlsx'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
