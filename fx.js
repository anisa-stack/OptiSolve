// fx.js — scroll reveal, tilt, spotlight, dan dialog yang muncul dari tombolnya
(function () {
  const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let asal = null;
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.closest('dialog')) asal = b.getBoundingClientRect(); }, true);

  // dialog tumbuh dari tombol yang ditekan, dan kembali ke sana saat ditutup
  document.querySelectorAll('dialog').forEach(d => {
    const buka = d.showModal.bind(d);
    let dari = 'scale(.8)';
    const gerak = balik => {
      const k = [{ transform: dari, opacity: 0 }, { transform: 'none', opacity: 1 }];
      return d.animate(balik ? k.reverse() : k, { duration: diam ? 1 : balik ? 260 : 450, easing: 'cubic-bezier(.25,1.2,.4,1)' });
    };
    d.showModal = () => {
      buka();
      if (asal) { const r = d.getBoundingClientRect(); dari = `translate(${asal.left + asal.width / 2 - r.left - r.width / 2}px, ${asal.top + asal.height / 2 - r.top - r.height / 2}px) scale(.08)`; }
      gerak(false);
    };
    d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); gerak(true).onfinish = () => d.close(); });
  });

  // scroll reveal (hanya geser & transparansi, jadi ringan)
  if (!diam && 'IntersectionObserver' in window) {
    const target = '.card,.vid,.mini,.step,.ulas';
    const lihat = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
      const el = e.target; lihat.unobserve(el); el.style.opacity = '';
      el.animate([{ opacity: 0, translate: '0 36px' }, { opacity: 1, translate: '0 0' }], { duration: 600, delay: Math.min(i, 5) * 80, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    }), { rootMargin: '0px 0px -30px 0px' });
    const daftar = root => root.querySelectorAll(target).forEach(el => { if (el.dataset.rv) return; el.dataset.rv = 1; el.style.opacity = 0; lihat.observe(el); });
    const main = document.querySelector('main');
    new MutationObserver(() => daftar(main)).observe(main, { childList: true, subtree: true });
    daftar(main);
  }

  // tilt untuk kartu deskripsi beranda & spotlight untuk tab menu (khusus mouse)
  let kartu = null;
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const tombol = e.target.closest('nav button');
    if (tombol) { const r = tombol.getBoundingClientRect(); tombol.style.setProperty('--x', e.clientX - r.left + 'px'); tombol.style.setProperty('--y', e.clientY - r.top + 'px'); }
    const h = e.target.closest('.hero');
    if (kartu && kartu !== h) kartu.style.transform = '';
    kartu = h;
    if (h && !diam) {
      const r = h.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      h.style.transform = `perspective(900px) rotateX(${-y * 9}deg) rotateY(${x * 9}deg)`;
    }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { if (kartu) kartu.style.transform = ''; });
})();
