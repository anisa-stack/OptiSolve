// home.js — beranda, modul, info, traktir kopi, rating & komentar
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const baca = k => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } };
  const MODUL = [
    ['nwcr', 'NWCR', 'Solusi awal mulai dari pojok kiri atas tabel.'],
    ['lc', 'Least Cost', 'Solusi awal dengan mendahulukan biaya termurah.'],
    ['vam', 'VAM', 'Cara menghitung dan memilih penalty, langkah demi langkah.'],
    ['ss', 'Stepping Stone', 'Optimasi hasil NWCR lewat jalur tertutup.'],
    ['modi', 'MODI', 'Optimasi hasil NWCR dengan nilai u, v, dan k.'],
    ['hmin', 'Hungarian Minimasi', 'Membagi tugas dengan total waktu paling sedikit.'],
    ['hmax', 'Hungarian Maksimasi', 'Menempatkan sales dengan keuntungan terbesar.']];
  const kartu = ([f, j, c]) => `<article class="vid"><button class="thumb" data-v="${f}" aria-label="Putar video ${j}"><img src="modul/${f}.jpg" alt="" loading="lazy"><i></i></button>
    <h3>${j}</h3><p class="hint">${c}</p><a class="btn" href="modul/${f}.mp4" download="Belajar ${j}.mp4">Download</a></article>`;
  $('#t-mod').innerHTML = `<div class="card"><h2>Modul pembelajaran</h2><div class="grid">${MODUL.map(kartu).join('')}</div></div>`;

  // pemutar video
  const player = $('#player');
  player.addEventListener('close', () => player.querySelector('video').pause());

  // ---------- rating & komentar ----------
  let ulasan = baca('fb'), bintang = 0;
  const stars = n => `<span class="stars" aria-label="${n} dari 5">${'★'.repeat(n)}<span>${'★'.repeat(5 - n)}</span></span>`;
  function tampil() {
    const d = ulasan.map(u => ({ ...u, r: Math.min(5, Math.max(1, Math.round(u.r) || 1)) }));
    const rata = d.length ? (d.reduce((s, u) => s + u.r, 0) / d.length).toFixed(1) : '-';
    const list = a => a.length ? a.map(u => `<div class="ulas">${stars(u.r)} <b>${esc(u.n || 'Anonim')}</b><p>${esc(u.k)}</p></div>`).join('') : '<p class="hint">Belum ada ulasan.</p>';
    const head = `<p class="total">${rata} / 5 <span class="hint">dari ${d.length} ulasan</span></p>`;
    $('#ulasan').innerHTML = head + list(d);
    const h = $('#h-ulasan'); if (h) h.innerHTML = head + list(d.slice(0, 3));
  }
  async function muat() {
    if (!FEEDBACK_URL) return tampil();
    try { ulasan = await (await fetch(FEEDBACK_URL)).json(); } catch (e) {}
    tampil();
  }
  $('#t-rating').innerHTML = `<div class="card"><h2>Rating & komentar</h2><div class="rate">${[1, 2, 3, 4, 5].map(n => `<button data-s="${n}" aria-label="${n} bintang">★</button>`).join('')}</div>
    <label>Nama (opsional) <input id="fn" maxlength="40"></label><label>Komentar atau fitur yang kamu butuhkan <textarea id="fk" rows="4" maxlength="500"></textarea></label>
    <input id="fw" class="jebak" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="btns"><button id="fkirim">Kirim</button></div><p id="fpesan" role="status"></p></div><div class="card"><h2>Ulasan</h2><div id="ulasan"></div></div>`;
  const nyala = () => document.querySelectorAll('.rate button').forEach(x => x.classList.toggle('isi', +x.dataset.s <= bintang));
  document.querySelectorAll('.rate button').forEach(b => b.onclick = () => { bintang = +b.dataset.s; nyala(); });
  $('#fkirim').onclick = async () => {
    const x = { r: bintang, n: $('#fn').value.trim(), k: $('#fk').value.trim(), w: $('#fw').value }, pesan = t => $('#fpesan').textContent = t;
    if (!x.r || !x.k) return pesan('Pilih bintang dan tulis komentar dulu ya.');
    let akhir = 0; try { akhir = +localStorage.getItem('fbt') || 0; } catch (e) {}
    if (Date.now() - akhir < 60000) return pesan('Tunggu sebentar (1 menit) sebelum mengirim lagi ya.');
    $('#fkirim').disabled = true;
    try {
      if (FEEDBACK_URL) await fetch(FEEDBACK_URL, { method: 'POST', mode: 'no-cors', body: JSON.stringify(x) });
      try { localStorage.setItem('fbt', Date.now()); } catch (e) {}
      ulasan.unshift(x);
      if (!FEEDBACK_URL) try { localStorage.setItem('fb', JSON.stringify(ulasan)); } catch (e) {}
      bintang = 0; nyala(); $('#fn').value = $('#fk').value = ''; tampil();
      pesan(FEEDBACK_URL ? 'Terima kasih, ulasanmu sudah dikirim.' : 'Tersimpan di perangkat ini saja.');
    } catch (e) { pesan('Gagal mengirim. Cek koneksi lalu coba lagi.'); }
    $('#fkirim').disabled = false;
  };

  // ---------- traktir kopi ----------
  $('#t-kopi').innerHTML = `<div class="card kopi"><h2>Traktir kopi</h2><p>Kalau ada yang mau traktir kopi, boleh banget. Kirim lewat GoPay ke nomor ini:</p>
    <p class="nomor">${esc(GOPAY) || 'Nomor belum diisi'}</p><p class="hint">${esc(NAMA_GOPAY)}</p><button id="salin" ${GOPAY ? '' : 'disabled'}>Salin nomor</button></div>`;
  $('#salin').onclick = async e => { try { await navigator.clipboard.writeText(GOPAY); e.target.textContent = 'Tersalin'; } catch (x) { e.target.textContent = 'Salin manual ya'; } };

  // ---------- beranda ----------
  function beranda() {
    const pr = [...baca('tp').map(p => ({ id: p.id, nama: p.name, jenis: 'Riset Operasi' })), ...baca('hg').map(p => ({ id: p.id, nama: p.name, jenis: 'Hungarian' }))].sort((a, b) => b.id - a.id).slice(0, 4);
    $('#t-beranda').innerHTML = `<div class="card hero"><img src="logo.png" alt="OptiSolve"><p>OptiSolve membantu menghitung masalah transportasi dan penugasan, lengkap dengan langkah pengerjaan, video belajar, dan export Excel.</p></div>
      <div class="card"><h2>Modul</h2><div class="grid">${MODUL.slice(0, 3).map(kartu).join('')}</div><div class="btns"><button class="alt" data-go="mod">Lihat semua modul</button></div></div>
      <div class="card"><h2>Project terbaru</h2><div class="grid">${pr.map(p => `<div class="mini"><b>${esc(p.nama)}</b><span class="hint">${p.jenis}</span><button class="sm" data-p="${p.id}" data-j="${p.jenis}">Buka</button></div>`).join('') || '<p class="hint">Belum ada project.</p>'}</div><div class="btns"><button class="alt" data-go="list">Semua project</button></div></div>
      <div class="card"><h2>Rating & komentar</h2><div id="h-ulasan"></div><div class="btns"><button class="alt" data-go="rating">Tulis ulasan</button><button class="alt" data-go="kopi">Traktir kopi</button></div></div>`;
    tampil();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.v) { const v = player.querySelector('video'); v.src = `modul/${b.dataset.v}.mp4`; player.showModal(); v.play().catch(() => {}); }
    if (b.dataset.go) tab(b.dataset.go);
    if (b.dataset.p) {
      if (b.dataset.j === 'Hungarian') { const t = $(`#hlist [data-o="${b.dataset.p}"]`); if (t) t.click(); }
      else openP(+b.dataset.p);
    }
    if (b.id === 'info') $('#bantuan').showModal();
  });
  const pindah = window.tab;
  window.tab = t => { if (t === 'beranda') beranda(); pindah(t); };
  document.querySelector('nav [data-t=beranda]').onclick = () => window.tab('beranda');
  beranda(); muat();
})();
