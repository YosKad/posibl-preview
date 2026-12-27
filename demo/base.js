// Shared by all demos. Each demo page calls Demo.init({...}) with its own title and self-playing steps.
const WHATSAPP_NUMBER = '972547944234';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const nis = n => '₪' + Math.round(n).toLocaleString('en-US');
const Demo = {
  embed: self !== top,
  count(el, to) { // rolling price
    const from = +el.dataset.v || 0, t0 = performance.now(); el.dataset.v = to; cancelAnimationFrame(el._r);
    const f = t => { const k = Math.min(1, (t - t0) / 450), e = 1 - (1 - k) ** 3; el.textContent = nis(from + (to - from) * e); if (k < 1) el._r = requestAnimationFrame(f); }; f(t0);
  },
  done(title, text) { $('.done h2').textContent = title; $('.done p').textContent = text; $('.done').classList.add('on'); },
  init({name, title, text, steps, reset, site}) {
    document.body.classList.toggle('embed', this.embed); document.body.classList.toggle('web', location.search === '?web');
    const fit = () => document.body.classList.toggle('wide', !!site && innerWidth >= 700); fit(); addEventListener('resize', fit);
    const link = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`היי, ראיתי את ההדגמה "${name}" באתר של POSIBL ואני רוצה משהו כזה לעסק שלי`)}`;
    const app = $('.app');
    app.insertAdjacentHTML('beforeend', `<div class="sb" aria-hidden="true"><span>9:41</span><span>●●● ▮</span></div><div class="done" role="status"><svg class="ck" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="22" opacity=".35"/><path d="m14 25 7 7 14-15"/></svg><h2></h2><p></p><button>לנסות שוב</button></div>`);
    $('.sb span:last-child').innerHTML = '<svg width="26" height="13" viewBox="0 0 26 13" fill="none" stroke="currentColor"><rect x=".5" y=".5" width="22" height="12" rx="3.5"/><rect x="2.5" y="2.5" width="16" height="8" rx="1.8" fill="currentColor" stroke="none"/><path d="M24.5 4.5v4" stroke-linecap="round" stroke-width="1.6"/></svg>';
    const again = () => { $('.done').classList.remove('on'); reset(); };
    $('.done button').onclick = again;
    if (!this.embed) {
      app.insertAdjacentHTML('beforebegin', `<div class="cta"><a class="lg" href="../../"><img src="../../img/brand/posibl-mark.svg" alt=""><span>הדגמה של POSIBL</span></a><a class="w" href="${link}">רוצה כזה לעסק שלי</a></div>
      <div class="side"><a class="lg" href="../../"><img src="../../img/brand/posibl-mark.svg" alt="">POSIBL</a><h1>${title}</h1><p>${text}</p><a class="w" href="${link}">רוצה כזה לעסק שלי</a><small>עסק מומצא, להדגמה בלבד. אפשר לגעת בהכול.</small></div>`);
      return;
    }
    // inside the site: play by itself, hand over at the first real touch, resume after a quiet while
    const fg = document.createElement('div'); fg.className = 'finger'; document.body.append(fg);
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let run = 0, visible = false, touched = 0; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.moveTo = (x, y) => fg.style.transform = `translate(${x}px,${y}px)`;
    const play = async () => {
      const id = ++run, ok = () => id === run && visible; again(); await wait(900);
      while (ok()) {
        for (const s of steps) {
          if (!ok()) return;
          if (typeof s === 'number') { await wait(s); continue; }
          if (typeof s === 'function') { fg.classList.add('on'); await s(ok); continue; }
          const e = $(s); if (!e) continue; const r = e.getBoundingClientRect();
          fg.classList.add('on'); this.moveTo(r.left + r.width / 2, r.top + r.height / 2); await wait(800); if (!ok()) return;
          fg.classList.add('tap'); await wait(140); if (!ok()) return; e.click(); fg.classList.remove('tap'); await wait(650);
        }
        fg.classList.remove('on'); await wait(2600); if (!ok()) return; parent.postMessage('demo-round', location.origin); again(); await wait(1200);
      }
    };
    const halt = () => { run++; fg.classList.remove('on', 'tap'); };
    addEventListener('pointerdown', e => { if (!e.isTrusted) return; halt(); touched = Date.now(); parent.postMessage('demo-touch', location.origin); clearTimeout(this._t); this._t = setTimeout(() => visible && play(), 14000); }, true);
    addEventListener('message', e => { if (e.origin !== location.origin) return;
      if (e.data === 'play' && !visible) { visible = true; if (!still && Date.now() - touched > 14000) play(); } if (e.data === 'stop') { visible = false; halt(); clearTimeout(this._t); } });
    parent.postMessage('demo-ready', location.origin);
  }
};
