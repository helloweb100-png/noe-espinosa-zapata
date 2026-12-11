/* ==========================================================================
   Psic. Noé Espinosa Zapata · script.js
   Orden: 1 constantes · 2 WhatsApp · 3 cargador · 4 revelados · 5 tick global
          6 canvas (tinta, red) · 7 horario vivo y reloj · 8 hoja que cae
          9 tilt y cursor · 10 arcos, FAQ, menú · 11 formulario · 12 firma y chips
   Todo es mejora progresiva: si algo falla, el contenido sigue visible.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 1 · Constantes ---------- */
  // Único lugar donde vive el número de WhatsApp (formato internacional sin +).
  const WHATSAPP_NUMERO = '522203323393';
  const MSG_DEFECTO = 'Hola Noé, vi tu página y me gustaría agendar una primera sesión.';
  const ZONA = 'America/Mexico_City';
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const PALETA_HOJAS = ['#A98BDB', '#4DB8A4', '#F28AA0', '#86CD7F', '#F4B661', '#5B93E6'];

  const html = document.documentElement;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  let vh = window.innerHeight;
  const ptr = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, sx: 0, sy: 0 };

  if (!reduce) html.classList.add('pin');

  /* ---------- Árbol: clonar el del hero donde haga falta ---------- */
  (function clonarArbol() {
    const base = $('.hero__arbol');
    if (!base) return;
    $$('[data-arbol]').forEach((host) => {
      const c = base.cloneNode(true);
      c.classList.remove('hero__arbol');
      c.removeAttribute('role');
      c.removeAttribute('aria-label');
      c.setAttribute('aria-hidden', 'true');
      host.appendChild(c);
    });
  })();

  /* ---------- 2 · WhatsApp ---------- */
  function waUrl(msg) {
    return 'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(msg);
  }
  function bindWhatsApp() {
    $$('[data-wa]').forEach((el) => {
      if (!WHATSAPP_NUMERO) { el.hidden = true; return; }
      el.href = waUrl(el.dataset.wa || MSG_DEFECTO);
      el.target = '_blank';
      el.rel = 'noopener';
    });
  }
  bindWhatsApp();

  /* ---------- 3 · Cargador ---------- */
  (function cargador() {
    const cg = $('#cargador');
    const num = $('#cargador-num');
    if (!cg) return;
    const t0 = performance.now();
    const dur = reduce ? 700 : 1800;
    let salido = false;
    const setNum = (v) => { if (num) num.textContent = Math.round(v); };

    if (window.anime) {
      const o = { v: 0 };
      window.anime({ targets: o, v: 100, duration: dur, easing: 'easeInOutCubic', update: () => setNum(o.v) });
    } else {
      const paso = (now) => {
        const t = clamp((now - t0) / dur, 0, 1);
        setNum(100 * (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2));
        if (t < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }

    function salir() {
      if (salido) return;
      salido = true;
      setNum(100);
      cg.classList.add('salida');
      html.classList.add('listo');
      document.dispatchEvent(new CustomEvent('cargador:fin'));
      setTimeout(() => { cg.style.display = 'none'; }, 900);
    }
    const tope = reduce ? 800 : 1900;
    setTimeout(salir, tope);
    window.addEventListener('load', () => {
      const falta = Math.max(0, (reduce ? 500 : 1400) - (performance.now() - t0));
      setTimeout(salir, falta);
    });
  })();

  /* ---------- 4 · Revelados (IO + respaldo por geometría) ---------- */
  const rvSel = '.rv,.rv-izq,.rv-der,.rv-zoom,.rv-wm';
  let pend = [];
  let io = null;

  /* Footer: separar el wordmark en letras (antes de observar) */
  (function wordmark() {
    const wm = $('#wm');
    if (!wm) return;
    const stops = [[169, 139, 219], [91, 147, 230], [77, 184, 164]];
    const color = (t) => {
      const seg = t < .5 ? 0 : 1;
      const k = t < .5 ? t * 2 : (t - .5) * 2;
      const a = stops[seg], b = stops[seg + 1];
      return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',') + ')';
    };
    const total = wm.textContent.replace(/\s/g, '').length;
    let li = 0;
    $$('.wd', wm).forEach((wd) => {
      const txt = wd.textContent;
      wd.textContent = '';
      Array.from(txt).forEach((ch) => {
        const l = document.createElement('span');
        l.className = 'l';
        l.setAttribute('aria-hidden', 'true');
        const s = document.createElement('span');
        s.textContent = ch;
        s.style.setProperty('--li', li);
        s.style.setProperty('--lc', color(li / Math.max(1, total - 1)));
        l.appendChild(s);
        wd.appendChild(l);
        li++;
      });
    });
  })();

  pend = $$(rvSel);
  if (reduce) {
    pend.forEach((el) => el.classList.add('vis'));
    pend = [];
  } else if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); }
      });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    pend.forEach((el) => io.observe(el));
  }
  function revealGeom() {
    if (!pend.length) return;
    pend = pend.filter((el) => {
      if (el.classList.contains('vis')) return false;
      const r = el.getBoundingClientRect();
      if (r.top < vh * .95 && r.bottom > 0) {
        el.classList.add('vis');
        if (io) io.unobserve(el);
        return false;
      }
      return true;
    });
  }

  /* ---------- Secciones y utilidades de scroll ---------- */
  const S = {
    inicio: $('#inicio'), mani: $('#manifiesto'), enf: $('#enfoque'), serv: $('#servicios'),
    para: $('#para-quien'), esp: $('#espacio'), cam: $('#camino'), noe: $('#noe'),
    hor: $('#horarios'), faq: $('#preguntas'), cto: $('#contacto'), pie: $('#pie')
  };
  const sm = { enf: 0, serv: 0, esp: 0 };
  let primera = true;
  const suave = (k, t) => {
    if (primera) { sm[k] = t; return t; }
    const d = t - sm[k];
    sm[k] = Math.abs(d) < .0008 ? t : sm[k] + d * .08;
    return sm[k];
  };
  const fueraDePantalla = (r, m) => r.bottom < -(m || 60) || r.top > vh + (m || 60);
  const pinProg = (r) => {
    const tot = r.height - vh;
    return tot > 0 ? clamp(-r.top / tot, 0, 1) : 0;
  };

  /* Burbujas del enfoque */
  (function burbujas() {
    const box = $('#burbujas');
    if (!box) return;
    for (let i = 0; i < 18; i++) {
      const b = document.createElement('span');
      b.className = 'bb';
      b.style.setProperty('--x', (Math.random() * 100).toFixed(1) + '%');
      b.style.setProperty('--s', (4 + Math.random() * 10).toFixed(1) + 'px');
      b.style.setProperty('--t', (9 + Math.random() * 10).toFixed(1) + 's');
      b.style.setProperty('--dl', (-Math.random() * 14).toFixed(1) + 's');
      box.appendChild(b);
    }
  })();

  /* Manifiesto: palabras */
  const palabras = (function () {
    const el = $('[data-palabras]');
    if (!el || reduce) return [];
    const out = [];
    const walk = (node, hl) => {
      Array.from(node.childNodes).forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            const s = document.createElement('span');
            s.className = 'w' + (hl ? ' hl' : '');
            s.textContent = p;
            if (hl) s.style.setProperty('--hc', hl);
            frag.appendChild(s);
            out.push(s);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) {
          walk(ch, ch.dataset.c || hl);
        }
      });
    };
    walk(el, null);
    return out;
  })();
  function manifiesto() {
    if (!palabras.length || !S.mani) return;
    const r = S.mani.getBoundingClientRect();
    if (fueraDePantalla(r, 200)) return;
    const a = vh * .88, b = vh * .45;
    palabras.forEach((w) => {
      const top = w.getBoundingClientRect().top;
      const p = clamp((a - top) / (a - b), 0, 1);
      const prev = +w.dataset.p || -1;
      if (Math.abs(p - prev) > .01) {
        w.dataset.p = p;
        w.style.setProperty('--wp', p.toFixed(3));
      }
    });
  }

  /* Enfoque */
  const niveles = $$('.nivel');
  const enfPin = $('#enf-pin');
  function enfoque() {
    if (!S.enf || !enfPin) return;
    const r = S.enf.getBoundingClientRect();
    if (fueraDePantalla(r)) return;
    const p = suave('enf', pinProg(r));
    S.enf.style.setProperty('--p', p.toFixed(4));
    S.enf.style.setProperty('--tint', clamp((p - .62) / .2, 0, 1).toFixed(3));
    enfPin.classList.toggle('osc', p > .35);
    niveles.forEach((n, i) => {
      const c = (i + .5) / 3;
      const d = p - c;
      let o, ty;
      if (i === 0 && d < 0) { o = 1; ty = 0; }
      else if (i === 2 && d > 0) { o = 1; ty = 0; }
      else { o = clamp(1 - (Math.abs(d) - .09) / .07, 0, 1); ty = -d * 260; }
      n.style.opacity = o.toFixed(3);
      n.style.transform = 'translate3d(0,' + ty.toFixed(1) + 'px,0)';
      n.classList.toggle('activo', o > .5);
    });
  }

  /* Servicios */
  const pista = $('#pista');
  const cards = $$('.card');
  const servN = $('#serv-n');
  const servBarra = $('#serv-barra');
  let maxX = 0;
  function setServ(p) {
    const idx = clamp(Math.round(p * 5) + 1, 1, 6);
    if (servN) servN.textContent = '0' + idx + ' / 06';
    if (servBarra) servBarra.style.transform = 'scaleX(' + (.04 + .96 * p).toFixed(3) + ')';
  }
  function servicios() {
    if (!S.serv || !pista || !html.classList.contains('pin-serv')) return;
    const r = S.serv.getBoundingClientRect();
    if (fueraDePantalla(r)) return;
    const p = suave('serv', pinProg(r));
    const x = p * maxX;
    pista.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px,0,0)';
    const mid = innerWidth / 2;
    cards.forEach((c) => {
      const cx = c.offsetLeft + c.offsetWidth / 2 - x;
      const d = clamp((cx - mid) / innerWidth, -1, 1);
      c.style.transform = 'rotateY(' + (-d * 6).toFixed(2) + 'deg) scale(' + (1 - Math.abs(d) * .06).toFixed(3) + ')';
      c.style.setProperty('--px', (-d * 40).toFixed(1) + 'px');
    });
    setServ(p);
  }
  if (pista) {
    pista.addEventListener('scroll', () => {
      if (html.classList.contains('pin-serv')) return;
      const m = pista.scrollWidth - pista.clientWidth;
      setServ(m > 0 ? pista.scrollLeft / m : 0);
    }, { passive: true });
  }

  /* Espacio */
  const ventana = $('.esp__ventana');
  const espTxt = $('.esp__txt');
  function espacio() {
    if (!S.esp || !ventana || !html.classList.contains('pin')) return;
    const r = S.esp.getBoundingClientRect();
    if (fueraDePantalla(r)) return;
    const p = suave('esp', pinProg(r));
    const q = clamp(p / .55, 0, 1);
    const v = Math.pow(1 - q, 3);
    const mob = innerWidth < 720;
    ventana.style.setProperty('--ci', mob ? (18 * v).toFixed(2) + '% ' + (6 * v).toFixed(2) + '%' : (22 * v).toFixed(2) + '% ' + (20 * v).toFixed(2) + '%');
    ventana.style.setProperty('--cr', (40 * v).toFixed(1) + 'px');
    ventana.style.setProperty('--is', (1 + .3 * v).toFixed(3));
    S.esp.style.setProperty('--p', p.toFixed(4));
    const t = clamp((p - (mob ? .38 : .5)) / .17, 0, 1);
    S.esp.style.setProperty('--t', t.toFixed(3));
    if (espTxt) {
      espTxt.style.setProperty('--t', t.toFixed(3));
      espTxt.classList.toggle('activo', t > .5);
    }
  }

  /* Camino */
  const arbolCam = $('#camino-arbol');
  const ramasCam = arbolCam ? $$('.ramas path', arbolCam) : [];
  const hojasCam = arbolCam ? $$('.hoja', arbolCam) : [];
  const linea = $('#linea');
  const nodos = $$('.nodo');
  const pasosEl = $('#pasos');
  function camino() {
    if (!S.cam) return;
    const r = S.cam.getBoundingClientRect();
    if (fueraDePantalla(r)) return;
    if (pasosEl && linea) {
      const pr = pasosEl.getBoundingClientRect();
      linea.style.setProperty('--lp', clamp((vh * .62 - pr.top) / pr.height, 0, 1).toFixed(4));
    }
    nodos.forEach((n) => {
      if (n.classList.contains('on')) return;
      const nr = n.getBoundingClientRect();
      if (nr.top + nr.height / 2 < vh * .68) n.classList.add('on');
    });
    if (html.classList.contains('pin-camino')) {
      const p = clamp((vh * .7 - r.top) / (r.height * .8), 0, 1);
      ramasCam.forEach((path, i) => {
        path.style.strokeDashoffset = (1 - clamp(p * 2.2 - i * .1, 0, 1)).toFixed(3);
      });
      hojasCam.forEach((h) => {
        const i = +h.style.getPropertyValue('--i') || 0;
        h.classList.toggle('on', p > .12 + i * .065);
      });
    }
  }

  /* Cinta (marquee) */
  const filas = $$('.fila').map((f) => ({ el: f, p: $('.fila__pista', f), dir: +f.dataset.dir || -1, x: 0, w: 0 }));
  const cinta = $('#cinta');
  let vel = 0, skew = 0;
  function medirMarq() {
    filas.forEach((f) => {
      f.w = f.p.firstElementChild.offsetWidth;
      if (f.dir === 1 && f.x === 0) f.x = -f.w / 2;
    });
  }
  if (!reduce && filas.length) html.classList.add('js-marq');
  function marquee(dy) {
    if (reduce || !cinta) return;
    const r = cinta.getBoundingClientRect();
    if (fueraDePantalla(r, 100)) return;
    vel = lerp(vel, Math.abs(dy), .15);
    skew = lerp(skew, clamp(dy * .12, -6, 6), .12);
    const base = .6 + vel * .35;
    filas.forEach((f) => {
      if (!f.w) return;
      f.x += f.dir === -1 ? -base : base;
      if (f.x <= -f.w) f.x += f.w;
      if (f.x >= 0) f.x -= f.w;
      f.p.style.transform = 'translate3d(' + f.x.toFixed(1) + 'px,0,0) skewX(' + (-skew * f.dir * -1).toFixed(2) + 'deg)';
    });
  }

  /* Parallax genérico [data-par] */
  const pars = $$('[data-par]');
  function parallax() {
    if (reduce) return;
    pars.forEach((el) => {
      const host = el.classList.contains('arco') ? el.parentElement : el.parentElement;
      const r = host.getBoundingClientRect();
      if (fueraDePantalla(r, 200)) return;
      const k = +el.dataset.par || 0;
      const off = clamp((r.top + r.height / 2 - vh / 2) * k, -60, 60);
      el.style.setProperty('--py', off.toFixed(1) + 'px');
    });
  }

  /* Navegación activa, puntos y tema del encabezado */
  const cab = $('#cab');
  const nav = $('#nav');
  const navPunto = nav ? $('.nav__punto', nav) : null;
  const puntos = $('#puntos');
  const secIds = ['inicio', 'manifiesto', 'enfoque', 'servicios', 'para-quien', 'espacio', 'camino', 'noe', 'horarios', 'preguntas', 'contacto'];
  const secEls = secIds.map((id) => document.getElementById(id));
  let activoId = '';
  const cur = $('#cursor');
  function navegacion() {
    let act = secIds[0];
    secEls.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.top <= vh * .4 && r.bottom > vh * .4) act = secIds[i];
    });
    if (act !== activoId) {
      activoId = act;
      if (nav) {
        $$('a', nav).forEach((a) => a.removeAttribute('aria-current'));
        const a = $('a[href="#' + act + '"]', nav);
        if (a) {
          a.setAttribute('aria-current', 'true');
          if (navPunto) {
            navPunto.style.transform = 'translateX(' + (a.offsetLeft + a.offsetWidth / 2) + 'px)';
            navPunto.style.opacity = 1;
          }
        } else if (navPunto) navPunto.style.opacity = 0;
      }
      if (puntos) $$('a', puntos).forEach((a) => a.classList.toggle('activo', a.dataset.s === act));
    }
    let osc = false;
    const pin = html.classList.contains('pin');
    const checa = [
      [S.enf, () => (pin ? sm.enf > .35 : true)],
      [S.esp, () => (pin ? sm.esp > .3 : true)],
      [S.hor, () => true], [S.cto, () => true], [S.pie, () => true]
    ];
    checa.forEach(([el, f]) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.top <= 40 && r.bottom >= 40 && f()) osc = true;
    });
    if (cab) cab.classList.toggle('osc', osc);
    if (puntos) puntos.classList.toggle('osc', osc);
    if (cur) cur.classList.toggle('osc', osc);
  }

  /* Orbita del hero (tilt por puntero o deriva) */
  const orbita = $('#orbita');
  const tilt = { x: 0, y: 0 };
  let heroVis = true;
  if (S.inicio && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => { heroVis = es[0].isIntersecting; }).observe(S.inicio);
  }
  function orbitaTilt(now) {
    if (!orbita || !heroVis || reduce) return;
    const tx = fine ? -ptr.sy * 7 : Math.sin(now / 4200) * 5;
    const ty = fine ? ptr.sx * 7 : Math.cos(now / 5300) * 5;
    tilt.x = lerp(tilt.x, tx, .06);
    tilt.y = lerp(tilt.y, ty, .06);
    orbita.style.transform = 'perspective(900px) rotateX(' + tilt.x.toFixed(2) + 'deg) rotateY(' + tilt.y.toFixed(2) + 'deg)';
  }

  /* Medidas y modos pin */
  function medir() {
    vh = innerHeight;
    const pin = html.classList.contains('pin');
    const can = pin && innerWidth >= 900;
    html.classList.toggle('pin-serv', can);
    if (S.serv) S.serv.style.height = '';
    if (can && pista) {
      maxX = Math.max(0, pista.scrollWidth - innerWidth);
      S.serv.style.height = (maxX + innerHeight) + 'px';
    } else if (pista) {
      pista.style.transform = '';
      cards.forEach((c) => { c.style.transform = ''; c.style.removeProperty('--px'); });
    }
    html.classList.toggle('pin-camino', pin && innerWidth >= 960);
    if (!html.classList.contains('pin-camino')) {
      ramasCam.forEach((p) => { p.style.strokeDashoffset = ''; });
      hojasCam.forEach((h) => h.classList.remove('on'));
    }
    medirMarq();
    sincronizaArcos();
  }

  /* ---------- 5 · Tick global ---------- */
  let lastY = window.scrollY;
  let frame = 0;
  const curP = { x: -100, y: -100, tx: -100, ty: -100 };
  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden) return;
    frame++;
    const y = window.scrollY;
    const dy = y - lastY;
    lastY = y;
    // progreso y encabezado
    const doc = html.scrollHeight - vh;
    const bar = $('#progreso');
    if (bar) bar.style.transform = 'scaleX(' + (doc > 0 ? clamp(y / doc, 0, 1) : 0).toFixed(4) + ')';
    if (cab) cab.classList.toggle('compacto', y > 40);
    // puntero suavizado
    ptr.sx = lerp(ptr.sx, ptr.nx, .06);
    ptr.sy = lerp(ptr.sy, ptr.ny, .06);
    if (cur && fine) {
      curP.x = lerp(curP.x, curP.tx, .2);
      curP.y = lerp(curP.y, curP.ty, .2);
      cur.style.transform = 'translate3d(' + curP.x.toFixed(1) + 'px,' + curP.y.toFixed(1) + 'px,0)';
    }
    if (html.classList.contains('pin')) { enfoque(); servicios(); espacio(); }
    camino();
    manifiesto();
    marquee(dy);
    parallax();
    orbitaTilt(now);
    if (dy !== 0 || frame % 6 === 0) { navegacion(); revealGeom(); }
    if (!relojListo && relojWrap && relojWrap.classList.contains('vis')) { relojListo = true; actualizaReloj(); }
    primera = false;
  }

  let dirtyResize = false;
  window.addEventListener('resize', () => {
    if (dirtyResize) return;
    dirtyResize = true;
    requestAnimationFrame(() => { dirtyResize = false; medir(); revealGeom(); });
  });
  window.addEventListener('scroll', () => { requestAnimationFrame(revealGeom); }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    ptr.x = e.clientX; ptr.y = e.clientY;
    ptr.nx = (e.clientX / innerWidth - .5) * 2;
    ptr.ny = (e.clientY / innerHeight - .5) * 2;
    curP.tx = e.clientX; curP.ty = e.clientY;
    if (cur) cur.classList.add('on');
  }, { passive: true });

  /* ---------- 6 · Canvas: tinta y red ---------- */
  function animCanvas(cv, setup) {
    if (!cv) return null;
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    let W = 0, H = 0, visible = true, run = false;
    const api = setup(ctx);
    function dibuja(now) { api.frame(ctx, now, W, H, DPR, cv); }
    function loop(now) {
      if (!run) return;
      dibuja(now);
      requestAnimationFrame(loop);
    }
    function start() {
      if (run || reduce || !visible || document.hidden || !W) return;
      run = true;
      requestAnimationFrame(loop);
    }
    function size() {
      const w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) { W = 0; return; }
      cv.width = Math.round(w * DPR);
      cv.height = Math.round(h * DPR);
      W = cv.width; H = cv.height;
      if (api.resize) api.resize(W, H, DPR);
      if (reduce) dibuja(3000); else start();
    }
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(cv.parentElement || cv);
    else window.addEventListener('resize', size);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => {
        visible = es[0].isIntersecting;
        if (visible) start(); else run = false;
      }, { rootMargin: '100px' }).observe(cv);
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) run = false; else start(); });
    size();
    return api;
  }

  function initTinta(cv, opt) {
    const modo = (opt && opt.modo) || 'claro';
    const n = (opt && opt.n) || 9;
    const cols = modo === 'claro'
      ? ['169,139,219', '77,184,164', '242,138,160', '91,147,230', '244,182,97', '126,107,208', '134,205,127']
      : ['141,184,240', '169,139,219', '77,184,164', '242,166,90', '91,147,230'];
    const alfa = modo === 'claro' ? ((opt && opt.alfa) || .42) : .24;
    const orbs = Array.from({ length: n }, (_, i) => ({
      bx: .06 + Math.random() * .38, by: .12 + Math.random() * .76,
      r: .1 + Math.random() * .13, ax: .03 + Math.random() * .06, ay: .03 + Math.random() * .06,
      px: 14 + Math.random() * 16, py: 16 + Math.random() * 14, ph: Math.random() * 6.28, c: cols[i % cols.length]
    }));
    return animCanvas(cv, () => ({
      frame(ctx, now, W, H, dpr) {
        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = modo === 'oscuro' ? 'lighter' : 'source-over';
        const t = now / 1000;
        const eje = W / 2 + ptr.sx * 20 * dpr;
        orbs.forEach((o) => {
          const x = (o.bx + o.ax * Math.sin(t * 6.2832 / o.px + o.ph)) * W;
          const y = (o.by + o.ay * Math.cos(t * 6.2832 / o.py + o.ph)) * H;
          const r = o.r * Math.min(W, H) * (1 + .12 * Math.sin(t * 6.2832 / (o.px * .7) + o.ph));
          [x, 2 * eje - x].forEach((xx) => {
            const g = ctx.createRadialGradient(xx, y, 0, xx, y, r);
            g.addColorStop(0, 'rgba(' + o.c + ',' + alfa + ')');
            g.addColorStop(1, 'rgba(' + o.c + ',0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(xx, y, r, 0, 6.2832);
            ctx.fill();
          });
        });
        ctx.globalCompositeOperation = 'source-over';
      }
    }));
  }

  function initRed(cv) {
    const palabrasRed = ['infancia', 'sueños', 'silencio', 'deseo', 'vínculos', 'memoria', 'miedo', 'palabra', 'familia', 'origen', 'duelo', 'futuro'];
    let nodos2 = [];
    const flot = [];
    let ultima = 0, pi = 0;
    return animCanvas(cv, () => ({
      resize(W, H, dpr) {
        const cant = innerWidth < 720 ? 28 : 60;
        nodos2 = Array.from({ length: cant }, () => ({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - .5) * .35 * dpr, vy: (Math.random() - .5) * .35 * dpr
        }));
      },
      frame(ctx, now, W, H, dpr, c) {
        ctx.clearRect(0, 0, W, H);
        const rect = c.getBoundingClientRect();
        const px = (ptr.x - rect.left) * dpr, py = (ptr.y - rect.top) * dpr;
        const lim = 120 * dpr;
        nodos2.forEach((a) => {
          a.x += a.vx; a.y += a.vy;
          if (a.x < 0 || a.x > W) a.vx *= -1;
          if (a.y < 0 || a.y > H) a.vy *= -1;
          const dx = px - a.x, dy = py - a.y, d = Math.hypot(dx, dy);
          if (fine && d < 180 * dpr && d > 1) { a.x += dx / d * .35 * dpr; a.y += dy / d * .35 * dpr; }
        });
        ctx.lineWidth = Math.max(1, dpr * .8);
        for (let i = 0; i < nodos2.length; i++) {
          const a = nodos2[i];
          for (let j = i + 1; j < nodos2.length; j++) {
            const b = nodos2[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < lim) {
              ctx.strokeStyle = 'rgba(31,85,192,' + ((1 - d / lim) * .3).toFixed(3) + ')';
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
          }
          const dp = Math.hypot(a.x - px, a.y - py);
          if (fine && dp < 150 * dpr) {
            ctx.strokeStyle = 'rgba(31,85,192,' + ((1 - dp / (150 * dpr)) * .5).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(px, py); ctx.stroke();
          }
          ctx.fillStyle = 'rgba(31,85,192,.45)';
          ctx.beginPath(); ctx.arc(a.x, a.y, 1.6 * dpr, 0, 6.2832); ctx.fill();
        }
        if (now - ultima > 2400 && nodos2.length) {
          ultima = now;
          flot.push({ t: now, n: nodos2[Math.floor(Math.random() * nodos2.length)], w: palabrasRed[pi++ % palabrasRed.length] });
          if (flot.length > 5) flot.shift();
        }
        ctx.font = 'italic ' + Math.round(15 * dpr) + 'px Fraunces, Georgia, serif';
        flot.forEach((f) => {
          const age = now - f.t;
          if (age > 2800) return;
          ctx.fillStyle = 'rgba(31,85,192,' + (.55 * Math.sin(Math.PI * age / 2800)).toFixed(3) + ')';
          ctx.fillText(f.w, f.n.x + 8 * dpr, f.n.y - 8 * dpr);
        });
        if (reduce && !flot.length) {
          ctx.fillStyle = 'rgba(31,85,192,.45)';
          ctx.fillText('palabra', W * .5, H * .5);
        }
      }
    }));
  }

  initTinta($('#cv-tinta'), { modo: 'claro', n: 9 });
  initRed($('#cv-red'));
  initTinta($('#cv-orbita'), { modo: 'claro', n: 5, alfa: .5 });
  initTinta($('#cv-enf'), { modo: 'oscuro', n: 7 });
  initTinta($('#cv-cto'), { modo: 'oscuro', n: 8 });

  /* ---------- 7 · Horario vivo y reloj ---------- */
  function ahoraMX() {
    try {
      const f = new Intl.DateTimeFormat('en-US', { timeZone: ZONA, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
      const p = {};
      f.formatToParts(new Date()).forEach((x) => { p[x.type] = x.value; });
      const mapa = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      const hh = (+p.hour) % 24, mm = +p.minute;
      return { dia: mapa[p.weekday], hh, mm, h: hh + mm / 60 };
    } catch (e) {
      const d = new Date();
      return { dia: d.getDay(), hh: d.getHours(), mm: d.getMinutes(), h: d.getHours() + d.getMinutes() / 60 };
    }
  }
  const turno = (d) => (d >= 1 && d <= 5 ? { ini: 17, fin: 22 } : d === 6 ? { ini: 9, fin: 16 } : null);
  const fmt = (h) => ((h % 12) || 12) + ':00 ' + (h >= 12 ? 'pm' : 'am');
  function textoEstado(a) {
    const t = turno(a.dia);
    if (t && a.h >= t.ini && a.h < t.fin) return 'Atendiendo ahora · hasta las ' + fmt(t.fin);
    if (t && a.h < t.ini) return 'Hoy atiende de ' + fmt(t.ini) + ' a ' + fmt(t.fin);
    for (let k = 1; k <= 7; k++) {
      const d = (a.dia + k) % 7;
      const tt = turno(d);
      if (tt) return 'Próxima atención: ' + (k === 1 ? 'mañana' : DIAS[d]) + ' ' + fmt(tt.ini);
    }
    return '';
  }
  function actualizaEstado() {
    const txt = textoEstado(ahoraMX());
    if (!txt) return;
    $$('[data-estado]').forEach((el) => { el.textContent = txt; });
  }
  actualizaEstado();
  setInterval(actualizaEstado, 60000);

  const aguja = $('#aguja');
  const relojWrap = $('.hor__reloj');
  let relojListo = false;
  function actualizaReloj() {
    if (!aguja) return;
    const a = ahoraMX();
    const deg = a.h / 24 * 360;
    aguja.classList.add('on');
    aguja.style.transform = 'rotate(' + deg.toFixed(2) + 'deg)';
    const h = $('#reloj-h'), d = $('#reloj-d');
    if (h) h.textContent = ((a.hh % 12) || 12) + ':' + String(a.mm).padStart(2, '0') + ' ' + (a.hh >= 12 ? 'pm' : 'am');
    if (d) d.textContent = DIAS[a.dia];
  }
  if (aguja) {
    aguja.style.transform = 'rotate(0deg)';
    setInterval(() => { if (relojListo) actualizaReloj(); }, 30000);
  }

  /* ---------- 8 · Hoja que cae en el hero ---------- */
  (function hojasCae() {
    const box = $('#hojas-cae');
    if (!box || reduce) return;
    setInterval(() => {
      if (!heroVis || document.hidden || box.children.length >= 6) return;
      const s = document.createElement('span');
      s.className = 'hc';
      s.style.setProperty('--c', PALETA_HOJAS[Math.floor(Math.random() * PALETA_HOJAS.length)]);
      s.style.setProperty('--dx', (Math.random() * 60 - 30).toFixed(0) + 'px');
      s.style.left = (38 + Math.random() * 24).toFixed(0) + '%';
      s.addEventListener('animationend', () => s.remove());
      box.appendChild(s);
    }, 3500);
  })();

  /* ---------- 9 · Tilt y cursor ---------- */
  if (fine && !reduce) {
    $$('[data-tilt]').forEach((el) => {
      const amp = +el.dataset.tilt || 8;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transform = 'perspective(900px) rotateX(' + ((.5 - y) * amp * 2).toFixed(2) + 'deg) rotateY(' + ((x - .5) * amp * 2).toFixed(2) + 'deg)';
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    document.addEventListener('pointerover', (e) => {
      if (!cur) return;
      const t = e.target.closest ? e.target.closest('[data-cursor]') : null;
      const l = e.target.closest ? e.target.closest('a,button,summary,label') : null;
      cur.classList.toggle('ver', !!t);
      cur.classList.toggle('enl', !!l && !t);
    });
  }

  /* ---------- 10 · Arcos, FAQ y menú ---------- */
  const arcos = $$('.arco');
  function activarArco(a, toggle) {
    const estaba = a.classList.contains('activo');
    arcos.forEach((x) => {
      const on = x === a && (!toggle || !estaba);
      x.classList.toggle('activo', on);
      const b = $('.arco__btn', x);
      if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    sincronizaArcos();
  }
  function sincronizaArcos() {
    arcos.forEach((x) => {
      const c = $('.arco__cont', x);
      if (c) c.inert = !x.classList.contains('activo') && innerWidth < 960;
    });
  }
  arcos.forEach((a) => {
    const b = $('.arco__btn', a);
    if (b) b.addEventListener('click', () => activarArco(a, innerWidth < 960));
    a.addEventListener('mouseenter', () => { if (innerWidth >= 960 && fine) activarArco(a, false); });
    a.addEventListener('focusin', () => { if (innerWidth >= 960 && !a.classList.contains('activo')) activarArco(a, false); });
  });

  $$('.faq').forEach((d) => {
    const s = $('summary', d);
    if (!s) return;
    s.addEventListener('click', (e) => {
      e.preventDefault();
      if (d.open) {
        if (d.classList.contains('cerrando')) return;
        d.classList.add('cerrando');
        setTimeout(() => { d.open = false; d.classList.remove('cerrando'); }, reduce ? 0 : 500);
      } else {
        d.classList.add('pre');
        d.open = true;
        void d.offsetHeight;
        requestAnimationFrame(() => requestAnimationFrame(() => d.classList.remove('pre')));
      }
    });
  });

  const burger = $('#burger');
  const menu = $('#menu');
  function menuEstado(abrir) {
    if (!burger || !menu) return;
    menu.classList.toggle('abierto', abrir);
    menu.setAttribute('aria-hidden', abrir ? 'false' : 'true');
    burger.setAttribute('aria-expanded', abrir ? 'true' : 'false');
    burger.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
    html.classList.toggle('menu-abierto', abrir);
  }
  if (burger && menu) {
    burger.addEventListener('click', () => menuEstado(burger.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => menuEstado(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menuEstado(false); });
    window.addEventListener('resize', () => { if (innerWidth >= 960) menuEstado(false); });
  }

  const arriba = $('#arriba');
  if (arriba) arriba.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  const anio = $('#anio');
  if (anio) anio.textContent = new Date().getFullYear();

  /* ---------- 11 · Formulario → WhatsApp ---------- */
  const form = $('#form');
  if (form) {
    const msgEl = $('#form-msg');
    const nombreIn = $('#f-nombre');
    const errEl = $('#e-nombre');
    const campoNombre = nombreIn.closest('.campo');
    nombreIn.addEventListener('input', () => { campoNombre.classList.remove('inv'); errEl.textContent = ''; msgEl.textContent = ''; });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      msgEl.className = 'form__msg';
      if (!WHATSAPP_NUMERO) { msgEl.textContent = 'Pronto habilitaremos el contacto.'; return; }
      const nombre = nombreIn.value.trim();
      if (nombre.length < 2) {
        campoNombre.classList.add('inv');
        errEl.textContent = 'Escribe tu nombre para poder saludarte.';
        msgEl.textContent = 'Revisa el campo marcado.';
        nombreIn.focus();
        return;
      }
      const para = form.elements.para.value;
      const serv = form.elements.servicio.value;
      const modal = form.elements.modalidad.value;
      const extra = form.elements.mensaje.value.trim();
      let msg = 'Hola Noé, soy ' + nombre + '. Me gustaría agendar una consulta' + (serv ? ' de ' + serv : '') + ' para ' + para + ', modalidad ' + modal + '.';
      if (extra) msg += ' ' + extra;
      const a = document.createElement('a');
      a.href = waUrl(msg);
      a.target = '_blank';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      msgEl.textContent = 'Listo: se abrió WhatsApp con tu mensaje.';
      msgEl.classList.add('ok');
    });
    const btn = $('#f-enviar');
    if (!WHATSAPP_NUMERO && btn) btn.hidden = true;
  }
  // Ola al clic en botones primarios
  document.addEventListener('click', (e) => {
    const b = e.target.closest ? e.target.closest('.btn--prim') : null;
    if (!b || reduce) return;
    const r = b.getBoundingClientRect();
    const d = Math.max(r.width, r.height);
    const o = document.createElement('span');
    o.className = 'onda';
    o.style.width = o.style.height = d + 'px';
    o.style.left = (e.clientX - r.left - d / 2) + 'px';
    o.style.top = (e.clientY - r.top - d / 2) + 'px';
    b.appendChild(o);
    setTimeout(() => o.remove(), 800);
  });

  /* ---------- 12 · WhatsApp flotante y arranque ---------- */
  const wa = $('#wa');
  if (wa && WHATSAPP_NUMERO) {
    setTimeout(() => wa.classList.add('etq'), 4000);
    setTimeout(() => wa.classList.remove('etq'), 10000);
  }

  medir();
  requestAnimationFrame(tick);
  navegacion();
  revealGeom();
  window.addEventListener('load', () => { medir(); revealGeom(); setTimeout(revealGeom, 2000); });
  setTimeout(() => { medir(); revealGeom(); }, 2000);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { medir(); });
})();
