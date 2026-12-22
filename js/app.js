// Orbitales atómicos · estado, interfaz, visor, exportación y enlace reproducible.
'use strict';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const Q = new URLSearchParams(location.search);
const MOVIL = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
// Móvil en una columna: el visor deja pasar el desplazamiento vertical de la página (un dedo gira solo a los lados; dos dedos inclinan y acercan)
const COLUMNA = matchMedia('(pointer: coarse) and (max-width: 760px)');
const enColumna = () => COLUMNA.matches && !document.body.classList.contains('proy');
const MOV_RED = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Estado (todo lo que distingue una vista de otra viaja en el enlace) ──
const DEF = { vista: 'orbital', nivel: 'bach', n: 3, l: 2, k: 4, Z: 1, rep: 'iso', p: 90, exp: 0, fase: true, ejes: true, nodos: false, fondo: 'oscuro', corte: 'no', plano: 'xz', cs: '', curvas: true, yaw: 0.62, pitch: 0.26, zoom: 1, el: 26, sub: '3d', ka: 4, zef: 'slater', esc: 'orb', acum: false,
    // modo Híbridos
    paso: 'mezcla', hel: 2, ha: 25, ht: 'sp2', mol: 'CH4', hv: 'forma', hsep: true, hang: true, hpsin: true, hfase: false, hsig: true, hpi: true, hpl: true, uno: -1 };
const S = Object.assign({}, DEF);
const HIB_CLAVES = ['paso', 'hel', 'ha', 'ht', 'mol', 'hv', 'hsep', 'hang', 'hpsin', 'hfase', 'hsig', 'hpi', 'hpl', 'uno'];
const OPC = { paso: HIB_PASOS, ht: Object.keys(HIB_TIPOS), mol: HIB_MOLS, hv: ['forma', 'orb'], vista: ['orbital', 'atomo', 'hib'], nivel: ['bach', 'uni'], rep: ['iso', 'dens', 'puntos'], fondo: ['oscuro', 'blanco'], corte: ['no', 'mitad', 'cuna'], plano: ['xy', 'xz', 'yz'], zef: ['slater', 'cr'], esc: ['orb', 'atomo', 'h'] };
function leeURL() {
    for (const k in DEF) {
        if (!Q.has(k)) continue; const v = Q.get(k), d = DEF[k];
        if (typeof d === 'boolean') S[k] = v === '1';
        else if (typeof d === 'number') { const x = parseFloat(v); if (isFinite(x)) S[k] = x; }
        else if (k === 'el') { const i = ELEM.findIndex(e => e[0].toLowerCase() === v.toLowerCase()); if (i >= 0) S.el = i + 1; }
        else if (OPC[k] ? OPC[k].includes(v) : true) S[k] = v;
    }
    if (Q.has('hel')) { const i = HIB_EL.findIndex(e => e.toLowerCase() === Q.get('hel').toLowerCase()); if (i >= 0) S.hel = i; }
    if (Q.has('mol')) { const m = Q.get('mol'), i = HIB_MOLS.findIndex(x => x.toLowerCase() === m.toLowerCase()); if (i >= 0) S.mol = HIB_MOLS[i]; else if (/^[A-Za-z0-9]{2,8}$/.test(m)) hibRaro = m.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]); }
    if (S.vista === 'hib' && !Q.has('p')) S.p = HIB_P0[S.paso] || 90;
    if (S.vista === 'hib' && !Q.has('yaw') && !Q.has('pitch')) { const [y, pp] = hibCamara(S.paso, S.ht, S.mol); S.yaw = y; S.pitch = pp; }
    if (Q.has('el') && isNaN(+Q.get('el'))) { const i = ELEM.findIndex(e => e[0].toLowerCase() === Q.get('el').toLowerCase()); S.el = i >= 0 ? i + 1 : DEF.el; }
}
function sanea() {
    const ent = (v, a, b) => Math.min(b, Math.max(a, Math.round(v)));
    S.n = ent(S.n, 1, 6); S.l = ent(S.l, 0, Math.min(S.n - 1, 3)); S.k = ent(S.k, S.l ? -1 : 0, 2 * S.l); S.Z = ent(S.Z, 1, 10);
    S.p = ent(S.p, 10, 99); S.exp = ent(S.exp, -10, 10); S.el = ent(S.el, 1, 36);
    const c = configuracion(S.el); if (!LLENADO.includes(S.sub) || !c[S.sub]) S.sub = LLENADO.filter(s => c[s]).pop();
    { const la = LETRA_L.indexOf(S.sub[1]); S.ka = ent(S.ka, la ? -1 : 0, 2 * la); }
    S.hel = ent(S.hel, 0, HIB_EL.length - 1); S.ha = Math.min(50, Math.max(0, +S.ha || 0)); S.uno = ent(S.uno, -1, 3);
    S.pitch = Math.min(1.45, Math.max(-1.45, S.pitch)); S.zoom = Math.min(8, Math.max(0.35, S.zoom));
    if (!motor.webgl || (S.vista === 'hib' && !motor.hib)) S.rep = 'puntos';
    if (!/^[pn]{2}$/.test(S.cs)) S.cs = '';
    if (S.corte !== 'no' && !S.cs) fijaCorte();
}
function parametros() {
    const P = new URLSearchParams();
    const solo = S.vista === 'atomo' ? ['n', 'l', 'k', 'Z'].concat(HIB_CLAVES) : S.vista === 'hib' ? ['n', 'l', 'k', 'Z', 'el', 'sub', 'ka', 'zef', 'esc', 'nodos', 'curvas'] : ['el', 'sub', 'ka', 'zef', 'esc'].concat(HIB_CLAVES);
    for (const k in DEF) {
        if (solo.includes(k) || S[k] === DEF[k]) continue; if (k === 'cs' && S.corte === 'no') continue;
        const v = S[k]; P.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : typeof v === 'number' ? (k === 'hel' ? HIB_EL[v] : String(+v.toFixed(3))) : k === 'el' ? ELEM[v - 1][0] : v);
    }
    if (S.vista === 'atomo') P.set('el', ELEM[S.el - 1][0]);
    if (LANG !== 'es') P.set('lang', LANG);
    ['webgl', 'fps', 'desde'].forEach(k => { if (Q.has(k)) P.set(k, Q.get(k)); });
    return P.toString();
}
const enlace = () => location.origin + location.pathname + (parametros() ? '?' + parametros() : '');
let tHist = 0;
function guardaURL() { clearTimeout(tHist); tHist = setTimeout(() => { try { history.replaceState(null, '', location.pathname + (parametros() ? '?' + parametros() : '')); } catch (e) { } }, 350); }

// Orbital que se está viendo
function orb() {
    if (S.vista === 'atomo') { const n = +S.sub[0], l = LETRA_L.indexOf(S.sub[1]); return { n, l, k: l ? Math.min(S.ka, 2 * l) : 0, Z: zef(S.el, S.sub, S.zef), nu: nuSTO(n, S.zef) }; }
    return { n: S.n, l: S.l, k: S.k, Z: S.Z, nu: 0 };
}
const radioAtomo = () => RADIO_PM[S.el - 1] / A0_PM;
// Radio que encierra el 90 % del subnivel más extenso: lo que abarca el visor en la escala «Átomo»
const radioExterno = () => Math.max(radioAtomo(), ...distribucionAtomo(S.el, S.zef).capas.map(q => radial(q).cuantil(0.9) / q.z));
// Mayor distancia a la que |ψ| alcanza el isovalor (Z = 1): acota el recorrido de los rayos
function radioIso(o, iso) { const rad = radial(o), q = 2 / (o.nu || o.n), am = Math.sqrt(angMax(o.l, o.k)); for (let r = rad.rMax; r > 0; r -= rad.rMax / 1500) { const rho = q * r; if (Math.abs(radU(o, rho)) * Math.pow(rho, o.l) * am >= iso) return r + rad.rMax / 1500; } return rad.rMax; }
// Semialtura del visor (a0) y radio de trabajo
function encuadre() {
    const o = orb(), M = medidas(o), Rb = M.R / o.Z; let v = Rb * 0.92;
    if (S.vista === 'atomo') { if (S.esc === 'atomo') v = radioExterno() * 1.2; else if (S.esc === 'h') v = medidas({ n: o.n, l: o.l, k: o.k, nu: 0 }).R * 0.92; }
    return { o, M, Rb, view: v / S.zoom };
}
// Corte: el plano elegido y, en la cuña, un segundo plano perpendicular. Se quita la parte que mira a la cámara.
const EJE = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, PLANO = { xy: ['z', 'y'], xz: ['y', 'x'], yz: ['x', 'z'] };
function fijaCorte() { const B = baseCamara(S.yaw, S.pitch); S.cs = PLANO[S.plano].map(e => { const a = EJE[e]; return -(a[0] * B.F[0] + a[1] * B.F[1] + a[2] * B.F[2]) >= 0 ? 'p' : 'n'; }).join(''); }
function normalesCorte() { const [e1, e2] = PLANO[S.plano], sg = (i) => S.cs[i] === 'n' ? -1 : 1, n1 = EJE[e1].map(v => v * sg(0)); return [n1, S.corte === 'cuna' ? EJE[e2].map(v => v * sg(1)) : n1]; }

