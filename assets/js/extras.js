(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const EMAIL = 'sourav.dey0147@gmail.com';
  const SITE = 'https://sourav.platypuslabs.in';
  const GH_USER = 'Sourav19o7';
  const AVAIL = {
    offsetMin: 330,
    slotMin: 30,
    horizonDays: 14,
    leadHours: 6,
    windows: { 1: [[19, 21]], 2: [[19, 21]], 3: [[19, 21]], 4: [[19, 21]], 5: [[19, 21]], 6: [[11, 13]] },
  };

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = n => String(n).padStart(2, '0');

  const toastEl = document.createElement('div');
  toastEl.className = 'toast';
  toastEl.setAttribute('role', 'status');
  document.body.append(toastEl);
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
  }

  async function copyEmail() {
    try { await navigator.clipboard.writeText(EMAIL); toast('Email copied'); }
    catch (e) { location.href = 'mailto:' + EMAIL; }
  }

  function saveContact() {
    const v = [
      'BEGIN:VCARD', 'VERSION:3.0', 'FN:Sourav Dey', 'N:Dey;Sourav;;;',
      'TITLE:Lead Android Developer', 'ORG:Cal AI', 'EMAIL;TYPE=INTERNET:' + EMAIL,
      'URL:' + SITE, 'URL:https://www.linkedin.com/in/souravdey19', 'URL:https://github.com/' + GH_USER,
      'END:VCARD',
    ].join('\r\n');
    download('Sourav_Dey.vcf', 'text/vcard', v);
    toast('Contact saved');
  }

  function download(name, type, text) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $$('[data-copy-email]').forEach(b => b.addEventListener('click', copyEmail));
  $$('[data-vcard]').forEach(b => b.addEventListener('click', saveContact));

  const book = $('[data-book]');
  if (book) {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'your time';
    const dayEl = $('[data-days]', book);
    const slotEl = $('[data-slots]', book);
    const form = $('[data-book-form]', book);
    const done = $('[data-book-done]', book);
    const pickLabel = $('[data-pick-label]', form);
    const clock = $('[data-clock] span', book);
    const note = $('[data-tz]', book);
    if (note) note.textContent = tz.replace(/_/g, ' ');

    const fmtDay = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric' });
    const fmtDayLong = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    const fmtTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
    const fmtIst = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
    const dayKey = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

    function buildSlots() {
      const out = new Map();
      const now = Date.now();
      const nowIst = new Date(now + AVAIL.offsetMin * 60000);
      for (let i = 0; i < AVAIL.horizonDays; i++) {
        const base = Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate() + i);
        const wd = new Date(base).getUTCDay();
        (AVAIL.windows[wd] || []).forEach(([from, to]) => {
          for (let m = from * 60; m + AVAIL.slotMin <= to * 60; m += AVAIL.slotMin) {
            const t = base + m * 60000 - AVAIL.offsetMin * 60000;
            if (t < now + AVAIL.leadHours * 3600000) continue;
            const key = dayKey(new Date(t));
            if (!out.has(key)) out.set(key, []);
            out.get(key).push(t);
          }
        });
      }
      return out;
    }

    const slots = buildSlots();
    const keys = [...slots.keys()].sort((a, b) => a - b);
    let chosenDay = null;
    let chosenSlot = null;

    function showDay(key) {
      chosenDay = key;
      $$('button', dayEl).forEach(b => b.setAttribute('aria-selected', String(+b.dataset.key === key)));
      slotEl.replaceChildren(...slots.get(key).map(t => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'slot-btn';
        b.textContent = fmtTime.format(t);
        b.addEventListener('click', () => pickSlot(t, b));
        return b;
      }));
    }

    function pickSlot(t, btn) {
      chosenSlot = t;
      $$('.slot-btn', slotEl).forEach(b => b.classList.toggle('is-on', b === btn));
      pickLabel.textContent = `${fmtDayLong.format(t)} · ${fmtTime.format(t)} – ${fmtTime.format(t + AVAIL.slotMin * 60000)}`;
      form.hidden = false;
      done.hidden = true;
      if (!reduce) form.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
      $('input[name=name]', form).focus({ preventScroll: true });
    }

    if (keys.length) {
      dayEl.replaceChildren(...keys.map(k => {
        const first = slots.get(k)[0];
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.key = k;
        b.setAttribute('role', 'tab');
        const [wd, dn] = fmtDay.format(first).split(' ');
        b.innerHTML = `<small>${wd.replace(/\d+/, '')}</small><b>${dn || wd}</b>`;
        b.addEventListener('click', () => { showDay(k); form.hidden = true; });
        return b;
      }));
      showDay(keys[0]);
    } else {
      slotEl.textContent = 'No open slots right now. Send a message instead.';
    }

    function ics(t) {
      const f = ms => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
      return [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//sourav.platypuslabs.in//EN', 'BEGIN:VEVENT',
        'UID:' + t + '@sourav.platypuslabs.in', 'DTSTAMP:' + f(Date.now()),
        'DTSTART:' + f(t), 'DTEND:' + f(t + AVAIL.slotMin * 60000),
        'SUMMARY:Call with Sourav Dey', 'DESCRIPTION:Requested via ' + SITE + '. Sourav confirms by email.',
        'END:VEVENT', 'END:VCALENDAR',
      ].join('\r\n');
    }

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!chosenSlot) return;
      const btn = $('button[type=submit]', form);
      const fd = new FormData(form);
      btn.disabled = true;
      btn.textContent = 'Requesting…';
      const payload = {
        name: String(fd.get('name')).trim(),
        email: String(fd.get('email')).trim().toLowerCase(),
        message: String(fd.get('topic')).trim(),
        requested_slot: `${fmtDayLong.format(chosenSlot)} ${fmtTime.format(chosenSlot)} (${tz})`,
        requested_slot_ist: `${fmtIst.format(chosenSlot)} IST`,
        requested_slot_utc: new Date(chosenSlot).toISOString(),
        _subject: 'Call request from ' + String(fd.get('name')).trim(),
        _captcha: 'false',
        _honey: String(fd.get('_honey') || ''),
      };
      const when = chosenSlot;
      try {
        const r = await fetch('https://formsubmit.co/ajax/' + EMAIL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!r.ok) throw new Error(String(r.status));
        form.hidden = true;
        form.reset();
        done.hidden = false;
        $('[data-done-when]', done).textContent = pickLabel.textContent;
        $('[data-ics]', done).onclick = () => download('call-with-sourav.ics', 'text/calendar', ics(when));
        toast('Request sent');
      } catch (err) {
        const body = encodeURIComponent(`Hi Sourav,\n\nCould we talk on ${payload.requested_slot}?\n\n${payload.message}\n\n${payload.name}`);
        location.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Call request')}&body=${body}`;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Request this time';
      }
    });

    function tick() {
      const now = new Date();
      const ist = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).format(now);
      const diff = AVAIL.offsetMin + now.getTimezoneOffset();
      const rel = diff === 0 ? 'same time as you' : `${Math.floor(Math.abs(diff) / 60)}h${Math.abs(diff) % 60 ? ' ' + (Math.abs(diff) % 60) + 'm' : ''} ${diff > 0 ? 'ahead of' : 'behind'} you`;
      clock.textContent = `Bengaluru ${ist} · ${rel}`;
    }
    tick();
    setInterval(tick, 30000);
  }

  const gh = $('[data-gh]');
  if (gh) {
    const totalEl = $('[data-gh-total]', gh);
    let canvas = $('[data-gh-2d]', gh);
    const canvas3d = $('[data-gh-3d]', gh);
    const list = $('[data-gh-repos]', gh);
    const tip = $('[data-gh-tip]', gh);
    const COLORS = ['#141a17', '#27401f', '#4d7a1f', '#8cc72a', '#c8ff3d'];
    const cache = key => { try { return JSON.parse(sessionStorage.getItem(key)); } catch (e) { return null; } };
    const store = (key, v) => { try { sessionStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };

    async function getJson(url, key) {
      const hit = cache(key);
      if (hit) return hit;
      const r = await fetch(url);
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      store(key, j);
      return j;
    }

    function countUp(el, to) {
      if (reduce) { el.textContent = to.toLocaleString(); return; }
      const t0 = performance.now();
      const step = t => {
        const p = Math.min(1, (t - t0) / 1100);
        el.textContent = Math.round(to * (1 - (1 - p) ** 3)).toLocaleString();
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    function draw(days) {
      const cell = 11, gap = 3, step = cell + gap;
      const weeks = Math.ceil((days.length + new Date(days[0].date).getUTCDay()) / 7);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = weeks * step, h = 7 * step;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.aspectRatio = `${w} / ${h}`;
      const c = canvas.getContext('2d');
      c.scale(dpr, dpr);
      const cells = [];
      let col = 0;
      days.forEach((d, i) => {
        const wd = new Date(d.date).getUTCDay();
        if (i > 0 && wd === 0) col++;
        const x = col * step, y = wd * step;
        c.fillStyle = COLORS[d.level] || COLORS[0];
        c.beginPath();
        c.roundRect(x, y, cell, cell, 3);
        c.fill();
        cells.push({ x, y, d });
      });
      canvas.onmousemove = e => {
        const r = canvas.getBoundingClientRect();
        const sx = w / r.width;
        const px = (e.clientX - r.left) * sx, py = (e.clientY - r.top) * sx;
        const hit = cells.find(k => px >= k.x && px <= k.x + cell && py >= k.y && py <= k.y + cell);
        if (!hit) { tip.classList.remove('is-on'); return; }
        tip.textContent = `${hit.d.count} on ${new Date(hit.d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })}`;
        tip.style.left = (hit.x + cell / 2) / sx + 'px';
        tip.style.top = hit.y / sx - 6 + 'px';
        tip.classList.add('is-on');
      };
      canvas.onmouseleave = () => tip.classList.remove('is-on');
    }

    function ago(iso) {
      const h = (Date.now() - new Date(iso)) / 3600000;
      if (h < 1) return 'just now';
      if (h < 48) return Math.round(h) + 'h ago';
      if (h < 24 * 60) return Math.round(h / 24) + 'd ago';
      return Math.round(h / 24 / 30) + 'mo ago';
    }

    const start = async () => {
      try {
        const c = await getJson(`https://github-contributions-api.jogruber.de/v4/${GH_USER}?y=last`, 'sd-gh-c');
        const total = c.total.lastYear ?? Object.values(c.total)[0];
        try {
          if (/bot|crawl|spider|lighthouse|headless|preview/i.test(navigator.userAgent)) throw new Error('lite');
          const m = await import('./world.js?v=6');
          m.startSkyline(canvas3d, c.contributions, { tip, reduce });
          canvas.hidden = true;
        } catch (e) {
          canvas3d.hidden = true;
          canvas.hidden = false;
          draw(c.contributions);
        }
        countUp(totalEl, total);
        gh.classList.add('is-ready');
      } catch (e) { gh.classList.add('is-failed'); }
      try {
        const r = await getJson(`https://api.github.com/users/${GH_USER}/repos?sort=pushed&per_page=5`, 'sd-gh-r');
        list.replaceChildren(...r.filter(x => !x.fork).slice(0, 4).map(x => {
          const li = document.createElement('li');
          const a = document.createElement('a');
          a.href = x.html_url;
          a.target = '_blank';
          a.rel = 'noopener';
          a.innerHTML = `<b></b><span></span><time></time>`;
          $('b', a).textContent = x.name;
          $('span', a).textContent = x.language || '';
          $('time', a).textContent = ago(x.pushed_at);
          li.append(a);
          return li;
        }));
      } catch (e) { list.hidden = true; }
    };

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '300px' });
      io.observe(gh);
    } else start();
  }

  const items = [];
  const sectionItems = $$('main section[id]').map(s => {
    const t = $('.sec-title', s);
    return t ? { label: t.textContent.trim(), group: 'Jump to', run: () => s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }) } : null;
  }).filter(Boolean);
  items.push(...sectionItems);
  items.push(
    { label: 'Book a call', group: 'Actions', hint: '30 min', run: () => (book || $('#contact')).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }) },
    { label: 'Copy email', group: 'Actions', hint: EMAIL, run: copyEmail },
    { label: 'Save contact card', group: 'Actions', hint: '.vcf', run: saveContact },
    { label: 'Download résumé', group: 'Actions', hint: 'PDF', run: () => { const a = $('a[download]'); if (a) a.click(); } },
    { label: 'Open GitHub', group: 'Links', hint: GH_USER, run: () => window.open('https://github.com/' + GH_USER, '_blank', 'noopener') },
    { label: 'Open LinkedIn', group: 'Links', hint: 'souravdey19', run: () => window.open('https://www.linkedin.com/in/souravdey19', '_blank', 'noopener') },
    { label: 'Play the intro theme', group: 'Fun', run: () => { const b = $('[data-theme-btn]'); if (b) b.click(); } },
  );

  const pal = document.createElement('div');
  pal.className = 'pal';
  pal.hidden = true;
  pal.innerHTML = '<div class="pal-box" role="dialog" aria-modal="true" aria-label="Command palette"><input class="pal-in" type="text" placeholder="Jump to a section or run an action" aria-label="Search commands" autocomplete="off" spellcheck="false"><ul class="pal-list" role="listbox"></ul><p class="pal-foot"><kbd>↑</kbd><kbd>↓</kbd> move <kbd>↵</kbd> run <kbd>esc</kbd> close</p></div>';
  document.body.append(pal);
  const palIn = $('.pal-in', pal);
  const palList = $('.pal-list', pal);
  let shown = [];
  let sel = 0;
  let lastFocus = null;

  function render() {
    const q = palIn.value.trim().toLowerCase();
    shown = items.filter(i => !q || (i.label + ' ' + (i.hint || '') + ' ' + i.group).toLowerCase().includes(q));
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    palList.replaceChildren(...shown.map((it, i) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === sel));
      li.innerHTML = '<span></span><b></b><em></em>';
      $('span', li).textContent = it.group;
      $('b', li).textContent = it.label;
      $('em', li).textContent = it.hint || '';
      li.addEventListener('mousemove', () => { if (sel !== i) { sel = i; mark(); } });
      li.addEventListener('click', () => run(i));
      return li;
    }));
    if (!shown.length) palList.innerHTML = '<li class="pal-empty">Nothing matches</li>';
  }

  function mark() {
    $$('li', palList).forEach((li, i) => li.setAttribute('aria-selected', String(i === sel)));
    const cur = $$('li', palList)[sel];
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  }

  function openPal() {
    lastFocus = document.activeElement;
    pal.hidden = false;
    palIn.value = '';
    sel = 0;
    render();
    requestAnimationFrame(() => { pal.classList.add('is-on'); palIn.focus(); });
  }

  function closePal() {
    pal.classList.remove('is-on');
    setTimeout(() => { pal.hidden = true; }, 160);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function run(i) {
    const it = shown[i];
    if (!it) return;
    closePal();
    setTimeout(it.run, 120);
  }

  palIn.addEventListener('input', () => { sel = 0; render(); });
  pal.addEventListener('mousedown', e => { if (e.target === pal) closePal(); });
  palIn.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  });

  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? openPal() : closePal(); }
    else if (e.key === '/' && !typing && pal.hidden) { e.preventDefault(); openPal(); }
    else if (e.key === 'Escape' && !pal.hidden) closePal();
  });

  document.addEventListener('sd:palette', openPal);

  const anchor = $('[data-theme-btn]');
  if (anchor && anchor.parentElement) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pill-btn pill-btn--cmd';
    b.setAttribute('aria-label', 'Open command palette');
    b.innerHTML = '<kbd>⌘</kbd><kbd>K</kbd>';
    b.addEventListener('click', openPal);
    anchor.parentElement.insertBefore(b, anchor);
  }
})();
