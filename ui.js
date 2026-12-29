// ui.js — animasi: opening, menu, shared element, spring, loading
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const splash = document.getElementById('splash');
  setTimeout(() => { splash.classList.add('out'); setTimeout(() => splash.remove(), 900); }, still ? 800 : 2600);

  let from = null, busy = false, pass = false;
  const PROSES = '#saveP,#hgo,#xl,#hsv+button,[data-m],[data-o="modi"],[data-o="ss"]';
  const kosong = sel => [...document.querySelectorAll(sel + ' input[type=number]')].some(e => e.value === '');

  function loading(done) {
    busy = true;
    const el = document.createElement('div'); el.id = 'load';
    el.innerHTML = `<div class="box" role="status"><strong>0%</strong><div></div><div class="route"><b></b><u style="left:0"></u><u style="left:100%"></u>
      <svg viewBox="0 0 24 24"><path d="M2 6h12v10H2zM14 10h4l3 3v3h-7M7 18.5h.01M17 18.5h.01" stroke-width="2.4"/></svg></div></div>`;
    document.body.append(el);
    const pct = el.querySelector('strong'), txt = pct.nextElementSibling, bar = el.querySelector('.route b'), car = el.querySelector('svg');
    const t0 = performance.now(), dur = still ? 200 : 1600;
    (function step(now) {
      const x = Math.min(1, Math.max(0, (now - t0) / dur)), p = Math.round(100 * (1 - (1 - x) ** 2));
      pct.textContent = p + '%'; bar.style.width = car.style.left = p + '%';
      txt.textContent = p < 35 ? 'Membaca data' : p < 75 ? 'Menghitung alokasi' : p < 100 ? 'Menyusun langkah' : 'Selesai';
      if (x < 1) requestAnimationFrame(step); else setTimeout(() => { el.remove(); busy = false; done(); }, 180);
    })(t0);
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    from = b.getBoundingClientRect();
    // efek per setelah ditekan
    if (!still) b.animate([{ scale: .9 }, { scale: 1.08 }, { scale: .97 }, { scale: 1 }], { duration: 450, easing: 'ease-out' });
    if (pass || !b.matches(PROSES)) return;
    if ((b.id === 'saveP' && kosong('#grid')) || (b.id === 'hgo' && kosong('#hg'))) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (!busy) loading(() => { pass = true; b.click(); pass = false; });
  }, true);

  // shared element: tombol yang ditekan tumbuh menjadi layar berikutnya
  function morph() {
    if (still || !from || !from.width) return;
    const page = document.querySelector('main'), r = page.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'morph'; document.body.append(d);
    Object.assign(d.style, { left: r.left + 'px', top: 0, width: r.width + 'px', height: innerHeight + 'px', borderRadius: '24px', transformOrigin: '0 0' });
    const awal = `translate(${from.left - r.left}px, ${from.top}px) scale(${from.width / r.width}, ${from.height / innerHeight})`;
    d.animate([{ transform: awal, opacity: 1 }, { transform: 'none', opacity: .9, offset: .65 }, { transform: 'none', opacity: 0 }],
      { duration: 520, easing: 'cubic-bezier(.3,.9,.3,1)', fill: 'forwards' }).onfinish = () => d.remove();
    page.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }], 620);
  }
  const pindah = window.tab;
  window.tab = t => { pindah(t); if (t === 'solve') document.querySelector('nav [data-t=list]').classList.add('on'); document.body.classList.remove('open'); scrollTo(0, 0); morph(); };

  // anak tab di Project Saya
  document.querySelectorAll('.sub').forEach(b => b.onclick = () => {
    document.querySelectorAll('.sub').forEach(x => {
      x.classList.toggle('on', x === b); x.classList.toggle('alt', x !== b);
      document.getElementById(x.dataset.s).hidden = x !== b;
    });
    window.tab('list');
  });

  document.getElementById('menu').onclick = () => document.body.classList.toggle('open');
  document.querySelector('main').addEventListener('click', () => document.body.classList.remove('open'));
})();