// ── Lienzo y motor ──
let cv = $('#cv'); const vis = $('#vis'), ovs = $('#ovs');
let motor = Q.get('webgl') === '0' ? null : crearMotor(cv);
if (!motor) {
    // Si el lienzo ya tiene un contexto WebGL2 (falló un shader), no admite uno 2D: se sustituye por otro igual
    if (!cv.getContext('2d')) { const c2 = cv.cloneNode(false); cv.replaceWith(c2); cv = c2; }
    motor = crearMotor2D(cv); S.rep = 'puntos';
}
const V = { w: 600, h: 600 };
const T = { fRap: 0.55, msRap: 0, msFino: 0, escFino: 1, tInter: 0, necesita: 'fino', pend: false, arrastrado: false, hoverR: null };
function escalaFina() { const dpr = window.devicePixelRatio || 1; let e = Math.min(2, dpr < 1.5 ? 1.5 : dpr); const tope = MOVIL ? 1.5e6 : 2.8e6; return Math.max(0.5, Math.min(e, Math.sqrt(tope / (V.w * V.h)))) * (T.limFino || 1); }
function tam(esc) { const w = Math.max(2, Math.round(V.w * esc)), h = Math.max(2, Math.round(V.h * esc)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return esc; }
function uniformes() {
    const E = encuadre(), B = baseCamara(S.yaw, S.pitch), [n1, n2] = normalesCorte(), o = E.o;
    // «todos» en isosuperficie: se superponen las isosuperficies de las 2l+1 orientaciones, cada una con su isovalor
    const union = o.k < 0 && S.rep === 'iso', Ms = union ? ORB[o.l].map((_, k) => medidas(Object.assign({}, o, { k }))) : null, M0 = union ? Ms[0] : E.M;
    const isoU = M0.iso(S.p / 100), Rm = S.rep === 'iso' && S.corte === 'no' && !union ? Math.min(E.Rb, radioIso(o, isoU) / o.Z * 1.03) : E.Rb;
    const isoK = union ? [0, 1, 2, 3, 4, 5, 6].map(k => Ms[k] ? isoU / Ms[k].iso(S.p / 100) : 1) : null;
    return { E, B, u: { R: B.R, U: B.U, F: B.F, view: E.view, Rb: Rm, iso: isoU, ref: M0.iso(0.8), mx: M0.mx, isoK, Z: o.Z, nu: o.nu, n: o.n, l: o.l, k: union ? 0 : o.k, modo: S.rep === 'dens' ? 1 : 0, fase: S.fase && !(o.k < 0 && S.rep === 'dens'), claro: S.fondo === 'blanco', cut: S.corte !== 'no', cutN: n1, cutN2: n2, cur: S.curvas, exp: Math.pow(2, S.exp / 5) } };
}
const esHib = () => S.vista === 'hib';
const repActual = () => esHib() && S.paso === 'molecula' && S.hv === 'forma' ? 'iso' : S.rep;
function uniformesHib() {
    const esc = hibEscenaActual(), B = baseCamara(S.yaw, S.pitch), [n1, n2] = normalesCorte(), o0 = esc.orbs[0];
    return { esc, B, u: { R: B.R, U: B.U, F: B.F, view: esc.view / S.zoom, Rb: esc.Rb, cut: S.corte !== 'no' && repActual() !== 'puntos', cutN: n1, cutN2: n2, fase: true, claro: S.fondo === 'blanco',
        orbs: esc.orbs, atomos: esc.atomos, enlaces: esc.enlaces, modo: repActual() === 'dens' ? 1 : 0, exp: Math.pow(2, S.exp / 5), ref: o0 ? o0.ref : 1, mx: o0 ? o0.mx : 1 } };
}
function pintaVolumen(fino, escFija) {
    if (esHib()) return pintaHib(fino, escFija);
    const { u } = uniformes(), t0 = performance.now();
    u.ns = escFija ? 420 : fino ? (u.n >= 5 ? 360 : 300) : 110;
    tam(escFija || (fino ? (T.escFino = escalaFina()) : Math.max(0.3, T.escFino * T.fRap)));
    motor.pintaVolumen(u); motor.espera();
    const ms = performance.now() - t0;
    if (escFija) return;
    if (fino) { T.msFino = ms; if (ms > 450 && (T.limFino || 1) > 0.5) T.limFino = (T.limFino || 1) * 0.8; }
    else { T.msRap = ms; if (ms > 30) T.fRap = Math.max(0.28, T.fRap * 0.85); else if (ms < 11) T.fRap = Math.min(0.8, T.fRap * 1.08); }
}
function pintaHib(fino, escFija) {
    if (!escFija && S.paso === 'mezcla') hibPintaMinis();
    const { u } = uniformesHib(), t0 = performance.now();
    u.ns = escFija ? 400 : fino ? 300 : 120;
    tam(escFija || (fino ? (T.escFino = escalaFina()) : Math.max(0.3, T.escFino * T.fRap)));
    motor.pintaHibridos(u); motor.espera();
    const ms = performance.now() - t0;
    if (escFija) return;
    if (fino) { T.msFino = ms; if (ms > 450 && (T.limFino || 1) > 0.5) T.limFino = (T.limFino || 1) * 0.8; }
    else { T.msRap = ms; if (ms > 30) T.fRap = Math.max(0.28, T.fRap * 0.85); else if (ms < 11) T.fRap = Math.min(0.8, T.fRap * 1.08); }
}
// Nube de puntos: memoria circular en la GPU. Cada punto nuevo se sortea en ese instante con |ψ|².
const PT = { cap: 0, cab: 0, n: 0, total: 0, firma: '', t0: 0, tAnt: 0, resto: 0, tmp: new Float32Array(5 * 8192), p: [0, 0, 0, 0] };
const VIDA = 7;
function capacidad() { if (!motor.webgl) return S.acum ? 14000 : 5000; return S.acum ? (MOVIL ? 120000 : 320000) : (MOVIL ? 26000 : 72000); }
function sorteaLote(o, cuantos, t, repartidos) {
    const d = PT.tmp, p = PT.p, os = o.k < 0 ? ORB[o.l].map((_, k) => Object.assign({}, o, { k })) : null;   // «todos»: cada punto, de una orientación al azar
    for (let i = 0; i < cuantos; i++) { sorteoOrbital(os ? os[Math.floor(Math.random() * os.length)] : o, Math.random, p); const j = i * 5; d[j] = p[0] / o.Z; d[j + 1] = p[1] / o.Z; d[j + 2] = p[2] / o.Z; d[j + 3] = repartidos ? t - Math.random() * VIDA : t; d[j + 4] = p[3]; }
}
function escribe(cuantos) {   // escribe PT.tmp en la memoria circular, a partir de la cabeza
    let hecho = 0;
    while (hecho < cuantos) { const k = Math.min(cuantos - hecho, PT.cap - PT.cab); motor.ptsEscribe(PT.cab, PT.tmp.subarray(hecho * 5, (hecho + k) * 5)); PT.cab = (PT.cab + k) % PT.cap; hecho += k; }
    PT.n = Math.min(PT.cap, PT.n + cuantos); PT.total += cuantos;
}
function sorteaLoteHib(os, cuantos, t, repartidos) {
    const d = PT.tmp, p = PT.p;
    for (let i = 0; i < cuantos; i++) { const k = Math.floor(Math.random() * os.length); hibSorteo(os[k], Math.random, p); const j = i * 5; d[j] = p[0]; d[j + 1] = p[1]; d[j + 2] = p[2]; d[j + 3] = repartidos ? t - Math.random() * VIDA : t; d[j + 4] = p[3] * (k + 1); }
}
function pintaPuntos(ahora) {
    const hib = esHib(), { u, E } = hib ? uniformesHib() : uniformes(), o = hib ? null : E.o, cap = capacidad(), os = hib ? u.orbs : null;
    const firma = (hib ? 'hib_' + hibClave() : claveOrb(o) + '_' + o.k + '_' + o.Z) + '_' + S.acum + '_' + cap;
    const lote = (k, t, rep) => hib ? (os.length ? sorteaLoteHib(os, k, t, rep) : null) : sorteaLote(o, k, t, rep);
    if (hib) u.paleta = os.map(q => [q.col, q.colN]);
    if (!S.acum && ahora - PT.tAnt > 1500) PT.firma = '';   // al volver a la vista o a la pestaña, la nube se sortea entera de nuevo
    if (PT.firma !== firma) {
        PT.firma = firma; PT.cap = cap; PT.cab = 0; PT.n = 0; PT.total = 0; PT.t0 = ahora; PT.tAnt = ahora; PT.resto = 0; motor.ptsReserva(cap);
        if (!S.acum && (!hib || os.length)) { let q = cap; while (q > 0) { const k = Math.min(q, 8192); lote(k, 0, true); escribe(k); q -= k; } PT.total = 0; }
    }
    const t = (ahora - PT.t0) / 1000, dt = Math.min(0.1, Math.max(0, (ahora - PT.tAnt) / 1000)); PT.tAnt = ahora;
    const quieto = MOV_RED && !S.acum;
    if (!quieto && !(S.acum && PT.n >= PT.cap)) {
        const ritmo = S.acum ? (motor.webgl ? (MOVIL ? 2500 : 6000) : 600) : PT.cap / VIDA;
        PT.resto += ritmo * dt; let k = Math.min(8192, Math.floor(PT.resto)); PT.resto -= k;
        if (S.acum) k = Math.min(k, PT.cap - PT.n);
        if (k > 0 && (!hib || os.length)) { lote(k, t, false); escribe(k); }
    }
    const esc = tam(Math.min(2, window.devicePixelRatio || 1));
    Object.assign(u, { tiempo: t, vida: VIDA, acum: S.acum || quieto, cuantos: S.acum ? PT.n : PT.cap, px: (document.body.classList.contains('proy') ? 3.0 : 2.15) * esc * Math.min(1.6, Math.max(0.8, Math.min(V.w, V.h) / 600)) * (motor.webgl ? 1 : 1.5) });
    motor.pintaPuntos(u);
    if (S.acum) { const el = $('#v-pts'), txt = (PT.n >= PT.cap ? tr('{n} posiciones (máximo)', { n: miles(PT.n) }) : tr('{n} posiciones', { n: miles(PT.n) })); if (el.textContent !== txt) { el.textContent = txt; if ((PT.n & 0x3ff) < 120 || PT.n >= PT.cap) dibujaOverlay(); } }
}
function pide(tipo) { if (tipo) { T.necesita = tipo; if (tipo === 'rapido') T.tInter = performance.now(); } if (!T.pend) { T.pend = true; requestAnimationFrame(cuadro); } }
function cuadro(ahora) {
    T.pend = false;
    if (repActual() === 'puntos') { pintaPuntos(ahora); diag(); pide(); return; }
    const siempreFino = T.msFino > 0 && T.msFino < 20;
    if (T.necesita === 'rapido' && !siempreFino) { pintaVolumen(false); T.necesita = 'espera'; pide(); }
    else if (T.necesita === 'espera') { if (performance.now() - T.tInter > 170) { pintaVolumen(true); T.necesita = null; } else pide(); }
    else if (T.necesita) { pintaVolumen(true); T.necesita = null; }
    diag();
}
// La vista cambia: primero una imagen rápida, y la definitiva al soltar
function cambiaVista() { dibujaOverlay(); guardaURL(); pide('rapido'); }
function diag() { if (!Q.has('fps')) return; const f = $('#fps'); f.hidden = false; f.textContent = `${cv.width}×${cv.height} px\nrápido ${T.msRap.toFixed(1)} ms (×${T.fRap.toFixed(2)})\nfino ${T.msFino.toFixed(1)} ms (×${T.escFino.toFixed(2)})\n${motor.webgl ? 'WebGL2' : 'lienzo 2D'} · puntos ${PT.n}`; }

// ── Capa de rótulos (SVG): ejes, escala, título, nodos y radios ──
const nombreSVG = (o) => o.n + LETRA_L[o.l] + (ORB[o.l][o.k].sub ? `<tspan dy="0.3em" font-size="72%">${ORB[o.l][o.k].sub}</tspan><tspan dy="-0.3em">\u200b</tspan>` : '');
const pmTxt = (a0) => { const pm = a0 * A0_PM; return (pm >= 100 ? coma(pm, 0) : cifras(pm, 3)) + ' pm'; };
function overlaySVG(exporta) {
    if (esHib()) return hibOverlay(exporta);
    const E = encuadre(), o = E.o, B = baseCamara(S.yaw, S.pitch), w = V.w, h = V.h, sc = Math.min(w, h) / 2 / E.view, cx = w / 2, cy = h / 2;
    const claro = S.fondo === 'blanco', tinta = claro ? '#34424e' : '#c9d6e2', fuerte = claro ? '#14212d' : '#ffffff', proy = document.body.classList.contains('proy') && !exporta;
    const fs = proy ? 22 : Math.min(w, h) < 380 ? 14 : 15.5, F = 'Inter,Segoe UI,system-ui,-apple-system,Roboto,Helvetica Neue,Arial,sans-serif';
    const pr = (p) => [cx + (p[0] * B.R[0] + p[1] * B.R[1] + p[2] * B.R[2]) * sc, cy - (p[0] * B.U[0] + p[1] * B.U[1] + p[2] * B.U[2]) * sc];
    let s = '';
    if (S.ejes) [['x', EJE.x], ['y', EJE.y], ['z', EJE.z]].forEach(([t, d]) => {
        const L = E.view * (Math.min(w, h) < 460 ? 0.68 : 0.82), a = pr(d.map(v => v * L * 0.76)), b = pr(d.map(v => v * L)), c = pr(d.map(v => -v * L * 0.76)), e = pr(d.map(v => -v * L * 0.92)), o0 = [cx, cy];
        s += `<line x1="${c[0].toFixed(1)}" y1="${c[1].toFixed(1)}" x2="${a[0].toFixed(1)}" y2="${a[1].toFixed(1)}" stroke="${tinta}" stroke-width="1" opacity=".3" stroke-dasharray="2 5"/>`;
        s += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${tinta}" stroke-width="1.4" opacity=".85"/><line x1="${c[0].toFixed(1)}" y1="${c[1].toFixed(1)}" x2="${e[0].toFixed(1)}" y2="${e[1].toFixed(1)}" stroke="${tinta}" stroke-width="1.4" opacity=".45"/>`;
        const dx = b[0] - o0[0], dy = b[1] - o0[1], m = Math.hypot(dx, dy); if (m > 12) s += `<text x="${(b[0] + dx / m * 13).toFixed(1)}" y="${(b[1] + dy / m * 13 + 5).toFixed(1)}" font-size="${fs + 1.5}" font-style="italic" font-family="Cambria Math,STIX Two Math,Times New Roman,serif" fill="${tinta}" text-anchor="middle">${t}</text>`;
    });
    const circ = (r, col, dash, op, sw = 1.3) => `<circle cx="${cx}" cy="${cy}" r="${(r * sc).toFixed(1)}" fill="none" stroke="${col}" stroke-width="${sw}" ${dash ? `stroke-dasharray="${dash}"` : ''} opacity="${op}"/>`;
    const rot = (r, txt, col, ang) => { const x0 = cx + r * sc * Math.cos(ang), y = cy - r * sc * Math.sin(ang), dentro = x0 + txt.length * fs * 0.52 > w - 8, x = dentro ? x0 - 12 : x0 + 8; return `<text x="${x.toFixed(1)}" y="${(y - (dentro ? 6 : 0)).toFixed(1)}" text-anchor="${dentro ? 'end' : 'start'}" font-size="${fs}" fill="${col}" paint-order="stroke" stroke="${claro ? '#fff' : '#0e161f'}" stroke-width="3.5" stroke-opacity=".8">${txt}</text>`; };
    const cabe = (r) => r * sc < Math.hypot(w, h) / 2;
    if (S.nodos) radial(o).nodos.forEach((r, i) => { r /= o.Z; if (cabe(r)) s += circ(r, tinta, '5 4', .9) + (i === 0 || proy ? rot(r, (i === 0 ? tr('nodo radial') + ' · ' : '') + cifras(r, 3) + ' a₀', tinta, 0.5) : ''); });
    if (S.vista === 'atomo' && cabe(radioAtomo())) s += circ(radioAtomo(), tinta, '2 6', .85) + rot(radioAtomo(), tr('radio atómico') + ' · ' + RADIO_PM[S.el - 1] + ' pm', tinta, -0.82);
    if (T.hoverR != null && !exporta && cabe(T.hoverR)) s += circ(T.hoverR, claro ? '#b84a12' : '#ffb27a', '', 1, 1.6) + rot(T.hoverR, 'r = ' + cifras(T.hoverR, 3) + ' a₀', claro ? '#b84a12' : '#ffb27a', 0.5);
    // núcleo (en puntos y densidad no lo tapa nada)
    if (S.rep === 'puntos') s += `<circle cx="${cx}" cy="${cy}" r="2.2" fill="${fuerte}" opacity=".9"/>`;
    // escala
    const objetivo = (proy ? 150 : 100) / sc, e10 = Math.pow(10, Math.floor(Math.log10(objetivo))), m = objetivo / e10, paso = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e10, px = paso * sc, yb = h - (proy ? 34 : 24);
    s += `<g transform="translate(18 ${yb})"><path d="M0 -5V5M${px.toFixed(1)} -5V5M0 0H${px.toFixed(1)}" stroke="${fuerte}" stroke-width="1.7" fill="none"/><text x="${(px + 10).toFixed(1)}" y="5" font-size="${fs}" fill="${fuerte}">${cifras(paso, 2)} a₀ = ${pmTxt(paso)}</text></g>`;
    // título
    const quien = S.vista === 'atomo' ? ELEM[S.el - 1][0] + ' · ' : '', rep = S.rep === 'iso' ? tr('isosuperficie del {p} %', { p: S.p }) : S.rep === 'dens' ? tr('densidad |ψ|²') : S.acum ? tr('{n} posiciones sorteadas con |ψ|²', { n: miles(PT.n) }) : tr('posiciones sorteadas con |ψ|²');
    const todos = o.k < 0 ? ' · ' + tr('los {n} orbitales', { n: 2 * o.l + 1 }) : '';
    const donde = S.vista === 'atomo' ? `Z<tspan dy="0.3em" font-size="72%">${tr('ef')}</tspan><tspan dy="-0.3em"> = ${coma(o.Z, S.zef === 'cr' ? 3 : 2)}</tspan>` : especie(S.Z);
    const corte = S.corte === 'no' ? '' : ' · ' + (S.corte === 'mitad' ? tr('corte por el plano {p}', { p: S.plano }) : tr('corte en cuña'));
    const ft = proy ? 34 : fs + 3;
    const y1 = proy ? 46 : 28, estrecho = w < 560 && !proy, salto = proy ? 38 : fs + 9;
    s += `<text x="18" y="${y1}" font-size="${ft}" font-weight="700" fill="${fuerte}">${quien}${nombreSVG(o)}<tspan font-weight="400" font-size="${proy ? 22 : fs}" fill="${tinta}">${todos} · ${donde}${estrecho ? '' : ' · ' + rep + corte}</tspan></text>`;
    if (estrecho) s += `<text x="18" y="${y1 + salto}" font-size="${fs}" fill="${tinta}">${rep}${corte}</text>`;
    // leyenda de fase
    if (S.fase && !(o.k < 0 && S.rep === 'dens')) { const largo = (quien + nombreOrbTxt(o.n, o.l, o.k) + todos + ' · Zef = 0,00 · ' + rep + corte).length * fs * 0.56 + 40, ancla = w < 700 || proy || largo > w - 18 - fs * 9.4, yl = y1 + (ancla ? salto * (estrecho ? 2 : 1) : 0);
        const cp = claro ? '#d1540f' : '#e36a26', cn = claro ? '#1a5cad' : '#3a84d8', x0 = ancla ? 18 : w - 18 - (fs * 9.4);
        s += `<g font-size="${fs}" fill="${tinta}"><circle cx="${x0 + 6}" cy="${yl - 5}" r="6" fill="${cp}"/><text x="${x0 + 18}" y="${yl}">ψ &gt; 0</text><circle cx="${x0 + fs * 5 + 6}" cy="${yl - 5}" r="6" fill="${cn}"/><text x="${x0 + fs * 5 + 18}" y="${yl}">ψ &lt; 0</text></g>`; }
    if (!T.arrastrado && !exporta && !proy && enColumna()) s += `<text x="18" y="${yb - 44}" font-size="${fs}" fill="${tinta}" opacity=".85">${tr('Desliza a los lados para girar')}</text><text x="18" y="${yb - 22}" font-size="${fs}" fill="${tinta}" opacity=".85">${tr('Dos dedos: inclinar y acercar')}</text>`;
    else if (!T.arrastrado && !exporta && !proy && h > 300 && w >= 560) s += `<text x="18" y="${yb - 22}" font-size="${fs}" fill="${tinta}" opacity=".85">${MOVIL ? tr('Arrastra para girar · pellizca para acercar') : tr('Arrastra para girar · rueda para acercar')}</text>`;
    if (exporta) s += `<text x="${w - 18}" y="${h - 19}" font-size="${fs}" fill="${tinta}" text-anchor="end">SimulaCiencia · simulaciencia.es</text>`;
    return `<g font-family="${F}">${s}</g>`;
}
function dibujaOverlay() { ovs.setAttribute('viewBox', `0 0 ${V.w} ${V.h}`); ovs.innerHTML = overlaySVG(false); }

// ── Panel de datos ──
const tex = (t) => { try { return katex.renderToString(t, { throwOnError: false }); } catch (e) { return ''; } };
const a0pm = (r) => `${cifras(r, 3)} a₀ = ${pmTxt(r)}`;
const GRAF = {};   // opciones de cada gráfica, para poder ampliarla
function leeR(o) { return (r) => `r = ${cifras(r, 3)} a₀ = ${pmTxt(r)}`; }
function alPasar(r) { T.hoverR = r; dibujaOverlay(); }
function renderDer() {
    if (esHib()) return hibDer();
    const der = $('#der'), o = orb(), rad = radial(o), uni = S.nivel === 'uni';
    let h = '';
    if (S.vista === 'orbital') {
        const Z = o.Z, xm = Math.max(1, +(rad.r995 * 1.08 / Z).toPrecision(2)), R = (r) => Rnl(o.n, o.l, Z, r), P = (r) => { const v = R(r); return r * r * v * v; };
        const E = -RYD_EV * Z * Z / (o.n * o.n), nr = o.n - o.l - 1;
        h += `<p class="tit">${tr('Función de onda')} <span class="lig solo-uni">· ψ = R(r) · Y(θ, φ)</span></p>`;
        h += `<div class="solo-uni"><div class="form">${tex(formulaR(o.n, o.l))}</div><div class="form">${tex(`${o.k < 0 ? '' : `Y_{${LETRA_L[o.l]}${ORB[o.l][o.k].tex ? '_{' + ORB[o.l][o.k].tex + '}' : ''}} = `}${ORB[o.l][o.k].Y}\\qquad \\rho = \\frac{Zr}{a_0}`)}</div></div>`;
        h += `<p class="nota solo-bach">${tr('Un orbital es la región donde es más probable encontrar al electrón. Su tamaño lo fija <i>n</i>; su forma, <i>l</i>; su orientación, <i>m</i>.')}</p>`;
        h += `<div class="solo-uni"><div class="g-cab"><b style="color:var(--neg)">R(r)</b><span class="nota">${tr('función radial')} · a₀<sup>−3/2</sup></span><button type="button" class="amp" data-amp="gR" aria-label="${tr('Ampliar la gráfica')}" title="${tr('Ampliar')}">⤢</button></div><div class="graf" id="gR"></div></div>`;
        h += `<div class="g-cab"><b style="color:var(--pos)">${uni ? 'r² R²(r)' : tr('Probabilidad radial')}</b><span class="nota">${uni ? tr('distribución radial') + ' · a₀<sup>−1</sup>' : tr('a cada distancia <i>r</i>')}</span><button type="button" class="amp" data-amp="gP" aria-label="${tr('Ampliar la gráfica')}" title="${tr('Ampliar')}">⤢</button></div><div class="graf" id="gP"></div>`;
        h += `<table class="d">
          <tr><td>${tr('Energía')} E<sub>${o.n}</sub></td><td>${coma(E, Math.abs(E) < 10 ? 3 : 2)} eV<span class="solo-uni"> (${cifras(-Z * Z / (2 * o.n * o.n), 3)} E<sub>h</sub>)</span></td></tr>
          <tr><td>${tr('Nodos radiales')}</td><td>${nr}${nr ? ' (' + rad.nodos.map(r => cifras(r / Z, 3)).join('; ') + ' a₀)' : ''}</td></tr>
          <tr><td>${tr('Nodos angulares')}</td><td>${tr(ORB[o.l][o.k].nodos)}</td></tr>
          <tr><td>${tr('Radio más probable')}</td><td>${a0pm(rad.rmp / Z)}</td></tr>
          <tr class="solo-uni"><td>${tr('Radio medio')} ⟨r⟩</td><td>${a0pm(rad.rMedio / Z)}</td></tr>
          <tr class="solo-uni"><td>${o.k < 0 ? tr('Orbitales') : '|<i>m</i>|'} · ${tr('degeneración')}</td><td>${o.k < 0 ? 2 * o.l + 1 : ORB[o.l][o.k].m} · ${o.n === 1 ? tr('1 orbital con') : tr('{n} orbitales con', { n: o.n * o.n })} E<sub>${o.n}</sub></td></tr>
        </table>`;
        h += `<ul class="leer solo-bach">${S.rep === 'iso' ? '<li>' + tr('La superficie encierra el <b>{p} %</b> de la probabilidad de encontrar al electrón.', { p: S.p }) + '</li>' : S.rep === 'dens' ? '<li>' + tr('Cuanto <b>más intenso</b> es el color, más probable es encontrar ahí al electrón.') + '</li>' : '<li>' + tr('Cada punto es <b>una posición posible</b> del electrón, sorteada en el momento. No es una trayectoria.') + '</li>'}${o.k < 0 ? '<li>' + tr('Los {n} orbitales {l} a la vez, como en un subnivel lleno. Sumadas, sus densidades son <b>iguales en todas las direcciones</b>: compruébalo en Densidad.', { n: 2 * o.l + 1, l: LETRA_L[o.l] }) + '</li><li>' + tr('El color indica el <b>signo de ψ</b> de cada orbital.') + '</li>' : '<li>' + tr('El color indica el <b>signo de ψ</b> (la fase), no la carga.') + '</li>'}${nr + o.l ? '<li>' + tr('En un <b>nodo</b> la probabilidad es cero.') + '</li>' : ''}</ul>`;
        der.innerHTML = h;
        const marcasN = rad.nodos.map(r => ({ x: r / Z, col: '#14212d', nodo: 1 }));
        GRAF.gR = { tit: tr('R(r) del {o}', { o: nombreOrbTxt(o.n, o.l, o.k) }) + ' · ' + especie(Z), xm, curvas: [{ f: R, col: '#1a5cad', lw: 2.2 }], marcas: marcasN, lee: leeR(o), alPasar, h: 104, aria: tr('Función de onda radial') };
        GRAF.gP = { tit: tr('Distribución radial r²R² del {o}', { o: nombreOrbTxt(o.n, o.l, o.k) }) + ' · ' + especie(Z), xm, curvas: [{ f: P, col: '#b84a12', lw: 2.2, rel: .14 }], marcas: [{ x: rad.rmp / Z, col: '#b84a12', c: 0, t: tr('máx.') + ' ' + cifras(rad.rmp / Z, 3), lado: 'izq' }].concat(uni ? [{ x: rad.rMedio / Z, col: '#4a5b68', c: 0, t: '⟨r⟩', lado: 'der', y: 34 }] : [], marcasN), lee: leeR(o), alPasar, h: uni ? 116 : 170, aria: tr('Distribución radial de probabilidad') };
        if (uni) montaGrafica($('#gR'), Object.assign({}, GRAF.gR));
        montaGrafica($('#gP'), Object.assign({}, GRAF.gP));
    } else {
        const D = distribucionAtomo(S.el, S.zef), sel = D.capas.find(q => q.sub === S.sub), ext = D.capas[D.capas.length - 1], c = configuracion(S.el);
        const rExt = Math.max(...D.capas.map(q => radial(q).r995 / q.z)), xm = rExt > 9 ? 30 : rExt > 2.8 ? 10 : 3, x0 = xm / 3000;
        const NOM = ['K', 'L', 'M', 'N'], bandas = [];
        for (let n = 1; n <= 4; n++) { const qs = D.capas.filter(q => q.n === n); if (!qs.length) continue; let bx = 0, bv = 0; for (let i = 0; i <= 400; i++) { const x = x0 * Math.pow(xm / x0, i / 400), v = qs.reduce((a, q) => a + q.D(x), 0); if (v > bv) { bv = v; bx = x; } } bandas.push({ x: bx, t: NOM[n - 1] }); }
        const hid = radial({ n: sel.n, l: sel.l, nu: 0 });
        h += `<p class="tit">${tr('Distribución radial del átomo')} <span class="lig solo-uni">· 4πr²ρ(r)</span></p>`;
        h += `<div class="g-cab" style="margin-top:0"><span class="nota">${tr('electrones por a₀ de distancia al núcleo')}</span><button type="button" class="amp" data-amp="gA" aria-label="${tr('Ampliar la gráfica')}" title="${tr('Ampliar')}">⤢</button></div><div class="graf" id="gA"></div>`;
        h += `<div class="ley"><span>— ${tr('total')}</span><span style="color:var(--pos)">— ${S.sub}</span><span style="color:#7c8b97;font-weight:400">— ${tr('otros subniveles')}</span><span class="nota" style="margin-left:auto;font-style:italic;font-weight:400">r / a₀ (${tr('escala log.')})</span></div>`;
        h += `<p class="nota">${c['3d'] && c['4s'] ? tr('El 4s se extiende más lejos que el 3d: es el que marca el tamaño del átomo y el primero que se pierde al ionizar.') : D.capas.length > 1 ? tr('Cada máximo es una capa. Los electrones internos apantallan al núcleo: por eso <i>Z</i><sub>ef</sub> disminuye hacia fuera.') : tr('Con un solo subnivel ocupado no hay electrones internos que apantallen al núcleo.')}</p>`;
        h += `<table class="d">
          <tr><td>${tr('Subnivel elegido')}</td><td>${S.sub} · ${sel.e} e⁻</td></tr>
          <tr><td><i>Z</i><sub>${tr('ef')}</sub> (${S.zef === 'cr' ? 'Clementi-Raimondi' : 'Slater'})</td><td>${coma(sel.z, S.zef === 'cr' ? 3 : 2)}</td></tr>
          <tr><td>${tr('Radio más probable')}</td><td>${a0pm(rad.rmp / sel.z)}</td></tr>
          <tr class="solo-uni"><td>${tr('Radio medio')} ⟨r⟩</td><td>${a0pm(rad.rMedio / sel.z)}</td></tr>
          <tr><td>${tr('{s} en el hidrógeno', { s: S.sub })}</td><td>${a0pm(hid.rmp)}</td></tr>
          <tr><td>${tr('Radio atómico calculado')}</td><td>${RADIO_PM[S.el - 1]} pm</td></tr>
        </table>`;
        h += `<div class="solo-uni"><div class="form" style="margin-top:8px">${tex(`R_{${S.sub}}(r) \\propto r^{\\,n^*-1}\\,e^{-Z_\\mathrm{${tr('ef')}}\\,r/(n^* a_0)},\\quad n^* = ${String(sel.nu).replace('.', DEC === ',' ? '{,}' : '.')}`)}</div><p class="nota" style="margin:6px 0 0">${tr('Orbital de tipo Slater: sin nodos radiales. Describe la región externa, la que fija el tamaño.')}</p></div>`;
        der.innerHTML = h;
        GRAF.gA = { tit: tr('Distribución radial') + ` 4πr²ρ(r) · ${ELEM[S.el - 1][0]} · ` + tr('Z_ef de {m}', { m: S.zef === 'cr' ? 'Clementi-Raimondi' : 'Slater' }), xm, x0, log: 1, xl: ' ', bandas, h: 196, aria: tr('Distribución radial del átomo'),
            curvas: [{ f: D.total, col: '#14212d', lw: 2, rel: .1 }].concat(D.capas.filter(q => q !== sel).map(q => ({ f: q.D, col: '#9aa8b3', lw: 1.2 })), [{ f: sel.D, col: '#b84a12', lw: 2.4 }]), lee: leeR(o), alPasar };
        montaGrafica($('#gA'), Object.assign({}, GRAF.gA));
    }
}
function amplia(id) {
    if (id === 'hib') { $('#graf-tit').textContent = tr('ψ a lo largo del eje x') + ' · ' + hibEl(); $('#dlg-graf').showModal(); $('#graf-c').innerHTML = hibGrafica(S.ha / 100, hibEl(), 940, 440, 17) + hibLeyGraf(S.ha / 100); return; }
    const g = GRAF[id]; if (!g) return; $('#graf-tit').textContent = g.tit;
    const d = $('#dlg-graf'); d.showModal();
    montaGrafica($('#graf-c'), Object.assign({}, g, { w: 940, h: 440, fs: 15, n: 700, alPasar: null }));
}

// ── Sincronizar la interfaz con el estado ──
function sincroniza() {
    sanea();
    const o = orb(), uni = S.nivel === 'uni', atomo = S.vista === 'atomo';
    document.body.className = document.body.className.replace(/\b(nivel|vista)-\w+/g, '').trim() + ` nivel-${S.nivel} vista-${S.vista}`;
    $$('[data-set]').forEach(b => b.setAttribute('aria-pressed', String(S[b.dataset.set] === b.dataset.val)));
    $$('[data-chk]').forEach(c => { c.checked = !!S[c.dataset.chk]; });
    const hib = S.vista === 'hib', forma = hib && S.paso === 'molecula' && S.hv === 'forma';
    $('#sec-orbital').hidden = atomo || hib; $('#sec-atomo').hidden = !atomo; $('#sec-hib').hidden = !hib;
    $('#bloque-rep').hidden = forma; $('#bloque-corte').hidden = forma;
    $('[data-chk="nodos"]').parentElement.hidden = hib; $('[data-chk="curvas"]').parentElement.hidden = hib;
    $('[data-chk="fase"]').parentElement.hidden = hib && S.paso !== 'mezcla';
    if (hib) hibIzq();
    hibExtra();
    // Orbital
    $('#nom-orb').innerHTML = nombreOrb(S.n, S.l, S.k);
    $('#chip-orb').textContent = especie(S.Z) + ' · ' + tr('exacto'); { const cf = $('[data-chk="fase"]'); const sf = o.k < 0 && S.rep === 'dens'; cf.disabled = sf; cf.parentElement.style.opacity = sf ? .5 : 1; cf.parentElement.title = sf ? tr('La suma de densidades no tiene signo') : ''; } $('#chip-orb').title = tr('Solución analítica para un solo electrón');
    $('.t-n').textContent = uni ? tr('principal') : tr('nivel'); $('.t-l').textContent = uni ? tr('secundario') : tr('forma'); $('.t-m').textContent = uni ? tr('real') : tr('orientación');
    $('#v-n').textContent = S.n; $('#v-l').textContent = S.l + ' · ' + LETRA_L[S.l]; $('#v-k').textContent = S.k < 0 ? tr('todos') : ORB[S.l][S.k].sub || '—'; $('#v-Z').textContent = S.Z;
    const lim = { n: [1, 6], l: [0, Math.min(S.n - 1, 3)], k: [0, 2 * S.l], Z: [1, 10], el: [1, 36], ka: [0, 2 * o.l], hel: [0, HIB_EL.length - 1] };
    $$('[data-paso]').forEach(b => { const k = b.dataset.paso, d = +b.dataset.d, ciclo = k === 'k' || k === 'ka'; b.disabled = ciclo ? lim[k][1] === 0 : (S[k] + d < lim[k][0] || S[k] + d > lim[k][1]); });
    // Átomo
    if (atomo) {
        const e = ELEM[S.el - 1], c = configuracion(S.el);
        $('#el-sim').textContent = e[0]; $('#el-nom').textContent = `${tr(e[1])} · Z = ${S.el}`; $('#el-sel').value = S.el;
        $('#el-conf').innerHTML = configuracionHTML(S.el) + `<small class="solo-uni"> · ${tr('término')} ${e[2]}</small>`;
        $('#subs').innerHTML = SUBS.filter(s => c[s]).map(s => `<button type="button" data-sub="${s}" aria-pressed="${s === S.sub}"><b>${s}</b><span>${c[s]} e⁻</span><em><i>Z</i><sub>${tr('ef')}</sub> = ${coma(zef(S.el, s, S.zef), S.zef === 'cr' ? 3 : 2)}</em></button>`).join('');
        $('#v-ka').textContent = o.k < 0 ? tr('todos') : ORB[o.l][o.k].sub || '—';
    }
    // Representación
    const sinGL = !motor.webgl;
    $$('#seg-rep button').forEach(b => { b.disabled = sinGL && b.dataset.val !== 'puntos'; });
    $('#op-iso').hidden = S.rep !== 'iso'; $('#op-dens').hidden = S.rep !== 'dens'; $('#op-puntos').hidden = S.rep !== 'puntos';
    $('#sl-p').value = S.p; $('#v-p').textContent = S.p + ' %'; $('#sl-exp').value = S.exp; $('#v-exp').textContent = S.exp < -3 ? tr('baja') : S.exp > 3 ? tr('alta') : tr('media');
    $('#v-iso').innerHTML = o.k < 0 ? tr('Cada orientación, con su propia superficie.') : `|ψ| = ${cientifica(medidas(o).iso(S.p / 100) * normaPsi(o), 3)} a₀<sup>−3/2</sup>`;
    if (hib) $('#v-iso').innerHTML = '';
    if (!S.acum) $('#v-pts').textContent = MOV_RED ? tr('Cada punto es una posición sorteada con |ψ|².') : tr('Cada destello es una posición sorteada con |ψ|² en ese instante.');
    $('#op-corte').hidden = S.corte === 'no';
    const sinNodos = atomo || hib || radial(o).nodos.length === 0, cn = $('[data-chk="nodos"]'); cn.disabled = sinNodos; cn.parentElement.style.opacity = sinNodos ? .5 : 1; cn.parentElement.title = sinNodos ? (atomo ? tr('Los orbitales de tipo Slater no tienen nodos radiales') : tr('Este orbital no tiene nodos radiales')) : '';
    vis.classList.toggle('claro', S.fondo === 'blanco');
    $('#aviso-gl').hidden = !sinGL; if (sinGL) $('#aviso-gl').textContent = tr('Este navegador no admite WebGL2: se muestra solo la representación de puntos.');
    if (hib) { $$('#seg-rep button').forEach(b => { b.disabled = !motor.hib && b.dataset.val !== 'puntos'; }); renderDer(); dibujaOverlay(); guardaURL(); pide('fino'); document.title = `${S.paso === 'molecula' ? HIB_MOL[S.mol].f : hibEl() + ' · ' + (S.paso === 'mezcla' ? (hibNombreMezcla(S.ha) || coma(S.ha, 0) + ' % s') : HIB_TIPOS[S.ht].nom)} · ${tr('Orbitales híbridos')}`; return; }
    document.title = `${atomo ? ELEM[S.el - 1][0] + ' ' : ''}${nombreOrbTxt(o.n, o.l, o.k)} · ${tr('Orbitales atómicos')}`;
    renderDer(); dibujaOverlay(); guardaURL(); pide('fino');
}

// ── Acciones ──
function tostada(t) { const el = $('#tostada'); el.textContent = t; el.hidden = false; clearTimeout(tostada.t); tostada.t = setTimeout(() => { el.hidden = true; }, 2600); }
async function copia(t, ok) { try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e2) { } a.remove(); } tostada(ok); }
function descarga(blob, nombre) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
const nombreArchivo = () => { if (esHib()) return 'hibridos-' + (S.paso === 'molecula' ? S.mol : hibEl() + '-' + (S.paso === 'mezcla' ? Math.round(S.ha) + 's' : S.ht)); const o = orb(); return ('orbital-' + (S.vista === 'atomo' ? ELEM[S.el - 1][0] + '-' : '') + o.n + LETRA_L[o.l] + (o.k < 0 ? '-todos' : '') + (ORB[o.l][o.k].tex ? '-' + ORB[o.l][o.k].tex.replace(/[\^]/g, '').replace(/[()]/g, '') : '') + (S.vista === 'orbital' ? '-Z' + S.Z : '')); };
const CITA = () => `Grijota, J. R. (2026). ${tr('Orbitales atómicos')} [${tr('simulación interactiva')}]. SimulaCiencia. ${enlace()}`;
async function exportaPNG() {
    const k = 2; if (repActual() !== 'puntos' && motor.webgl) pintaVolumen(true, k);
    const W = V.w * k, H = V.h * k, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    if (S.fondo === 'blanco') { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
    else { const gr = g.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.62); gr.addColorStop(0, '#1a2733'); gr.addColorStop(0.75, '#0e161f'); gr.addColorStop(1, '#0a1017'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, W, H);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${V.w} ${V.h}">${overlaySVG(true)}</svg>`;
    await new Promise((res) => { const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, W, H); res(); }; im.onerror = res; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    c.toBlob((b) => { descarga(b, nombreArchivo() + '.png'); tostada(tr('Imagen guardada')); }, 'image/png');
    pide('fino');
}
function exportaCSV(es) {
    const sep = es ? ';' : ',', num = (x) => { const t = Math.abs(x) < 1e-300 ? '0' : x.toPrecision(6); return es ? t.replace('.', ',') : t; }, o = orb(), L = [];
    L.push('# ' + tr('Orbitales atómicos') + ' · SimulaCiencia · ' + enlace());
    if (esHib() && S.paso === 'molecula') {
        const M = hibMolecula(S.mol);
        L.push('# ' + tr('Molécula {m}: posiciones de los núcleos (pm) y orbitales dibujados (fracción de s y dirección).', { m: HIB_MOL[S.mol].f }));
        L.push(['atomo', 'x_pm', 'y_pm', 'z_pm'].join(sep)); M.at.forEach(a => L.push([a.el].concat(a.p.map(v => num(v * A0_PM))).join(sep)));
        L.push(''); L.push(['orbital', 'atomo', 's', 'dx', 'dy', 'dz'].join(sep)); M.orbs.forEach(q => L.push([hibNomOrb(q.nom), q.el, num(q.a)].concat(q.d.map(num)).join(sep)));
    } else if (esHib()) {
        const a = S.paso === 'mezcla' ? S.ha / 100 : HIB_TIPOS[S.ht].a, el = hibEl(), s1 = hibOrb(el, 1, [1, 0, 0]), p1 = hibOrb(el, 0, [1, 0, 0]), [zs, zp] = hibZetas(el), N = 600, L0 = 6 * hibK(el);
        L.push('# ' + tr('Híbrido de {e} con {s} % de s a lo largo del eje x. Orbitales de Slater 2s y 2p con Z_ef de Clementi-Raimondi ({zs} y {zp}). ψ en a0^(-3/2).', { e: tr(HIB_NOM[el]), s: (a * 100).toFixed(1), zs: (2 * zs).toFixed(3), zp: (2 * zp).toFixed(3) }));
        L.push(['x_a0', 'x_pm', 'raiz(a)·psi_2s', 'raiz(1-a)·psi_2p', 'psi'].join(sep));
        for (let i = 0; i <= N; i++) { const x = -L0 + 2 * L0 * i / N, vs = Math.sqrt(a) * hibPsi(s1, x, 0, 0), vp = Math.sqrt(1 - a) * hibPsi(p1, x, 0, 0); L.push([num(x), num(x * A0_PM), num(vs), num(vp), num(vs + vp)].join(sep)); }
    } else if (S.vista === 'orbital') {
        const rad = radial(o), rm = rad.r995 * 1.15 / o.Z, N = 600;
        L.push('# ' + tr('Orbital {o} de {e} (Z = {z}); solución exacta hidrogenoide. R en a0^(-3/2); r2R2 en a0^(-1).', { o: nombreOrbTxt(o.n, o.l, o.k), e: especie(o.Z), z: o.Z }));
        L.push(['r_a0', 'r_pm', 'R', 'r2R2'].join(sep));
        for (let i = 0; i <= N; i++) { const r = rm * i / N, R = Rnl(o.n, o.l, o.Z, r); L.push([num(r), num(r * A0_PM), num(R), num(r * r * R * R)].join(sep)); }
    } else {
        const D = distribucionAtomo(S.el, S.zef), N = 500, x0 = 0.001, xm = 30;
        L.push('# ' + tr('Átomo de {e} (Z = {z}). Orbitales de tipo Slater con Z efectiva de {m}: {lista}. Modelo aproximado.', { e: tr(ELEM[S.el - 1][1]), z: S.el, m: S.zef === 'cr' ? tr('Clementi y Raimondi (1963)') : tr('las reglas de Slater (1930)'), lista: D.capas.map(q => `${q.sub} ${q.z.toFixed(3)}`).join(', ') }));
        L.push('# ' + tr('Columnas: electrones por a0 (N·r²R²) de cada subnivel y total, 4πr²ρ(r).'));
        L.push(['r_a0', 'r_pm'].concat(D.capas.map(q => q.sub), ['total']).join(sep));
        for (let i = 0; i <= N; i++) { const r = x0 * Math.pow(xm / x0, i / N); L.push([num(r), num(r * A0_PM)].concat(D.capas.map(q => num(q.D(r))), [num(D.total(r))]).join(sep)); }
    }
    descarga(new Blob(['\ufeff' + L.join('\r\n')], { type: 'text/csv;charset=utf-8' }), nombreArchivo() + '.csv'); tostada(tr('Datos guardados'));
}
function proyeccion(on) {
    const b = document.body; if (on == null) on = !b.classList.contains('proy');
    b.classList.toggle('proy', on); b.classList.remove('proy-ctl');
    try { if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { }); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => { }); } catch (e) { }
    setTimeout(mide, 60);
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('proy')) proyeccion(false); else setTimeout(mide, 60); });
const ACC = {
    png: exportaPNG, csv: () => exportaCSV(false), 'csv-es': () => exportaCSV(true), cita: () => copia(CITA(), tr('Cita copiada')),
    enlace: () => copia(enlace(), tr('Enlace copiado: abre exactamente esta vista')), proy: () => proyeccion(), modelo: () => $('#dlg-modelo').showModal(),
    controles: () => document.body.classList.toggle('proy-ctl'),
    'zoom+': () => { S.zoom = Math.min(8, S.zoom * 1.25); cambiaVista(); }, 'zoom-': () => { S.zoom = Math.max(0.35, S.zoom / 1.25); cambiaVista(); },
    vista0: () => { if (esHib()) { hibCamara0(); cambiaVista(); return; } S.yaw = DEF.yaw; S.pitch = DEF.pitch; S.zoom = 1; cambiaVista(); },
    reinicia: () => { PT.firma = ''; },
};
document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); const menu = $('#menu-exportar');
    if (!b || b.id !== 'b-exportar') { if (!menu.hidden) { menu.hidden = true; $('#b-exportar').setAttribute('aria-expanded', 'false'); } }
    if (!b) return;
    if (b.id === 'b-exportar') { menu.hidden = !menu.hidden; b.setAttribute('aria-expanded', String(!menu.hidden)); return; }
    if (b.dataset.set) {
        const k = b.dataset.set, v = b.dataset.val; if (S[k] === v) return; S[k] = v;
        if (k === 'corte' || k === 'plano') { if (S.corte !== 'no') fijaCorte(); }
        if (k === 'vista' || k === 'esc') S.zoom = 1;
        if (k === 'vista') { hibAnim.para(); if (v === 'hib') { S.p = HIB_P0[S.paso]; hibCamara0(); } else { S.p = 90; S.yaw = DEF.yaw; S.pitch = DEF.pitch; if (S.rep !== 'puntos' || !motor.webgl) { } } }
        if (k === 'paso') { hibAnim.para(); S.p = HIB_P0[v]; S.uno = -1; S.hsep = v === 'conjunto' ? true : S.hsep; hibCamara0(); }
        if (k === 'ht' || k === 'mol') { S.uno = -1; hibCamara0(); if (k === 'mol') { S.hv = 'forma'; hibRaro = ''; } }
        if (k === 'zef') { /* cambia Z_ef y n* */ }
        sincroniza();
    } else if (b.dataset.paso) {
        const k = b.dataset.paso, d = +b.dataset.d;
        if (k === 'k') { const m = 2 * S.l + 2; S.k = (S.k + 1 + d + m) % m - 1; }
        else if (k === 'ka') { const m = 2 * orb().l + 2; S.ka = (Math.min(S.ka, m - 2) + 1 + d + m) % m - 1; }
        else { S[k] += d; if (k === 'n' || k === 'l' || k === 'el' || k === 'hel') S.zoom = 1; if (k === 'hel') { S.uno = -1; hibAnim.para(); } if (k === 'l') S.k = S.l === 1 ? 2 : S.l === 2 ? 4 : 0; }
        sincroniza();
    } else if (b.dataset.sub) { S.sub = b.dataset.sub; S.zoom = 1; sincroniza(); }
    else if (b.dataset.amp) amplia(b.dataset.amp);
    else if (b.dataset.hu != null) { const i = +b.dataset.hu; S.uno = S.uno === i ? -1 : i; sincroniza(); }
    else if (b.dataset.hacc) { const a = b.dataset.hacc;
        if (a === 'anima') { if (hibAnim.on) { hibAnim.para(); sincroniza(); } else hibAnim.empieza(); }
        else if (a === 'paso') hibPasoMas();
        else if (a === 'cierra') { hibRaro = ''; hibExtra(); }
        else if (a === 'lewis') { if (history.length > 1 && document.referrer) history.back(); else location.href = 'https://simulaciencia.es/entrenador-lewis/'; } }
    else if (b.dataset.acc && ACC[b.dataset.acc]) ACC[b.dataset.acc]();
});
document.addEventListener('change', (ev) => { const c = ev.target; if (c.dataset && c.dataset.chk) { S[c.dataset.chk] = c.checked; sincroniza(); } else if (c.id === 'el-sel') { S.el = +c.value; S.zoom = 1; S.sub = ''; sincroniza(); } });
$('#sl-p').addEventListener('input', (ev) => { S.p = +ev.target.value; $('#v-p').textContent = S.p + ' %'; if (orb().k >= 0) $('#v-iso').innerHTML = `|ψ| = ${cientifica(medidas(orb()).iso(S.p / 100) * normaPsi(orb()), 3)} a₀<sup>−3/2</sup>`; cambiaVista(); });
$('#sl-p').addEventListener('change', sincroniza);
$('#sl-exp').addEventListener('input', (ev) => { S.exp = +ev.target.value; $('#v-exp').textContent = S.exp < -3 ? tr('baja') : S.exp > 3 ? tr('alta') : tr('media'); cambiaVista(); });
document.addEventListener('keydown', (ev) => {
    if (esHib() && S.paso === 'mezcla' && /^[123]$/.test(ev.key) && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName) && !document.querySelector('dialog[open]')) { hibAnim.para(); S.ha = HIB_MUESCAS[+ev.key - 1][0]; sincroniza(); }
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && document.body.classList.contains('proy') && !document.fullscreenElement) proyeccion(false); });
$$('dialog').forEach(d => d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); }));

// ── Girar, acercar ──
const DEDOS = new Map(); let pellizco = 0, medioY = null;
cv.addEventListener('pointerdown', (ev) => { cv.setPointerCapture(ev.pointerId); DEDOS.set(ev.pointerId, [ev.clientX, ev.clientY]); pellizco = 0; medioY = null; });
cv.addEventListener('pointermove', (ev) => {
    const a = DEDOS.get(ev.pointerId); if (!a) return;
    const dx = ev.clientX - a[0], dy = ev.clientY - a[1]; DEDOS.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (DEDOS.size === 1) { S.yaw -= dx * 0.0085; if (!enColumna()) S.pitch = Math.min(1.45, Math.max(-1.45, S.pitch + dy * 0.0085)); T.arrastrado = true; cambiaVista(); }
    else if (DEDOS.size === 2) {
        const [p, q] = [...DEDOS.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), my = (p[1] + q[1]) / 2;
        if (pellizco) { S.zoom = Math.min(8, Math.max(0.35, S.zoom * d / pellizco)); if (medioY != null) S.pitch = Math.min(1.45, Math.max(-1.45, S.pitch + (my - medioY) * 0.0085)); T.arrastrado = true; cambiaVista(); }
        pellizco = d; medioY = my;
    }
});
const suelta = (ev) => { DEDOS.delete(ev.pointerId); pellizco = 0; medioY = null; };
cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
cv.addEventListener('wheel', (ev) => { ev.preventDefault(); S.zoom = Math.min(8, Math.max(0.35, S.zoom * Math.exp(-ev.deltaY * (ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? 400 : 1) * 0.0012))); T.arrastrado = true; cambiaVista(); }, { passive: false });
cv.addEventListener('dblclick', ACC.vista0);
cv.addEventListener('keydown', (ev) => {
    const k = ev.key, p = 0.12; let ok = true;
    if (k === 'ArrowLeft') S.yaw += p; else if (k === 'ArrowRight') S.yaw -= p; else if (k === 'ArrowUp') S.pitch = Math.min(1.45, S.pitch + p); else if (k === 'ArrowDown') S.pitch = Math.max(-1.45, S.pitch - p);
    else if (k === '+' || k === '=') S.zoom = Math.min(8, S.zoom * 1.2); else if (k === '-') S.zoom = Math.max(0.35, S.zoom / 1.2); else if (k === '0') { S.yaw = DEF.yaw; S.pitch = DEF.pitch; S.zoom = 1; } else ok = false;
    if (ok) { ev.preventDefault(); T.arrastrado = true; cambiaVista(); }
});
cv.addEventListener('webglcontextrestored', () => location.reload());

// ── Arranque ──
function mide() { const r = vis.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; if (Math.abs(r.width - V.w) < 0.5 && Math.abs(r.height - V.h) < 0.5) return; V.w = r.width; V.h = r.height; dibujaOverlay(); pide(repActual() === 'puntos' ? null : 'fino'); }
$('#el-sel').innerHTML = ELEM.map((e, i) => `<option value="${i + 1}">${i + 1} · ${e[0]} · ${tr(e[1])}</option>`).join('');
leeURL(); sincroniza();
new ResizeObserver(mide).observe(vis); mide();
if (Q.get('proy') === '1') { document.body.classList.add('proy'); setTimeout(mide, 60); }
