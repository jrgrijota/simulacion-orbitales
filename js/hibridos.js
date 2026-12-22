// Orbitales atómicos · modo «Híbridos»: física, escenas (Mezcla, Conjunto, Molécula), paneles y rótulos.
// Los híbridos se calculan con los orbitales de tipo Slater 2s y 2p (n* = 2) y las Z efectivas de Clementi-Raimondi,
// los mismos que la vista Átomo; el hidrógeno, con su 1s exacto. Se carga antes de app.js y usa su estado (S) al ejecutarse.
'use strict';

// ── Física ──
const HIB_EL = ['Be', 'B', 'C', 'N', 'O'];                          // átomos que se pueden elegir en Mezcla y Conjunto
const HIB_Z = { H: 1, Be: 4, B: 5, C: 6, N: 7, O: 8, F: 9 };
const HIB_NOM = { Be: 'berilio', B: 'boro', C: 'carbono', N: 'nitrógeno', O: 'oxígeno', F: 'flúor' };
const HIB_VAL = { Be: 2, B: 3, C: 4, N: 5, O: 6 };                   // electrones de valencia (2s y 2p)
const HY00 = 0.28209479, HY1 = 0.48860251, HI24 = 0.20412415, BOHR_A = 0.529177;
// ζ = Z_ef / n* para el 2s y el 2p (el Be no tiene electrones 2p: se usa la carga del 2s)
const hibZetas = (el) => { const Z = HIB_Z[el], zs = zefCR(Z, '2s'), zp = Z >= 5 ? zefCR(Z, '2p') : zs; return [zs / 2, zp / 2]; };
const hNorma2 = (z) => Math.pow(2 * z, 2.5) * HI24;                  // norma de r·e^(−ζr): (2ζ)^(5/2)/√24
const hv = {
    suma: (a, b) => a.map((v, i) => v + b[i]), por: (a, k) => a.map(v => v * k), punto: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    unidad: (a) => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return a.map(v => v / n); },
    cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
};
const gradDir = (pol, az) => { const t = pol * Math.PI / 180, f = az * Math.PI / 180; return [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)]; };
// Orbital 2s/2p mezclado con fracción de s «a» en la dirección «dir»: ψ = √a·ψ2s + √(1−a)·ψ2p(dir)
function hibOrb(el, a, dir, c) {
    const [zs, zp] = hibZetas(el), d = hv.unidad(dir), cs = Math.sqrt(Math.max(0, a)), cp = Math.sqrt(Math.max(0, 1 - a));
    return { el, a, d, c: c || [0, 0, 0], zs, zp, ks: 1, A: cs * hNorma2(zs) * HY00, B: d.map(v => v * cp * hNorma2(zp) * HY1) };
}
const hibH1s = (c) => ({ el: 'H', a: 1, d: [1, 0, 0], c, zs: 1, zp: 1, ks: 0, A: 2 * HY00, B: [0, 0, 0] });
function hibPsi(o, x, y, z) { const qx = x - o.c[0], qy = y - o.c[1], qz = z - o.c[2], r = Math.hypot(qx, qy, qz); return o.A * (o.ks ? r : 1) * Math.exp(-o.zs * r) + (o.B[0] * qx + o.B[1] * qy + o.B[2] * qz) * Math.exp(-o.zp * r); }
// Isovalor que encierra la fracción «pr» de la probabilidad. Cada orbital tiene simetría de revolución alrededor de su
// dirección: se integra |ψ|²·2πρ en una rejilla (eje, ρ) y se busca el valor con un histograma logarítmico.
const _HISO = new Map();
function hibMedidas(o, pr) {
    const Bm = Math.hypot(o.B[0], o.B[1], o.B[2]), clave = [o.A, Bm, o.zs, o.zp, o.ks, pr].map(v => +(+v).toPrecision(6)).join('|');
    if (_HISO.has(clave)) return _HISO.get(clave);
    const zmin = Math.min(o.zs, Bm > 0 ? o.zp : o.zs), L = 15 / zmin, NU = 360, NR = 180, hu = 2 * L / NU, hr = L / NR;
    const val = new Float32Array(NU * NR), w = new Float32Array(NU * NR); let k = 0, mx = 0, tot = 0;
    for (let i = 0; i < NU; i++) { const u = -L + (i + 0.5) * hu;
        for (let j = 0; j < NR; j++) { const rho = (j + 0.5) * hr, r = Math.hypot(u, rho), v = Math.abs(o.A * (o.ks ? r : 1) * Math.exp(-o.zs * r) + Bm * u * Math.exp(-o.zp * r));
            val[k] = v; w[k] = v * v * rho; tot += w[k]; if (v > mx) mx = v; k++; } }
    const NB = 3000, lmx = Math.log(mx), lmn = lmx - 30, hist = new Float64Array(NB);
    for (let i = 0; i < k; i++) { if (val[i] <= 0) continue; const b = Math.min(NB - 1, Math.max(0, Math.floor((Math.log(val[i]) - lmn) / (lmx - lmn) * NB))); hist[b] += w[i]; }
    const cuantil = (p) => { let acc = 0; for (let b = NB - 1; b >= 0; b--) { acc += hist[b]; if (acc >= p * tot) return Math.exp(lmn + (b + 0.5) / NB * (lmx - lmn)); } return Math.exp(lmn); };
    const iso = cuantil(pr), ref = cuantil(0.8);
    // radio más allá del cual |ψ| no llega al valor dado en ninguna dirección (acota los rayos)
    const cota = (r) => Math.abs(o.A) * (o.ks ? r : 1) * Math.exp(-o.zs * r) + Bm * r * Math.exp(-o.zp * r);
    const radio = (umbral) => { for (let r = L * 1.5; r > 0; r -= L / 900) if (cota(r) >= umbral) return r * 1.08 + L / 300; return L / 300; };
    const m = { iso, ref, mx, R: radio(iso), Rd: radio(ref * 0.02) };
    if (_HISO.size > 400) _HISO.clear(); _HISO.set(clave, m); return m;
}
// Sorteo exacto de una posición con |ψ|²: se propone de la mezcla ½(|ψ2s|² + |ψ2p|²) y se acepta con |ψ|² / (|ψ2s|² + |ψ2p|²) ≤ 1
const hGamma = (k, tasa, rnd) => { let p = 1; for (let i = 0; i < k; i++) p *= 1 - rnd(); return -Math.log(p) / tasa; };
function hDirAlAzar(rnd) { const z = 2 * rnd() - 1, f = 2 * Math.PI * rnd(), s = Math.sqrt(1 - z * z); return [s * Math.cos(f), s * Math.sin(f), z]; }
function hDirP(d, rnd) {   // dirección con densidad ∝ cos²θ respecto a d
    const c = Math.cbrt(rnd()) * (rnd() < 0.5 ? -1 : 1), s = Math.sqrt(Math.max(0, 1 - c * c)), f = 2 * Math.PI * rnd();
    const e1 = hv.unidad(Math.abs(d[0]) < 0.9 ? hv.cruz(d, [1, 0, 0]) : hv.cruz(d, [0, 1, 0])), e2 = hv.cruz(d, e1);
    return [0, 1, 2].map(i => c * d[i] + s * (Math.cos(f) * e1[i] + Math.sin(f) * e2[i]));
}
function hibSorteo(o, rnd, sal) {
    let r, u;
    if (!o.ks) { r = hGamma(3, 2 * o.zs, rnd); u = hDirAlAzar(rnd); }
    else for (let n = 0; n < 200; n++) {
        const a = o.a, sS = a >= 1 || (a > 0 && rnd() < 0.5);
        if (sS) { r = hGamma(5, 2 * o.zs, rnd); u = hDirAlAzar(rnd); } else { r = hGamma(5, 2 * o.zp, rnd); u = hDirP(o.d, rnd); }
        if (a <= 0 || a >= 1) break;
        const ps = hNorma2(o.zs) * r * Math.exp(-o.zs * r) * HY00, pp = hNorma2(o.zp) * r * Math.exp(-o.zp * r) * HY1 * hv.punto(u, o.d);
        const v = Math.sqrt(a) * ps + Math.sqrt(1 - a) * pp; if (rnd() * (ps * ps + pp * pp) < v * v) break;
    }
    sal[0] = o.c[0] + r * u[0]; sal[1] = o.c[1] + r * u[1]; sal[2] = o.c[2] + r * u[2];
    sal[3] = hibPsi(o, sal[0], sal[1], sal[2]) >= 0 ? 1 : -1;
}

// ── Colores ──
const hHex = (h) => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
const HCOL = { pos: [.93, .42, .16], neg: [.15, .45, .82], uno: [.16, .60, .62], pal: ['#2fb5a5', '#e3a33a', '#d0619f', '#5d95e6'], ps: '#a08fe6', ps2: '#d08ad6', h1s: '#dfe7ee', lp: '#c3cbd8' };
const HATOMO = { H: [.95, .95, .97], C: [.36, .39, .43], N: [.27, .45, .88], O: [.88, .27, .22], B: [.95, .66, .55], F: [.56, .86, .46], Be: [.78, .82, .50] };
const oscurece = (c, k) => c.map(v => v * k);
// Papel de cada orbital en una molécula: color, transparencia y casilla que lo enseña
const HROL = {
    sX: { col: HCOL.pal[0], alfa: 1, g: 'sig' },   // σ entre átomos pesados
    sH: { col: HCOL.pal[1], alfa: 1, g: 'sig' },   // σ hacia un H
    h1s: { col: HCOL.h1s, alfa: .62, g: 'sig' },
    lp: { col: HCOL.lp, alfa: .5, g: 'pl' },
    pi: { col: HCOL.ps, alfa: .9, g: 'pi' }, pi2: { col: HCOL.ps2, alfa: .9, g: 'pi' },
    pv: { col: HCOL.ps, alfa: .32, g: 'pi' },      // p vacío
};

// ── Pasos y estados ──
const HIB_PASOS = ['mezcla', 'conjunto', 'molecula'];
const HIB_P0 = { mezcla: 90, conjunto: 60, molecula: 45 };          // probabilidad encerrada al entrar en cada paso
const HIB_TIPOS = { sp3: { n: 3, a: 0.25, nom: 'sp³', ang: '109,5°' }, sp2: { n: 2, a: 1 / 3, nom: 'sp²', ang: '120°' }, sp: { n: 1, a: 0.5, nom: 'sp', ang: '180°' } };
const HIB_MUESCAS = [[25, 'sp³'], [100 / 3, 'sp²'], [50, 'sp']];
const hibEl = () => HIB_EL[S.hel];
const hibK = (el) => 1.568 / hibZetas(el)[1];                     // escala respecto al carbono
function hibCamara(paso, ht, mol) {
    if (paso === 'mezcla') return [-1.15, 0.32];
    if (paso === 'conjunto') return ht === 'sp2' ? [-1.1, 0.62] : ht === 'sp' ? [-1.2, 0.36] : [-1.15, 0.22];
    return { C2H4: [-1.25, 0.62], NH3: [0.3, 0.42], H2O: [-1.2, 0.28], BF3: [-1.2, 0.7], CH4: [0.3, 0.3] }[mol] || [-1.2, 0.42];
}
function hibCamara0() { const [y, p] = hibCamara(S.paso, S.ht, S.mol); S.yaw = y; S.pitch = p; S.zoom = 1; }
const hibNombreMezcla = (pc) => { for (const [v, n] of HIB_MUESCAS) if (Math.abs(pc - v) < 0.05) return n; return pc <= 0.05 ? 'p' : null; };
const hibAngulo = (a) => a <= 0 ? 90 : Math.acos(Math.max(-1, -a / (1 - a))) * 180 / Math.PI;
const decTxt = (t) => DEC === '.' ? t.replace(/(\d),(\d)/g, '$1.$2') : t;   // «109,5°» → «109.5°» en inglés
// Nombre de un orbital en el idioma activo: «sp³ del C» → «C sp³»
const hibNomOrb = (n) => { const m = /^(.+) del ([A-Z][a-z]?)$/.exec(n); return m ? tr('{o} del {e}', { o: tr(m[1]), e: m[2] }) : tr(n); };
const grados = (x) => (Math.abs(x - Math.round(x)) < 0.05 ? coma(Math.round(x), 0) : coma(x, 1)) + '°';

// ── Moléculas (distancias de enlace experimentales en Å; coordenadas en a₀, eje z hacia arriba) ──
const hA = (x) => x / BOHR_A;
function hibMolecula(id) {
    const at = [], en = [], orbs = [], arcos = [], rot = [];
    const atomo = (el, p) => { at.push({ el, p }); return at.length - 1; };
    const orb = (el, a, dir, c, rol, nom) => orbs.push(Object.assign(hibOrb(el, a, dir, c), { rol, nom }));
    const hid = (c, rol, nom) => orbs.push(Object.assign(hibH1s(c), { rol, nom: nom || '1s del H' }));
    const conH = (iC, el, a, d, dist, nom) => { const c = at[iC].p, p = hv.suma(c, hv.por(d, dist)), iH = atomo('H', p); orb(el, a, d, c, 'sH', nom); hid(p, 'h1s'); en.push([iC, iH, 1]); return iH; };
    let datos;
    if (id === 'CH4' || id === 'NH3' || id === 'H2O') {
        const el = { CH4: 'C', NH3: 'N', H2O: 'O' }[id], c = atomo(el, [0, 0, 0]), dist = hA({ CH4: 1.087, NH3: 1.012, H2O: 0.958 }[id]);
        if (id === 'CH4') {
            const ds = [[0, 0, 1], gradDir(109.47, 0), gradDir(109.47, 120), gradDir(109.47, 240)];
            ds.forEach(d => conH(c, 'C', 0.25, d, dist, 'sp³ del C'));
            arcos.push({ c: [0, 0, 0], d1: ds[1], d2: ds[2], txt: '109,5°' });
        } else if (id === 'NH3') {
            const th = 107 * Math.PI / 180, a = -Math.cos(th) / (1 - Math.cos(th)), sb = Math.sqrt((1 - Math.cos(th)) / 1.5), cb = Math.sqrt(1 - sb * sb);
            const ds = [0, 120, 240].map(g => [sb * Math.cos(g * Math.PI / 180), sb * Math.sin(g * Math.PI / 180), -cb]);
            ds.forEach(d => conH(c, 'N', a, d, dist, 'sp³ del N'));
            orb('N', 1 - 3 * a, [0, 0, 1], [0, 0, 0], 'lp', 'par libre (sp³)');
            arcos.push({ c: [0, 0, 0], d1: ds[0], d2: ds[1], txt: '107°' });
            rot.push({ p: [0, 0, 2.0], dx: 70, dy: -60, txt: 'par libre (sp³)', g: 'pl', col: '#c9d6e2' });
            datos = { aEnl: a, aPar: 1 - 3 * a };
        } else {
            const th = 104.5 * Math.PI / 180, a = -Math.cos(th) / (1 - Math.cos(th)), b = (1 - 2 * a) / 2, fi = Math.acos(-b / (1 - b));
            const ds = [1, -1].map(s => [s * Math.sin(th / 2), 0, -Math.cos(th / 2)]), ls = [1, -1].map(s => [0, s * Math.sin(fi / 2), Math.cos(fi / 2)]);
            ds.forEach(d => conH(c, 'O', a, d, dist, 'sp³ del O'));
            ls.forEach(d => orb('O', b, d, [0, 0, 0], 'lp', 'par libre (sp³)'));
            arcos.push({ c: [0, 0, 0], d1: ds[0], d2: ds[1], txt: '104,5°' });
            rot.push({ p: [0, 1.2, 1.6], dx: 70, dy: -60, txt: 'pares libres (sp³)', g: 'pl', col: '#c9d6e2' });
            datos = { aEnl: a, aPar: b };
        }
        rot.push({ p: hv.por(hv.unidad(at[at.length - 1].p), dist * 0.55), dx: 110, dy: 50, txt: `σ ${el}–H: sp³ + 1s`, g: 'sig', col: '#f3cd86' });
    } else if (id === 'BF3') {
        const b = atomo('B', [0, 0, 0]), dist = hA(1.307), ds = [90, 210, 330].map(g => gradDir(90, g));
        ds.forEach(d => { const p = hv.por(d, dist), f = atomo('F', p); orb('B', 1 / 3, d, [0, 0, 0], 'sX', 'sp² del B'); orb('F', 0, hv.por(d, -1), p, 'sX', '2p del F'); en.push([b, f, 1]); });
        orb('B', 0, [0, 0, 1], [0, 0, 0], 'pv', 'p vacío del B');
        arcos.push({ c: [0, 0, 0], d1: ds[1], d2: ds[2], txt: '120°' });
        rot.push({ p: [0, 0, 2.4], dx: 70, dy: -50, txt: 'p vacío del B', g: 'pi', col: '#d9d1fb' });
        rot.push({ p: hv.por(ds[0], dist * 0.5), dx: 80, dy: -40, txt: 'σ B–F: sp² + 2p', g: 'sig', col: '#8fe3d8' });
    } else if (id === 'BeH2') {
        const be = atomo('Be', [0, 0, 0]), dist = hA(1.326);
        [[1, 0, 0], [-1, 0, 0]].forEach(d => conH(be, 'Be', 0.5, d, dist, 'sp del Be'));
        orb('Be', 0, [0, 1, 0], [0, 0, 0], 'pv', 'p vacío'); orb('Be', 0, [0, 0, 1], [0, 0, 0], 'pv', 'p vacío');
        arcos.push({ c: [0, 0, 0], d1: [1, 0, 0], d2: [-1, 0, 0], txt: '180°', perp: [0, 0, 1], solo: 'forma' });
        rot.push({ p: [0, 0, 3.2], dx: 70, dy: -40, txt: 'dos p vacíos', g: 'pi', col: '#d9d1fb' });
        rot.push({ p: [dist * 0.5, 0, 0], dx: 60, dy: 90, txt: 'σ Be–H: sp + 1s', g: 'sig', col: '#f3cd86' });
    } else if (id === 'C2H4') {
        const d = hA(1.339) / 2, c1 = atomo('C', [-d, 0, 0]), c2 = atomo('C', [d, 0, 0]), dCH = hA(1.087), dir = (g) => gradDir(90, g);
        orb('C', 1 / 3, [1, 0, 0], at[c1].p, 'sX', 'sp² (C–C)'); orb('C', 1 / 3, [-1, 0, 0], at[c2].p, 'sX', 'sp² (C–C)'); en.push([c1, c2, 2]);
        [120, 240].forEach(g => conH(c1, 'C', 1 / 3, dir(g), dCH, 'sp² del C')); [60, 300].forEach(g => conH(c2, 'C', 1 / 3, dir(g), dCH, 'sp² del C'));
        orb('C', 0, [0, 0, 1], at[c1].p, 'pi', 'p del C'); orb('C', 0, [0, 0, 1], at[c2].p, 'pi', 'p del C');
        arcos.push({ c: at[c1].p, d1: dir(120), d2: dir(240), txt: '≈ 120°', solo: 'forma' });
        rot.push({ p: [0, 0, 2.3], dx: 60, dy: -90, txt: 'π: los dos p se solapan de lado', g: 'pi', col: '#d9d1fb' });
        rot.push({ p: [0, 0, -2.0], dx: 70, dy: 110, txt: 'π también por debajo del plano', g: 'pi', col: '#d9d1fb' });
        rot.push({ p: [0, 0, 0.2], dx: -60, dy: 150, txt: 'σ C–C: sp² + sp², de frente', g: 'sig', col: '#8fe3d8' });
        rot.push({ p: hv.suma(at[c2].p, hv.por(dir(300), dCH * 0.5)), dx: 100, dy: 30, txt: 'σ C–H: sp² + 1s', g: 'sig', col: '#f3cd86' });
    } else if (id === 'C2H2') {
        const d = hA(1.203) / 2, c1 = atomo('C', [-d, 0, 0]), c2 = atomo('C', [d, 0, 0]), dCH = hA(1.063);
        orb('C', 0.5, [1, 0, 0], at[c1].p, 'sX', 'sp (C–C)'); orb('C', 0.5, [-1, 0, 0], at[c2].p, 'sX', 'sp (C–C)'); en.push([c1, c2, 3]);
        conH(c1, 'C', 0.5, [-1, 0, 0], dCH, 'sp del C'); conH(c2, 'C', 0.5, [1, 0, 0], dCH, 'sp del C');
        [c1, c2].forEach(c => { orb('C', 0, [0, 0, 1], at[c].p, 'pi', 'p_z'); orb('C', 0, [0, 1, 0], at[c].p, 'pi2', 'p_y'); });
        arcos.push({ c: at[c1].p, d1: [1, 0, 0], d2: [-1, 0, 0], txt: '180°', perp: [0, 0, 1], solo: 'forma' });
        rot.push({ p: [0, 0, 2.2], dx: 60, dy: -80, txt: 'π (p<tspan baseline-shift="sub" font-size="12">z</tspan> + p<tspan baseline-shift="sub" font-size="12">z</tspan>)', g: 'pi', col: '#d9d1fb' });
        rot.push({ p: [0, 2.2, 0], dx: 80, dy: 60, txt: tr('segundo π ({o})', { o: 'p<tspan baseline-shift="sub" font-size="12">y</tspan> + p<tspan baseline-shift="sub" font-size="12">y</tspan>' }), g: 'pi', col: '#f0c6f2' });
        rot.push({ p: [-d - dCH * 0.5, 0, 0], dx: -40, dy: 120, txt: 'σ C–H: sp + 1s', g: 'sig', col: '#f3cd86' });
    } else if (id === 'CO2') {
        const d = hA(1.160), c = atomo('C', [0, 0, 0]), o1 = atomo('O', [-d, 0, 0]), o2 = atomo('O', [d, 0, 0]);
        orb('C', 0.5, [-1, 0, 0], [0, 0, 0], 'sX', 'sp del C'); orb('C', 0.5, [1, 0, 0], [0, 0, 0], 'sX', 'sp del C');
        orb('O', 1 / 3, [1, 0, 0], at[o1].p, 'sX', 'sp² del O'); orb('O', 1 / 3, [-1, 0, 0], at[o2].p, 'sX', 'sp² del O');
        orb('C', 0, [0, 1, 0], [0, 0, 0], 'pi2', 'p_y del C'); orb('O', 0, [0, 1, 0], at[o1].p, 'pi2', 'p_y del O');
        orb('C', 0, [0, 0, 1], [0, 0, 0], 'pi', 'p_z del C'); orb('O', 0, [0, 0, 1], at[o2].p, 'pi', 'p_z del O');
        [[-.5, 0, .866], [-.5, 0, -.866]].forEach(u => orb('O', 1 / 3, u, at[o1].p, 'lp', 'par libre (sp²)'));
        [[.5, .866, 0], [.5, -.866, 0]].forEach(u => orb('O', 1 / 3, u, at[o2].p, 'lp', 'par libre (sp²)'));
        en.push([c, o1, 2], [c, o2, 2]);
        arcos.push({ c: [0, 0, 0], d1: [1, 0, 0], d2: [-1, 0, 0], txt: '180°', perp: [0, 0, 1], solo: 'forma' });
        rot.push({ p: [d * 0.5, 0, 2.0], dx: 70, dy: -70, txt: tr('π con {o}', { o: 'p<tspan baseline-shift="sub" font-size="12">z</tspan>' }), g: 'pi', col: '#d9d1fb' });
        rot.push({ p: [-d * 0.5, 2.0, 0], dx: -70, dy: -80, txt: tr('π con {o} (otro plano)', { o: 'p<tspan baseline-shift="sub" font-size="12">y</tspan>' }), g: 'pi', col: '#f0c6f2' });
        rot.push({ p: [-d * 0.5, 0, 0], dx: -30, dy: 150, txt: 'σ C–O: sp + sp²', g: 'sig', col: '#8fe3d8' });
    } else if (id === 'HCN') {
        const dCN = hA(1.156), dCH = hA(1.065), c = atomo('C', [0, 0, 0]), n = atomo('N', [dCN, 0, 0]);
        conH(c, 'C', 0.5, [-1, 0, 0], dCH, 'sp del C');
        orb('C', 0.5, [1, 0, 0], [0, 0, 0], 'sX', 'sp del C'); orb('N', 0.5, [-1, 0, 0], at[n].p, 'sX', 'sp del N'); en.push([c, n, 3]);
        orb('N', 0.5, [1, 0, 0], at[n].p, 'lp', 'par libre (sp)');
        [c, n].forEach(i => { orb(at[i].el, 0, [0, 0, 1], at[i].p, 'pi', 'p_z'); orb(at[i].el, 0, [0, 1, 0], at[i].p, 'pi2', 'p_y'); });
        arcos.push({ c: [0, 0, 0], d1: [1, 0, 0], d2: [-1, 0, 0], txt: '180°', perp: [0, 0, 1], solo: 'forma' });
        rot.push({ p: [dCN * 0.5, 0, 2.2], dx: 50, dy: -80, txt: 'dos π entre C y N', g: 'pi', col: '#d9d1fb' });
        rot.push({ p: [dCN + 2.2, 0, 0], dx: 40, dy: 80, txt: 'par libre (sp)', g: 'pl', col: '#c9d6e2' });
        rot.push({ p: [-dCH * 0.5, 0, 0], dx: -40, dy: 120, txt: 'σ C–H: sp + 1s', g: 'sig', col: '#f3cd86' });
    }
    // centrar la molécula en el visor
    const mn = [0, 1, 2].map(i => Math.min(...at.map(a => a.p[i]))), mx = [0, 1, 2].map(i => Math.max(...at.map(a => a.p[i]))), m = mn.map((v, i) => -(v + mx[i]) / 2);
    at.forEach(a => { a.p = hv.suma(a.p, m); }); orbs.forEach(o => { o.c = hv.suma(o.c, m); });
    arcos.forEach(a => { a.c = hv.suma(a.c, m); }); rot.forEach(r => { r.p = hv.suma(r.p, m); });
    return { at, en, orbs, arcos, rot, datos, ext: Math.max(...at.map(a => Math.hypot(...a.p))) };
}

// Textos de cada molécula. f: fórmula; forma; que: qué orbitales del central encajan; enl: [tipo, enlace, orbitales]
const HIB_MOL = {
    CH4: { nom: 'Metano', f: 'CH₄', chip: 'tetraedro · 109,5°', cen: 'C', hib: 'sp³', reg: 4, pl: 0, forma: 'tetraédrica, con ángulos de 109,5°', que: 'cuatro sp³ que apuntan a los vértices de un tetraedro.',
        enl: [['σ', 'C–H ×4', 'sp³ del C + 1s del H, de frente']], ley: [['sH', 'sp³ del C, hacia los H'], ['h1s', '1s del hidrógeno']],
        porque: '<b>Cuatro enlaces σ iguales.</b> Cada sp³ del C se solapa de frente con el 1s de un H. Como los cuatro sp³ son iguales, los cuatro enlaces también lo son.' },
    NH3: { nom: 'Amoniaco', f: 'NH₃', chip: 'pirámide · 107°', cen: 'N', hib: 'sp³', reg: 4, pl: 1, forma: 'pirámide triangular, con ángulos de unos 107°', que: 'cuatro sp³: tres hacia los H y uno con el par libre.',
        enl: [['σ', 'N–H ×3', 'sp³ del N + 1s del H, de frente'], ['par', 'par libre', 'en un sp³ del N']], ley: [['sH', 'sp³ del N, hacia los H'], ['lp', 'sp³ con el par libre'], ['h1s', '1s del hidrógeno']],
        porque: '<b>¿Por qué 107° y no 109,5°?</b> El par libre ocupa más sitio que un par de enlace y cierra un poco los ángulos, como dice el modelo RPECV. En orbitales, el par libre tiene algo más de carácter s y los enlaces algo menos.' },
    H2O: { nom: 'Agua', f: 'H₂O', chip: 'angular · 104,5°', cen: 'O', hib: 'sp³', reg: 4, pl: 2, forma: 'angular, con un ángulo de 104,5°', que: 'cuatro sp³: dos hacia los H y dos con los pares libres.',
        enl: [['σ', 'O–H ×2', 'sp³ del O + 1s del H, de frente'], ['par', 'pares libres ×2', 'en dos sp³ del O']], ley: [['sH', 'sp³ del O, hacia los H'], ['lp', 'sp³ con los pares libres'], ['h1s', '1s del hidrógeno']],
        porque: '<b>¿Por qué 104,5°?</b> Los dos pares libres cierran todavía más el ángulo que en el amoniaco. En orbitales, los pares libres se quedan con más carácter s y los enlaces con menos.' },
    BF3: { nom: 'Trifluoruro de boro', f: 'BF₃', chip: 'triangular plana · 120°', cen: 'B', hib: 'sp²', reg: 3, pl: 0, forma: 'triangular plana, con ángulos de 120°', que: 'tres sp² en el plano y un p vacío, de pie.',
        enl: [['σ', 'B–F ×3', 'sp² del B + 2p del F, de frente']], ley: [['sX', 'sp² del B y 2p del F'], ['pv', 'p vacío del B']],
        porque: '<b>El B solo tiene tres electrones de valencia.</b> Con tres sp² forma tres enlaces σ y le queda un p vacío. Por eso el BF₃ acepta un par de electrones de otra molécula (es un ácido de Lewis).',
        nota: 'No se dibujan los pares libres de los F.',
        notaUni: 'En realidad los F ceden algo de densidad electrónica al p vacío del B (un π parcial): por eso el enlace B–F (130,7 pm) es más corto que uno sencillo y el BF₃ es un ácido de Lewis más débil que el BCl₃.' },
    BeH2: { nom: 'Hidruro de berilio', f: 'BeH₂', chip: 'lineal · 180°', cen: 'Be', hib: 'sp', reg: 2, pl: 0, forma: 'lineal, con un ángulo de 180°', que: 'dos sp en línea y dos p vacíos.',
        enl: [['σ', 'Be–H ×2', 'sp del Be + 1s del H, de frente']], ley: [['sH', 'sp del Be, hacia los H'], ['h1s', '1s del hidrógeno'], ['pv', 'p vacíos del Be']],
        porque: '<b>Dos regiones, dos sp a 180°.</b> El Be tiene dos electrones de valencia: forma dos enlaces σ y le quedan dos p vacíos.',
        nota: 'Es la molécula del gas; en estado sólido el BeH₂ forma una red.' },
    C2H4: { nom: 'Eteno', f: 'C₂H₄', chip: 'plana · 120°', cen: 'C', hib: 'sp²', reg: 3, pl: 0, forma: 'plana, con ángulos de unos 120° en cada C', que: 'tres sp² en el plano y un p de pie.',
        enl: [['σ', 'C–H ×4', 'sp² del C + 1s del H, de frente'], ['σ', 'C–C', 'sp² + sp², de frente'], ['π', 'C–C', 'p + p, de lado']],
        ley: [['sX', 'sp² que forman el enlace C–C'], ['sH', 'sp² que van a los H'], ['h1s', '1s del hidrógeno'], ['pi', 'p sin mezclar (solapan de lado: π)']],
        porque: '<b>Doble enlace = σ + π.</b> El σ está en el eje C–C; el π, por encima y por debajo del plano. Para que los dos p se solapen tienen que estar paralelos: por eso los seis átomos quedan en el mismo plano.', pi: true },
    C2H2: { nom: 'Etino', f: 'C₂H₂', chip: 'lineal · 180°', cen: 'C', hib: 'sp', reg: 2, pl: 0, forma: 'lineal, con ángulos de 180°', que: 'dos sp en la línea y dos p de pie, perpendiculares entre sí.',
        enl: [['σ', 'C–H ×2', 'sp del C + 1s del H, de frente'], ['σ', 'C–C', 'sp + sp, de frente'], ['π', 'C–C ×2', 'p + p, de lado, en dos planos']],
        ley: [['sX', 'sp que forman el enlace C–C'], ['sH', 'sp que van a los H'], ['h1s', '1s del hidrógeno'], ['pi', 'p<sub>z</sub>: primer π'], ['pi2', 'p<sub>y</sub>: segundo π']],
        porque: '<b>Triple enlace = σ + 2 π.</b> Los dos π están en planos perpendiculares: juntos rodean el eje C–C como un manguito.', pi: true },
    CO2: { nom: 'Dióxido de carbono', f: 'CO₂', chip: 'lineal · 180°', cen: 'C', hib: 'sp', reg: 2, pl: 0, forma: 'lineal, con un ángulo de 180°', que: 'dos sp hacia los O y dos p de pie. Cada O: tres sp² (uno hacia el C y dos con pares libres) y un p.',
        enl: [['σ', 'C–O ×2', 'sp del C + sp² del O, de frente'], ['π', 'C–O ×2', 'p del C + p del O, de lado; uno en cada plano']],
        ley: [['sX', 'sp del C y sp² de los O (σ)'], ['pi', 'p<sub>z</sub>: π con el O de la derecha'], ['pi2', 'p<sub>y</sub>: π con el O de la izquierda'], ['lp', 'pares libres de los O (sp²)']],
        porque: '<b>Dos dobles enlaces en planos perpendiculares.</b> El C usa su p<sub>y</sub> para el π con un O y su p<sub>z</sub> para el π con el otro. Por eso los pares libres de un O están en un plano y los del otro, en el plano perpendicular.', pi: true },
    HCN: { nom: 'Cianuro de hidrógeno', f: 'HCN', chip: 'lineal · 180°', cen: 'C', hib: 'sp', reg: 2, pl: 0, forma: 'lineal, con un ángulo de 180°', que: 'dos sp (hacia el H y hacia el N) y dos p de pie. El N también: un sp hacia el C, otro con su par libre y dos p.',
        enl: [['σ', 'C–H', 'sp del C + 1s del H, de frente'], ['σ', 'C–N', 'sp + sp, de frente'], ['π', 'C–N ×2', 'p + p, de lado, en dos planos'], ['par', 'par libre', 'en un sp del N']],
        ley: [['sX', 'sp del C y del N (σ C–N)'], ['sH', 'sp del C hacia el H'], ['h1s', '1s del hidrógeno'], ['pi', 'p<sub>z</sub>: primer π'], ['pi2', 'p<sub>y</sub>: segundo π'], ['lp', 'sp del N con el par libre']],
        porque: '<b>Triple enlace C≡N = σ + 2 π,</b> como en el etino. El par libre del N está en un sp que apunta hacia fuera, en la misma línea.', pi: true },
};
const HIB_MOLS = Object.keys(HIB_MOL);

// ── Escena que se dibuja ──
function hibEscena() {
    const pr = S.p / 100, esc = { orbs: [], atomos: [], enlaces: [], arcos: [], rot: [], fijo: '' };
    const pon = (o, col, colN, alfa, extra) => { const m = hibMedidas(o, pr); esc.orbs.push(Object.assign(o, { iso: m.iso, ref: m.ref, mx: m.mx, R: S.rep === 'dens' ? m.Rd : m.R, col, colN, alfa }, extra || {})); };
    if (S.paso === 'mezcla') {
        const el = hibEl(), K = hibK(el), a = S.ha / 100, o = hibOrb(el, a, [1, 0, 0]);
        pon(o, S.fase ? HCOL.pos : HCOL.uno, S.fase ? HCOL.neg : HCOL.uno, 1);
        esc.atomos.push({ p: [0, 0, 0], r: 0.14 * K, col: [.85, .87, .9] });
        esc.view = 10.3 / hibZetas(el)[1]; esc.K = K;
    } else if (S.paso === 'conjunto') {
        const el = hibEl(), K = hibK(el), t = HIB_TIPOS[S.ht], X = S.hsep ? 0.9 * K : 0;
        const ds = S.ht === 'sp3' ? [[0, 0, 1], gradDir(109.47, -90), gradDir(109.47, 30), gradDir(109.47, 150)] : S.ht === 'sp2' ? [0, 120, 240].map(g => gradDir(90, g - 90)) : [[1, 0, 0], [-1, 0, 0]];
        const ps = S.ht === 'sp3' ? [] : S.ht === 'sp2' ? [[0, 0, 1]] : [[0, 0, 1], [0, 1, 0]];
        ds.forEach((d, i) => { if (S.uno >= 0 && S.uno !== i) return; const c = hHex(HCOL.pal[i]); pon(hibOrb(el, t.a, d, hv.por(d, X)), S.hfase ? HCOL.pos : c, S.hfase ? HCOL.neg : oscurece(c, .42), 1, { i }); });
        ps.forEach((d, j) => { const i = ds.length + j; if (S.uno >= 0 && S.uno !== i) return; if (S.uno < 0 && !S.hpsin) return; const c = hHex(j ? HCOL.ps2 : HCOL.ps); pon(hibOrb(el, 0, d), S.hfase ? HCOL.pos : c, S.hfase ? HCOL.neg : oscurece(c, .66), S.uno === i ? 1 : .72, { i }); });
        esc.atomos.push({ p: [0, 0, 0], r: 0.2 * K, col: [.85, .87, .9] });
        esc.view = 8.8 / hibZetas(el)[1]; esc.K = K; esc.ds = ds; esc.ps = ps;
        if (S.hang && S.uno < 0) { const r = 0.55 * esc.view;
            if (S.ht === 'sp3') { esc.arcos.push({ c: [0, 0, 0], d1: ds[0], d2: ds[1], r, txt: '109,5°' }, { c: [0, 0, 0], d1: ds[1], d2: ds[2], r, txt: '109,5°' }); }
            else if (S.ht === 'sp2') { esc.arcos.push({ c: [0, 0, 0], d1: ds[0], d2: ds[1], r, txt: '120°' }, { c: [0, 0, 0], d1: ds[1], d2: ds[2], r, txt: '120°' }); }
            else esc.arcos.push({ c: [0, 0, 0], d1: ds[0], d2: ds[1], r, txt: '180°', perp: [0, 1, 0] }); }
        if (S.hsep) esc.fijo = tr('Separados un poco para verlos mejor');
    } else {
        const M = hibMolecula(S.mol), forma = S.hv === 'forma', ver = { sig: S.hsig, pi: S.hpi, pl: S.hpl };
        M.orbs.forEach(o => { const R = HROL[o.rol]; if (forma ? o.rol !== 'lp' || !S.hpl : !ver[R.g]) return;
            const c = hHex(R.col), fase = S.hfase && !forma && o.rol !== 'h1s';
            pon(o, fase ? HCOL.pos : c, fase ? HCOL.neg : oscurece(c, o.rol === 'h1s' ? 1 : o.a === 0 ? .66 : .42), R.alfa, { rolG: R.g }); });
        M.at.forEach(a => esc.atomos.push({ p: a.p, r: forma ? (a.el === 'H' ? 0.6 : 0.85) : (a.el === 'H' ? 0.2 : 0.26), col: HATOMO[a.el], el: a.el }));
        if (forma) M.en.forEach(([i, j, ord]) => {   // barras partidas por la mitad, del color de cada átomo; dobles y triples, en paralelo
            const p = M.at[i].p, q = M.at[j].p, u = hv.unidad(hv.suma(q, hv.por(p, -1))), w = hv.unidad(Math.abs(u[2]) > 0.9 ? hv.cruz(u, [1, 0, 0]) : hv.cruz(u, [0, 0, 1])), z = hv.unidad(hv.cruz(u, w));
            const off = ord === 1 ? [[0, 0]] : ord === 2 ? [[0, .2], [0, -.2]] : [[0, .26], [.23, -.13], [-.23, -.13]], r = ord === 1 ? 0.2 : 0.12, mid = hv.por(hv.suma(p, q), 0.5);
            off.forEach(([a, b]) => { const s = hv.suma(hv.por(w, a), hv.por(z, b)); esc.enlaces.push({ a: hv.suma(p, s), b: hv.suma(mid, s), r, col: HATOMO[M.at[i].el] }, { a: hv.suma(mid, s), b: hv.suma(q, s), r, col: HATOMO[M.at[j].el] }); });
        });
        esc.view = 0.8 * M.ext + 2.5; esc.K = 1; esc.M = M;
        esc.arcos = M.arcos.filter(a => forma || !a.solo).map(a => Object.assign({ r: forma ? 1.15 : 1.4 }, a));
        if (!forma) esc.rot = M.rot.filter(r => ver[r.g]); else esc.etiquetas = true;
    }
    if (S.paso === 'molecula') { let ro = 0; esc.orbs.forEach(o => { if (o.alfa > .4) ro = Math.max(ro, Math.hypot(...o.c) + o.R / 1.08); }); esc.view = Math.max(esc.view, 0.8 * ro); }
    let Rb = esc.view * 0.6; esc.orbs.forEach(o => { Rb = Math.max(Rb, Math.hypot(...o.c) + o.R); }); esc.atomos.forEach(a => { Rb = Math.max(Rb, Math.hypot(...a.p) + a.r * 1.05); });
    esc.Rb = Math.min(Rb, esc.view * 3);
    return esc;
}
const hibClave = () => [S.paso, S.hel, +S.ha.toFixed(3), S.ht, S.mol, S.hv, S.hsep, S.hpsin, S.hfase, S.fase, S.hsig, S.hpi, S.hpl, S.uno, S.p, S.rep].join('_');
let _hEsc = null, _hClave = '';
function hibEscenaActual() { const k = hibClave(); if (k !== _hClave) { _hEsc = hibEscena(); _hClave = k; } return _hEsc; }

// ── Panel izquierdo ──
function hibIzq() {
    const uni = S.nivel === 'uni', el = hibEl();
    let h = `<div class="pasos" role="group" aria-label="${tr('Paso')}">${HIB_PASOS.map((p, i) => `<button type="button" data-set="paso" data-val="${p}" aria-pressed="${S.paso === p}"><i>${i + 1}</i>${tr(['Mezcla', 'Conjunto', 'Molécula'][i])}</button>`).join('')}</div>`;
    const elem = `<p class="tit">${tr('Átomo')}</p><div class="elem"><button type="button" class="b" data-paso="hel" data-d="-1" aria-label="${tr('Átomo anterior')}" ${S.hel <= 0 ? 'disabled' : ''}>◀</button><div class="elem-c"><span id="el-sim">${el}</span><span id="el-nom">${tr(HIB_NOM[el])} · ${tr('2s y 2p de Slater')}</span></div><button type="button" class="b" data-paso="hel" data-d="1" aria-label="${tr('Átomo siguiente')}" ${S.hel >= HIB_EL.length - 1 ? 'disabled' : ''}>▶</button></div>`;
    if (S.paso === 'mezcla') {
        h += elem + `<div class="sep"></div><p class="tit">${tr('Mezcla de un 2s con un 2p')}</p>
          <div class="mezcla"><div class="val"><b id="hm-nom"></b><span id="hm-pc"></span></div>${hibRiel()}</div>
          <p class="nota" style="margin:6px 0 0">${tr('Arrastra: se queda pegado en sp³, sp² y sp. Flechas: de 1 en 1 %; teclas 1, 2 y 3: sp³, sp² y sp.')}</p>
          <div class="fila" style="margin-top:10px"><button type="button" class="btn pri" style="flex:1" data-hacc="anima" id="hm-anima">${hibAnim.on ? '❚❚ ' + tr('Parar') : '▶ ' + tr('Mezclar despacio')}</button><button type="button" class="btn" data-hacc="paso" title="${tr('Avanza un 5 % de s')}">⏭ ${tr('Paso')}</button></div>`;
    } else if (S.paso === 'conjunto') {
        const t = HIB_TIPOS[S.ht], n = t.n + 1, ps = 3 - t.n, sub = ['x', 'y', 'z'];
        const items = Array.from({ length: n }, (_, i) => [HCOL.pal[i], `${t.nom} · ${i + 1}`, Math.round(t.a * 100) + ' % s']).concat(Array.from({ length: ps }, (_, j) => [j ? HCOL.ps2 : HCOL.ps, `p<sub>${sub[2 - j]}</sub> ${tr('sin mezclar')}`, '0 % s']));
        h += elem + `<div class="sep"></div><p class="tit">${tr('Tipo de mezcla')}</p>
          <div class="seg ancho" role="group" aria-label="${tr('Tipo de mezcla')}">${Object.keys(HIB_TIPOS).map(k => `<button type="button" data-set="ht" data-val="${k}" aria-pressed="${S.ht === k}">${HIB_TIPOS[k].nom}</button>`).join('')}</div>
          <div class="fila chks" style="margin-top:12px">
            <label class="chk"><input type="checkbox" data-chk="hang"><span>${tr('Ángulos')}</span></label>
            <label class="chk" ${ps ? '' : 'style="opacity:.5"'}><input type="checkbox" data-chk="hpsin" ${ps ? '' : 'disabled'}><span>${tr('p sin mezclar')}</span></label>
            <label class="chk"><input type="checkbox" data-chk="hsep"><span>${tr('Separar')}</span></label>
            <label class="chk"><input type="checkbox" data-chk="hfase"><span>${tr('Colorear por fase')}</span></label></div>
          <div class="sep"></div><p class="tit">${tr('Ver uno a uno')} ${S.uno >= 0 ? `<button type="button" class="btn mini" data-hu="-1" style="float:right">${tr('Ver todos')}</button>` : ''}</p>
          <div class="subs">${items.map(([c, t1, t2], i) => `<button type="button" data-hu="${i}" aria-pressed="${S.uno === i}"><b><span class="llave" style="background:${c}"></span></b><span style="color:var(--ink)">${t1}</span><em>${t2}</em></button>`).join('')}</div>`;
    } else {
        const M = HIB_MOL[S.mol], forma = S.hv === 'forma', tienePi = !!M.pi, pv = ['BF3', 'BeH2'].includes(S.mol), pl = hibMolecula(S.mol).orbs.some(o => o.rol === 'lp');
        h += `<p class="tit">${tr('Molécula')}</p><div class="mols">${HIB_MOLS.map(m => `<button type="button" data-set="mol" data-val="${m}" aria-pressed="${S.mol === m}">${HIB_MOL[m].f}</button>`).join('')}</div>
          <div class="sep"></div><p class="tit">${tr('Qué se ve')}</p>
          <div class="seg ancho" role="group" aria-label="${tr('Qué se ve')}"><button type="button" data-set="hv" data-val="forma" aria-pressed="${forma}">1 · ${tr('Forma')}</button><button type="button" data-set="hv" data-val="orb" aria-pressed="${!forma}">2 · ${tr('Orbitales')}</button></div>
          <div class="fila chks" style="margin-top:10px">
            <label class="chk" ${forma ? 'style="opacity:.5"' : ''}><input type="checkbox" data-chk="hsig" ${forma ? 'disabled' : ''}><span>${tr('Enlaces σ')}</span></label>
            <label class="chk" ${forma || !(tienePi || pv) ? 'style="opacity:.5"' : ''}><input type="checkbox" data-chk="hpi" ${forma || !(tienePi || pv) ? 'disabled' : ''}><span>${pv ? tr('p vacíos') : S.mol === 'C2H4' ? tr('Enlace π') : tr('Enlaces π')}</span></label>
            <label class="chk" ${pl ? '' : 'style="opacity:.5"'}><input type="checkbox" data-chk="hpl" ${pl ? '' : 'disabled'}><span>${tr('Pares libres')}</span></label>
            <label class="chk" ${forma ? 'style="opacity:.5"' : ''}><input type="checkbox" data-chk="hfase" ${forma ? 'disabled' : ''}><span>${tr('Colorear por fase')}</span></label></div>`;
    }
    $('#sec-hib').innerHTML = h;
    $$('#sec-hib [data-chk]').forEach(c => { c.checked = !!S[c.dataset.chk]; });
    if (S.paso === 'mezcla') { hibPintaRiel(); hibMontaRiel(); }
}
function hibRiel() {
    const x = (v) => (v / 50 * 100).toFixed(2) + '%';
    return `<div class="riel" id="riel">
      <div class="pista"></div>${HIB_MUESCAS.map(m => `<div class="mu" style="left:${x(m[0])}"></div>`).join('')}
      <span class="ext" style="left:-4px">${tr('p puro')}</span>
      ${HIB_MUESCAS.map((m, i) => `<div class="et" data-mu="${i}" style="left:${m[0] === 50 ? 'calc(100% - 8px)' : x(m[0])}">${m[1]}<small>${Math.round(m[0])} %</small></div>`).join('')}
      <div class="mano" id="riel-mano" tabindex="0" role="slider" aria-label="${tr('Carácter s')}" aria-valuemin="0" aria-valuemax="50"></div></div>`;
}
// Lo que cambia al mover el deslizador, sin rehacer el panel (que cortaría el arrastre)
function hibPintaRiel() {
    const m = $('#riel-mano'); if (!m) return; const pc = S.ha, nom = hibNombreMezcla(pc), uni = S.nivel === 'uni';
    m.style.left = (pc / 50 * 100).toFixed(2) + '%'; m.setAttribute('aria-valuenow', Math.round(pc)); m.setAttribute('aria-valuetext', `${coma(pc, 0)} % s` + (nom ? ' · ' + nom : ''));
    $$('#riel .et').forEach((e, i) => e.classList.toggle('on', Math.abs(HIB_MUESCAS[i][0] - pc) < 0.05));
    $('#hm-nom').innerHTML = hibNombreHTML(pc, uni);
    $('#hm-pc').textContent = `${coma(pc, pc % 1 ? 1 : 0)} % s · ${coma(100 - pc, pc % 1 ? 1 : 0)} % p`;
}
function hibNombreHTML(pc, uni) {
    const nom = hibNombreMezcla(pc); if (nom) return nom;
    if (uni) return `sp<sup>${coma((100 - pc) / pc, 2)}</sup>`;
    return `<span style="font-size:19px">${tr('mezcla con {p} % de s', { p: coma(pc, 0) })}</span>`;
}
function hibFijaHa(v, imanta) {
    v = Math.min(50, Math.max(0, v));
    if (imanta) for (const [m] of HIB_MUESCAS) if (Math.abs(v - m) < 1.6) v = m;
    S.ha = Math.round(v * 1000) / 1000; hibPintaRiel(); hibDerVivo(); cambiaVista();
}
function hibMontaRiel() {
    const riel = $('#riel'), mano = $('#riel-mano'); if (!riel) return;
    const valor = (ev) => { const r = riel.getBoundingClientRect(); return (ev.clientX - r.left) / r.width * 50; };
    riel.addEventListener('pointerdown', (ev) => { if (ev.button > 0) return; ev.preventDefault(); hibAnim.para(); riel.setPointerCapture(ev.pointerId); riel.dataset.arr = '1'; hibFijaHa(valor(ev), true); mano.focus({ preventScroll: true }); });
    riel.addEventListener('pointermove', (ev) => { if (riel.dataset.arr) hibFijaHa(valor(ev), true); });
    const fin = () => { if (riel.dataset.arr) { delete riel.dataset.arr; sincroniza(); } };
    riel.addEventListener('pointerup', fin); riel.addEventListener('pointercancel', fin);
    mano.addEventListener('keydown', (ev) => {
        const k = ev.key; let v = null;
        if (k === 'ArrowRight' || k === 'ArrowUp') v = Math.floor(S.ha + 1e-6) + 1; else if (k === 'ArrowLeft' || k === 'ArrowDown') v = Math.ceil(S.ha - 1e-6) - 1;
        else if (k === 'PageUp') v = S.ha + 5; else if (k === 'PageDown') v = S.ha - 5; else if (k === 'Home') v = 0; else if (k === 'End') v = 50;
        if (v == null) return; ev.preventDefault(); hibAnim.para(); hibFijaHa(v, false); clearTimeout(hibMontaRiel.t); hibMontaRiel.t = setTimeout(sincroniza, 400);
    });
}
// «Mezclar despacio»: del p puro a la mezcla elegida, en 4 s (paso a paso con «Paso»)
const hibAnim = {
    on: false, t0: 0, a0: 0, a1: 25,
    empieza() { this.a1 = S.ha > 0.5 ? S.ha : 25; this.a0 = 0; if (MOV_RED) { S.ha = this.a1; sincroniza(); return; } this.on = true; this.t0 = performance.now(); S.ha = 0; sincroniza(); requestAnimationFrame(() => this.cuadro()); },
    cuadro() { if (!this.on) return; const u = Math.min(1, (performance.now() - this.t0) / 4000), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        S.ha = this.a0 + (this.a1 - this.a0) * e; hibPintaRiel(); hibDerVivo(); cambiaVista();
        if (u >= 1) { this.on = false; S.ha = this.a1; sincroniza(); } else requestAnimationFrame(() => this.cuadro()); },
    para() { if (this.on) { this.on = false; const b = $('#hm-anima'); if (b) b.innerHTML = '▶ ' + tr('Mezclar despacio'); } },
};
function hibPasoMas() { hibAnim.para(); const v = Math.floor(S.ha / 5 + 1e-6) * 5 + 5; S.ha = v > 50 ? 0 : v; sincroniza(); }

// ── Panel derecho ──
function hibGrafica(a, el, W, H, fs) {
    const L = 5.2 * hibK(el), N = 240, s = hibOrb(el, 1, [1, 0, 0]), p = hibOrb(el, 0, [1, 0, 0]), cs = Math.sqrt(a), cp = Math.sqrt(1 - a);
    const xs = [], Sv = [], Pv = [], Tv = [];
    for (let i = 0; i <= N; i++) { const x = -L + 2 * L * i / N; xs.push(x); const vs = cs * hibPsi(s, x, 0, 0), vp = cp * hibPsi(p, x, 0, 0); Sv.push(vs); Pv.push(vp); Tv.push(vs + vp); }
    const pmax = hibPsi(hibOrb(el, 0.5, [1, 0, 0]), 1.2 / hibZetas(el)[1], 0, 0) * 1.12;   // escala fija: la curva crece o mengua al mover el deslizador
    const mx = Math.max(pmax, ...Tv.map(Math.abs)), X = (x) => 30 + (x + L) / (2 * L) * (W - 40), Y = (v) => H / 2 - 8 - v / mx * (H / 2 - 22);
    const camino = (arr) => arr.map((v, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)},${Y(v).toFixed(1)}`).join('');
    const area = (f, col, op) => `<path d="M${X(-L)},${Y(0)} ${Tv.map((v, i) => `L${X(xs[i]).toFixed(1)},${Y(f(v, 0)).toFixed(1)}`).join(' ')} L${X(L)},${Y(0)}Z" fill="${col}" opacity="${op}"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" font-size="${fs}" role="img" aria-label="${tr('ψ a lo largo del eje x')}">
      ${S.fase ? area(Math.max, '#e36a26', .18) + area(Math.min, '#1a5cad', .22) : ''}
      <line x1="${X(-L)}" x2="${X(L)}" y1="${Y(0)}" y2="${Y(0)}" stroke="#9aa8b3"/><line x1="${X(0)}" x2="${X(0)}" y1="12" y2="${H - 26}" stroke="#cfd8e0"/>
      <path d="${camino(Sv)}" fill="none" stroke="#6a7b88" stroke-width="2" stroke-dasharray="5 4"/>
      <path d="${camino(Pv)}" fill="none" stroke="#8f7bd0" stroke-width="2" stroke-dasharray="5 4"/>
      <path d="${camino(Tv)}" fill="none" stroke="#14212d" stroke-width="2.6"/>
      <text x="${X(0) + 4}" y="${H - 8}" fill="#4a5b68">${tr('núcleo')}</text><text x="${W - 6}" y="${H - 8}" fill="#4a5b68" text-anchor="end" font-style="italic">x</text>
      <text x="${X(-L) + 2}" y="${H - 8}" fill="#4a5b68">−${coma(L * A0_PM, 0)} pm</text>
    </svg>`;
}
const hibLeyGraf = (a) => `<div class="ley"><span style="color:#6a7b88">- - ${coma(Math.sqrt(a), 2)}·2s</span><span style="color:#8f7bd0">- - ${coma(Math.sqrt(1 - a), 2)}·2p</span><span>—— ${tr('suma')}</span></div>`;
function hibDer() {
    const uni = S.nivel === 'uni', el = hibEl(); let h = '';
    if (S.paso === 'mezcla') {
        h += `<p class="tit">${tr('Datos del híbrido')}</p>
          <div class="nombre"><span id="hd-nom"></span><span class="chip" title="${tr('Orbitales de tipo Slater con Z efectiva')}">${el} · ${tr('aproximado')}</span></div>
          <div class="formula" id="hd-form"></div>
          <table class="d"><tr><td>${tr('Carácter s')}</td><td id="hd-s"></td></tr><tr><td>${tr('Carácter p')}</td><td id="hd-p"></td></tr><tr><td>${tr('Ángulo entre híbridos iguales')}</td><td id="hd-ang"></td></tr></table>
          <div class="solo-uni"><div class="form" style="margin-top:6px">${tex('\\cos\\theta = -\\dfrac{a}{1-a}')}</div><p class="nota" style="margin:4px 0 0">${tr('a: fracción de s de cada híbrido. Con a = ¼, ⅓ y ½ salen 109,5°, 120° y 180°; mueve el deslizador y el ángulo cambia con ella.')}</p></div>
          <div class="g-cab"><b>${tr('ψ a lo largo del eje x')}</b><button type="button" class="amp" data-amp="hib" aria-label="${tr('Ampliar la gráfica')}" title="${tr('Ampliar')}">⤢</button></div>
          <div class="graf" id="hd-graf"></div><div id="hd-ley"></div>
          <ul class="leer"><li>${tr('<b>Delante del núcleo</b> el 2s y el 2p tienen el mismo signo: <b>se suman</b> y sale el lóbulo grande.')}</li>
            <li>${tr('<b>Detrás</b> tienen signo contrario: <b>se restan</b> y queda un lóbulo pequeño, de fase opuesta.')}</li>
            <li>${tr('Más s: lóbulo más gordo y más corto; más p: más alargado.')}</li></ul>
          <div class="idea">${tr('<b>Ojo:</b> el átomo no «se hibrida» para tener esta forma. Mezclar es una forma de <b>describir</b> con orbitales la geometría que ya tiene la molécula.')}</div>`;
        $('#der').innerHTML = h; hibDerVivo(); return;
    }
    if (S.paso === 'conjunto') {
        const t = HIB_TIPOS[S.ht], n = t.n + 1, ps = 3 - t.n;
        const forma = { sp3: 'tetraédrica', sp2: 'triangular plana', sp: 'lineal' }[S.ht];
        h += `<p class="tit">${tr('Datos del conjunto')}</p>
          <div class="nombre"><span>${n} ${t.nom}${ps ? ` + ${ps} p` : ''}</span><span class="chip">${el}</span></div>
          <table class="d"><tr><td>${tr('Ángulo entre híbridos')}</td><td>${decTxt(t.ang)}</td></tr><tr><td>${tr('Forma que describen')}</td><td>${tr(forma)}</td></tr>
            <tr><td>${tr('p sin mezclar')}</td><td>${ps === 0 ? tr('ninguno') : ps === 1 ? tr('perpendicular al plano') : tr('dos, perpendiculares entre sí')}</td></tr>
            <tr class="solo-uni"><td>${tr('Fracción de s')} (a)</td><td>${S.ht === 'sp3' ? '¼' : S.ht === 'sp2' ? '⅓' : '½'}</td></tr></table>
          <p class="tit sub">${tr('Recuento de orbitales')}</p>${hibCajas(el, t, n, ps)}
          <p class="flecha-c">${tr('Entran {n} ({s}), salen {n} {t}.', { n, t: t.nom, s: tr(['', 'un s y un p', 'un s y dos p', 'un s y tres p'][t.n]) })}${ps ? ' ' + (ps === 1 ? tr('Queda un p.') : tr('Quedan dos p.')) : ''}</p>
          ${['C', 'B', 'Be'].includes(el) ? `<p class="nota" style="margin:2px 0 0">${tr('En los libros esto se cuenta como dos pasos: «promoción» de un electrón del 2s al 2p y después hibridación. Aquí solo se cuentan orbitales: el átomo no da esos pasos.')}</p>` : ''}
          <div class="porque">${{
              sp3: tr('<b>¿Por qué 109,5°?</b> Cuatro orbitales iguales hechos con un s y tres p solo pueden ser independientes si apuntan a los vértices de un tetraedro. Por qué la molécula tiene esa forma lo explica el modelo RPECV; los híbridos la describen con orbitales.'),
              sp2: tr('<b>¿Por qué 120°?</b> Tres orbitales iguales hechos con un s y dos p solo pueden ser independientes si se reparten el plano a 120°. Por qué la molécula tiene esa forma lo explica el modelo RPECV; los híbridos la describen con orbitales.'),
              sp: tr('<b>¿Por qué 180°?</b> Dos orbitales iguales hechos con un s y un p solo pueden ser independientes si apuntan en sentidos opuestos. Por qué la molécula tiene esa forma lo explica el modelo RPECV; los híbridos la describen con orbitales.') }[S.ht]}
            <div class="solo-uni" style="margin-top:6px">${tex(`\\cos\\theta = -\\dfrac{a}{1-a} = ${S.ht === 'sp3' ? '-\\tfrac{1}{3}' : S.ht === 'sp2' ? '-\\tfrac{1}{2}' : '-1'}`)}<p class="nota" style="margin:4px 0 0">${tr('Sale de que dos híbridos distintos sean ortogonales: ⟨h₁|h₂⟩ = a + (1 − a) cos θ = 0.')}</p></div></div>
          <div class="idea">${{ sp3: tr('<b>No sobra ningún p:</b> con sp³ solo hay enlaces sencillos, σ (paso 3, metano).'), sp2: tr('<b>El p que sobra</b> es el que formará el enlace π del doble enlace (paso 3, eteno).'), sp: tr('<b>Los dos p que sobran</b> forman los dos π del triple enlace (paso 3, etino) o los de los dos dobles enlaces del CO₂.') }[S.ht]}</div>`;
        $('#der').innerHTML = h; return;
    }
    const M = HIB_MOL[S.mol], mol = hibMolecula(S.mol), forma = S.hv === 'forma';
    h += `<p class="tit">${tr(M.nom)}</p><div class="nombre"><span>${M.f}</span><span class="chip">${tr(M.chip)}</span></div>`;
    if (forma) {
        h += `<p class="nota" style="margin:0 0 6px"><b>${tr('1.º')} ${tr('la forma')}:</b> ${tr(M.forma)}.</p>
          <table class="d"><tr><td>${tr('Átomo central')}</td><td>${M.cen}</td></tr><tr><td>${tr('Regiones de electrones')}</td><td>${M.reg}</td></tr><tr><td>${tr('Pares libres del central')}</td><td>${M.pl}</td></tr><tr><td>${tr('Forma')}</td><td>${tr(M.chip)}</td></tr></table>
          <p class="nota" style="margin-top:10px"><b>${tr('2.º')}</b> ${tr('¿Qué orbitales del {c} apuntan así?', { c: M.cen })}</p>
          <button type="button" class="btn pri" style="width:100%" data-set="hv" data-val="orb">${tr('Ver los orbitales')} →</button>
          <p class="nota" style="margin-top:10px">${tr('La forma va primero: la molécula no tiene esta forma porque el átomo «se hibride»; los híbridos son una manera de describirla.')}</p>`;
    } else {
        h += `<p class="nota" style="margin:0 0 6px">${tr('1.º la forma: {f}. 2.º ¿qué orbitales del {c} apuntan así? {q}', { f: tr(M.forma), c: M.cen, q: tr(M.que).replace(/^./, (x) => x.toUpperCase()) })}</p>
          <table class="enl">${M.enl.map(([t, e, d]) => `<tr><td><span class="tipo ${t === 'π' ? 'p' : t === 'par' ? 'l' : 's'}">${t === 'par' ? '··' : t}</span>${tr(e)}</td><td>${tr(d)}</td></tr>`).join('')}</table>
          <p class="tit sub">${tr('Leyenda')}</p>
          <div class="ley" style="flex-direction:column;gap:4px">${M.ley.map(([r, t]) => { const R = HROL[r]; return `<span><span class="llave" style="background:${R.col};${R.alfa < 1 ? 'opacity:' + Math.max(.55, R.alfa) + ';' : ''}${r === 'h1s' ? 'border:1px solid #9aa8b3' : ''}"></span>${tr(t)}</span>`; }).join('')}</div>
          <div class="porque">${tr(M.porque)}</div>`;
        if (mol.datos) {
            h += `<div class="solo-bach"><p class="nota" style="margin-top:8px">${tr('En los libros de 2.º de Bachillerato se dice que el {c} es sp³: los cuatro orbitales, uno por región.', { c: M.cen })}</p></div>`;
            h += `<div class="solo-uni"><table class="d" style="margin-top:8px"><tr><td>${tr('Carácter s de cada enlace')}</td><td>${coma(mol.datos.aEnl * 100, 0)} %</td></tr><tr><td>${tr('Carácter s de cada par libre')}</td><td>${coma(mol.datos.aPar * 100, 0)} %</td></tr></table>
              <p class="nota">${tr('Regla de Bent: el carácter s se va a los orbitales que no enlazan o que enlazan con átomos menos electronegativos; aquí, a los pares libres, y los enlaces quedan con más p. Con cos θ = −a/(1−a) y el ángulo medido sale a; así se dibujan aquí.')}</p></div>`;
        }
        if (S.mol === 'CH4' || S.mol === 'H2O') h += `<p class="nota solo-uni">${S.mol === 'CH4' ? tr('El espectro fotoelectrónico del CH₄ tiene dos bandas de valencia (≈ 14 y 23 eV), no una: cuatro sp³ iguales describen bien la forma, pero no son estados que se midan.') : tr('En el espectro fotoelectrónico, los dos pares libres del agua salen con energías distintas: los dos sp³ iguales son una simplificación que describe bien la forma.')}</p>`;
        if (M.pi) h += `<p class="nota" style="margin-top:8px">${tr('El π se ve como dos p que se solapan, sin fundirlos: así lo cuenta el modelo de enlace de valencia de 2.º de Bachillerato.')}<span class="solo-uni"> ${tr('En el modelo de orbitales moleculares los dos p forman un único orbital π que abarca los dos átomos.')}</span></p>`;
        if (M.nota) h += `<p class="nota">${tr(M.nota)}</p>`;
        if (M.notaUni) h += `<p class="nota solo-uni">${tr(M.notaUni)}</p>`;
    }
    $('#der').innerHTML = h;
}
// Datos del híbrido que cambian con el deslizador
function hibDerVivo() {
    if (S.paso !== 'mezcla' || !$('#hd-nom')) return;
    const a = S.ha / 100, pc = S.ha, uni = S.nivel === 'uni', nom = hibNombreMezcla(pc), sub = nom ? nom : 'h';
    $('#hd-nom').innerHTML = hibNombreHTML(pc, uni);
    $('#hd-form').innerHTML = `ψ<sub>${sub}</sub> = ${coma(Math.sqrt(a), 2)} · ψ<sub>2s</sub> + ${coma(Math.sqrt(1 - a), 2)} · ψ<sub>2p<sub>x</sub></sub>`;
    $('#hd-s').textContent = coma(pc, pc % 1 ? 1 : 0) + ' %'; $('#hd-p').textContent = coma(100 - pc, pc % 1 ? 1 : 0) + ' %';
    $('#hd-ang').textContent = pc <= 0.05 ? '90° (' + tr('dos p') + ')' : grados(hibAngulo(a));
    $('#hd-graf').innerHTML = hibGrafica(a, hibEl(), 340, 165, 15); $('#hd-ley').innerHTML = hibLeyGraf(a);
    const t = $('.mini-tira'); if (t) { $('#hm-c1').textContent = '· ' + coma(Math.sqrt(a), 2); $('#hm-c2').textContent = '· ' + coma(Math.sqrt(1 - a), 2); $('#hm-res').innerHTML = nom || (uni ? hibNombreHTML(pc, true) : '<small>' + coma(pc, 0) + ' % s</small>'); }
}
// Cajitas: configuración del átomo y orbitales después de mezclar (recuento, sin «promoción» como paso)
function hibCajas(el, t, n, ps) {
    const e = HIB_VAL[el], cj = (txt, cls = '', st = '') => `<span class="caja ${cls}" style="${st}">${txt}</span>`, fl = (k) => k === 2 ? '↑↓' : k === 1 ? '↑' : '';
    const pe = e - 2, p = [0, 0, 0]; for (let i = 0; i < pe; i++) p[i % 3]++;
    const h = new Array(n).fill(0), q = new Array(ps).fill(0); let r = e;
    for (let i = 0; i < n && r; i++, r--) h[i] = 1; for (let i = 0; i < ps && r; i++, r--) q[i] = 1; for (let i = 0; i < n && r; i++, r--) h[i] = 2; for (let i = 0; i < ps && r; i++, r--) q[i] = 2;
    const conf = `2s² 2p${pe ? ['', '¹', '²', '³', '⁴'][pe] : '⁰'}`;
    return `<div class="cajas"><span class="r">${el} (${conf})</span><span class="fila-c">${cj('↑↓')}<span class="caja-t">2s</span>${p.map(k => cj(fl(k))).join('')}<span class="caja-t">2p</span></span>
      <span class="r">${tr('Mezclados')}</span><span class="fila-c">${h.map((k, i) => cj(fl(k), 'h', `background:${HCOL.pal[i]}`)).join('')}<span class="caja-t">${t.nom}</span>${q.map(k => cj(fl(k), 'p')).join('')}${ps ? '<span class="caja-t">p</span>' : ''}</span></div>`;
}

// ── Capa de rótulos del visor (SVG) ──
let _hibMed = null;
const hibMedidor = () => _hibMed || (_hibMed = document.createElement('canvas').getContext('2d'));
function hibOverlay(exporta) {
    const esc = hibEscenaActual(), B = baseCamara(S.yaw, S.pitch), w = V.w, h = V.h, view = esc.view / S.zoom, sc = Math.min(w, h) / 2 / view, cx = w / 2, cy = h / 2;
    const claro = S.fondo === 'blanco', tinta = claro ? '#34424e' : '#c9d6e2', fuerte = claro ? '#14212d' : '#ffffff', contorno = claro ? '#ffffff' : '#0e161f', proy = document.body.classList.contains('proy') && !exporta;
    const fs = proy ? 22 : Math.min(w, h) < 380 ? 14 : 16, F = 'Inter,Segoe UI,system-ui,-apple-system,Roboto,Helvetica Neue,Arial,sans-serif';
    const pr = (p) => [cx + hv.punto(p, B.R) * sc, cy - hv.punto(p, B.U) * sc];
    const txt = (x, y, t, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.fs || fs}" font-weight="${o.fw || 600}" text-anchor="${o.anc || 'start'}" fill="${claro && o.col ? '#34424e' : o.col || fuerte}" paint-order="stroke" stroke="${contorno}" stroke-width="4" stroke-opacity=".85">${Array.isArray(t) ? t.map((l, i) => i ? `<tspan x="${x.toFixed(1)}" dy="${Math.round((o.fs || fs) * 1.22)}">${l}</tspan>` : l).join('') : t}</text>`;
    const lin = (pts, col, w2 = 1.4, op = .85, dash) => `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${claro ? '#34424e' : col}" stroke-width="${w2}" opacity="${op}" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
    let s = '';
    if (S.paso === 'mezcla' && S.ejes) [['x', [1, 0, 0]], ['y', [0, 1, 0]], ['z', [0, 0, 1]]].forEach(([t, d]) => {
        const L = view * 0.78, a = pr(hv.por(d, L)), b = pr(hv.por(d, -L)); s += lin([b, a], tinta, 1.1, .5, '4 5');
        const dx = a[0] - cx, dy = a[1] - cy, m = Math.hypot(dx, dy); if (m > 14) s += `<text x="${(a[0] + dx / m * 12).toFixed(1)}" y="${(a[1] + dy / m * 12 + 5).toFixed(1)}" font-size="${fs + 1}" font-style="italic" font-family="Cambria Math,STIX Two Math,Times New Roman,serif" fill="${tinta}" text-anchor="middle">${t}</text>`;
    });
    // ángulos
    esc.arcos.forEach(ar => {
        const a = hv.unidad(ar.d1), b = hv.unidad(ar.d2), ang = Math.acos(Math.max(-1, Math.min(1, hv.punto(a, b)))), r = ar.r || 0.55 * esc.view, pts = [];
        let mid;
        if (ang > 3.1) { const pp = hv.unidad(ar.perp || [0, 0, 1]); for (let i = 0; i <= 32; i++) { const t = Math.PI * i / 32; pts.push(pr(hv.suma(ar.c, hv.por(hv.suma(hv.por(a, Math.cos(t)), hv.por(pp, Math.sin(t))), r)))); } mid = pp; }
        else { for (let i = 0; i <= 28; i++) { const t = i / 28, sn = Math.sin(ang), k1 = Math.sin((1 - t) * ang) / sn, k2 = Math.sin(t * ang) / sn; pts.push(pr(hv.suma(ar.c, hv.por(hv.suma(hv.por(a, k1), hv.por(b, k2)), r)))); } mid = hv.unidad(hv.suma(a, b)); }
        s += lin(pts, '#ffffff', 2, .95);
        const q = pr(hv.suma(ar.c, hv.por(mid, r + (S.paso === 'molecula' && S.hv === 'forma' ? 0.2 : 0.12) * esc.view))); s += txt(q[0], q[1] + 7, decTxt(ar.txt), { fs: fs + 4, fw: 700, anc: 'middle' });
    });
    // Colocador de rótulos: mide el texto, lo pasa al otro lado o lo parte en dos líneas si no cabe,
    // y lo aparta de los botones del visor y de los demás rótulos
    const med = hibMedidor(), lh = Math.round(fs * 1.22);
    const ancho = (t, f = fs) => { med.font = `600 ${f}px ${F}`; return med.measureText(t.replace(/<[^>]+>/g, '')).width; };
    const solapa = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    const parte = t => {   // dos líneas, cortando tras «, » o «: » o en el espacio más cercano a la mitad (fuera de etiquetas)
        const plano = t.replace(/<[^>]+>/g, '').length, cand = [];
        let dentro = 0, n = 0;
        for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '<') dentro++; else if (c === '>') { dentro--; continue; } if (dentro) continue; n++;
            if (c === ' ') cand.push({ i, n, peso: /[,:]/.test(t[i - 1]) ? 0.6 : 1 }); }
        if (!cand.length) return [t];
        const m = cand.reduce((a, b) => Math.abs(b.n - plano / 2) * b.peso < Math.abs(a.n - plano / 2) * a.peso ? b : a);
        return [t.slice(0, m.i), t.slice(m.i + 1)];
    };
    const cajas = [], ymin = Q.get('desde') === 'lewis' ? 84 : 26;
    if (!exporta) { const sv = document.getElementById('ovs'), o = sv && sv.getBoundingClientRect();   // botones del visor y tira de arriba
        if (o) document.querySelectorAll('.vis-bot, #vis-extra > *').forEach(el => { if (!el.offsetParent) return; const r = el.getBoundingClientRect(); if (r.width && r.height) cajas.push([r.left - o.left - 8, r.top - o.top - 8, r.right - o.left + 8, r.bottom - o.top + 8]); }); }
    let fijo = null;
    if (esc.fijo) {   // rótulo fijo abajo a la izquierda: en dos líneas si choca con los botones
        const bot = cajas[0] && cajas[0][1] > h / 2 ? cajas[0][0] : w, f2 = fs - 1, lin1 = ancho(esc.fijo, f2) > bot - 26 ? parte(esc.fijo) : [esc.fijo], yb = h - (proy ? 34 : 20) - (lin1.length - 1) * Math.round(f2 * 1.22);
        fijo = { lin1, yb }; cajas.push([10, yb - f2, 26 + Math.max(...lin1.map(t => ancho(t, f2))), h]);
    }
    if (S.paso === 'mezcla' && S.fase && !esc.fijo) cajas.push([10, h - (proy ? 34 : 22) - fs, 40 + fs * 9, h]);
    const caja = (x, y, W, n, anc) => { const x0 = anc === 'start' ? x : anc === 'end' ? x - W : x - W / 2; return [x0 - 3, y - fs * 0.82, x0 + W + 3, y + fs * 0.28 + (n - 1) * lh]; };
    // q: punto señalado (o null), e: codo de la línea, t: texto o líneas; anc: lado preferido
    const rotulo = (q, e, t, o = {}) => {
        let lin2 = Array.isArray(t) ? t : [t], W = Math.max(...lin2.map(x => ancho(x)));
        if (W > w - 24 && lin2.length === 1) { lin2 = parte(t); W = Math.max(...lin2.map(x => ancho(x))); }
        const n = lin2.length, sep = o.anc === 'middle' ? 0 : 6;
        const espejo = q ? [2 * q[0] - e[0], e[1]] : e, otro = o.anc === 'start' ? 'end' : o.anc === 'end' ? 'start' : 'middle';
        const prueba = [[e, o.anc], [espejo, otro]].map(([p, a]) => { const x = a === 'start' ? p[0] + sep : a === 'end' ? p[0] - sep : p[0]; return { p, a, x }; });
        const dentro = c => c[0] >= 6 && c[2] <= w - 6;
        let elegido = null;
        for (const c of prueba) { const y = Math.min(h - 26 - (n - 1) * lh, Math.max(ymin, c.p[1])) + 5, b = caja(c.x, y, W, n, c.a); if (dentro(b) && !cajas.some(k => solapa(b, k))) { elegido = { ...c, y, b }; break; } }
        if (!elegido) {   // ajusta en horizontal y busca hueco en vertical
            const c = prueba.find(c => dentro(caja(c.x, c.p[1], W, n, c.a))) || prueba[0];
            let b0 = caja(c.x, c.p[1], W, n, c.a), dxc = b0[0] < 6 ? 6 - b0[0] : b0[2] > w - 6 ? w - 6 - b0[2] : 0;
            const x = c.x + dxc, y0 = Math.min(h - 26 - (n - 1) * lh, Math.max(ymin, c.p[1])) + 5;
            let y = y0;
            for (let i = 1; i < 30; i++) { const b = caja(x, y, W, n, c.a); if (!cajas.some(k => solapa(b, k))) break; const d = Math.ceil(i / 2) * lh * 0.6 * (i % 2 ? -1 : 1); y = Math.min(h - 26 - (n - 1) * lh, Math.max(ymin + 5, y0 + d)); }
            elegido = { p: [c.p[0] + dxc, y - 5], a: c.a, x, y, b: caja(x, y, W, n, c.a) };
        }
        cajas.push(elegido.b);
        let r = '';
        if (q) { const b = elegido.b, ex = elegido.a === 'middle' ? Math.min(b[2], Math.max(b[0], q[0])) : elegido.a === 'start' ? b[0] : b[2], ey = elegido.a === 'middle' ? (q[1] < b[1] ? b[1] : b[3]) : Math.min(b[3], Math.max(b[1], elegido.y - fs * 0.3));
            r += lin([q, [ex, ey]], o.colLin || '#e6eef5', 1.3, .8); }
        return r + txt(elegido.x, elegido.y, lin2, { ...o, anc: elegido.a });
    };
    const kk = proy ? 1.3 : Math.max(0.6, Math.min(1, Math.min(w, h) / 560));
    if (S.paso === 'mezcla' && S.fase && S.ha > 0.5) {
        const K = esc.K, q1 = pr([3.0 * K, 0, 2.6 * K]), q2 = pr([-1.9 * K, 0, -1.7 * K]);
        s += rotulo(null, [q1[0], q1[1] - 24], [tr('mismo signo:'), tr('se suman')], { fs: fs + 1, anc: 'start' });
        s += rotulo(null, [q2[0] - 10, q2[1] + 24], [tr('signo contrario:'), tr('se restan')], { fs: fs + 1, anc: 'end' });
    }
    if (S.paso === 'conjunto' && S.uno < 0) {
        const K = esc.K;
        if (esc.ps.length && S.hpsin) { const q = pr([0, 0, 2.6 * K]); s += rotulo(q, [q[0] + 90 * kk, q[1] - 56 * kk], esc.ps.length === 1 ? tr('p sin mezclar (de pie)') : tr('dos p sin mezclar'), { col: '#d9d1fb', colLin: '#d9d1fb', anc: 'start' }); }
        const qs = pr(hv.por(esc.ds[0], -0.25 * K - (S.hsep ? 0 : 0.2 * K)));
        if (!S.hfase) s += rotulo(qs, [qs[0] - 30 * kk, Math.min(h - 70, qs[1] + 150 * kk) + 20], tr('lóbulos pequeños: el mismo orbital, fase opuesta'), { col: tinta, colLin: tinta, fw: 500, anc: 'middle' });
    }
    // rótulos de la molécula: desde un punto, con su línea
    esc.rot.forEach(r => { const q = pr(r.p); s += rotulo(q, [q[0] + r.dx * kk, q[1] + r.dy * kk], tr(r.txt), { anc: r.dx < 0 ? 'end' : 'start', col: r.col }); });
    if (esc.etiquetas) esc.atomos.forEach(a => { const q = pr(a.p), z = -hv.punto(a.p, B.F);
        if (esc.atomos.some(b => b !== a && -hv.punto(b.p, B.F) > z && Math.hypot(...[0, 1].map(i => pr(b.p)[i] - q[i])) < b.r * sc * 0.9)) return;   // tapado por otro átomo
        s += `<text x="${q[0].toFixed(1)}" y="${(q[1] + fs * 0.36).toFixed(1)}" font-size="${a.el === 'H' ? fs - 1 : fs + 1}" font-weight="700" text-anchor="middle" fill="${a.el === 'H' || a.el === 'F' || a.el === 'B' ? '#14212d' : '#ffffff'}">${a.el}</text>`; });
    if (fijo) s += txt(18, fijo.yb, fijo.lin1, { col: claro ? '#4a5b68' : '#9fb2c2', fw: 500, fs: fs - 1 });
    if (S.paso === 'mezcla' && S.fase && !esc.fijo) { const yl = h - (proy ? 34 : 22), cp = claro ? '#d1540f' : '#e36a26', cn = claro ? '#1a5cad' : '#3a84d8'; s += `<g font-size="${fs - 1}" fill="${tinta}"><circle cx="24" cy="${yl - 5}" r="6" fill="${cp}"/><text x="36" y="${yl}">ψ &gt; 0</text><circle cx="${24 + fs * 5}" cy="${yl - 5}" r="6" fill="${cn}"/><text x="${36 + fs * 5}" y="${yl}">ψ &lt; 0</text></g>`; }
    if (!T.arrastrado && !exporta && !proy && w >= 560 && h > 300 && !enColumna()) s += `<text x="${w - 18}" y="${h - 76}" font-size="${fs - 1}" fill="${tinta}" opacity=".75" text-anchor="end">${MOVIL ? tr('Arrastra para girar · pellizca para acercar') : tr('Arrastra para girar · rueda para acercar')}</text>`;
    if (exporta) {
        const t = S.paso === 'mezcla' ? `${hibEl()} · ${hibNombreMezcla(S.ha) || coma(S.ha, 0) + ' % s'}` : S.paso === 'conjunto' ? `${hibEl()} · ${HIB_TIPOS[S.ht].nom}` : HIB_MOL[S.mol].f;
        const rep = S.paso === 'molecula' && S.hv === 'forma' ? tr('forma') : S.rep === 'iso' ? tr('isosuperficie del {p} %', { p: S.p }) : S.rep === 'dens' ? tr('densidad |ψ|²') : tr('posiciones sorteadas con |ψ|²');
        s += `<text x="18" y="30" font-size="${fs + 3}" font-weight="700" fill="${fuerte}">${t}<tspan font-weight="400" font-size="${fs}" fill="${tinta}"> · ${tr('orbitales híbridos')} · ${rep}</tspan></text>`;
        s += `<text x="${w - 18}" y="${h - 19}" font-size="${fs}" fill="${tinta}" text-anchor="end">SimulaCiencia · simulaciencia.es</text>`;
    }
    return `<g font-family="${F}">${s}</g>`;
}
// Elementos HTML sobre el visor: tira «2s + 2p = sp³», aviso de moléculas que no se dibujan y vuelta al entrenador de Lewis
function hibExtra() {
    const x = $('#vis-extra'); let h = '';
    if (S.vista === 'hib' && S.paso === 'mezcla' && motor.webgl) h += `<div class="mini-tira" aria-hidden="true"><div><div class="mini-c"><canvas id="hm1"></canvas><span>2s</span></div><div class="coef" id="hm-c1"></div></div><span class="mini-op">+</span>
        <div><div class="mini-c"><canvas id="hm2"></canvas><span>2p<sub>x</sub></span></div><div class="coef" id="hm-c2"></div></div><span class="mini-op">=</span><b class="mini-res" id="hm-res"></b></div>`;
    if (S.vista === 'hib' && Q.get('desde') === 'lewis') h += `<button type="button" class="lew" data-hacc="lewis"><span class="vb" aria-hidden="true">←</span><span>${tr('Entrenador de Lewis')} · <b>${tr('ver por qué')}</b></span></button>`;
    if (S.vista === 'hib' && hibRaro) h += `<div class="tarjeta-hib" role="alert"><b>${hibRaro}</b> ${tr('no se dibuja aquí.')} ${tr('La química actual no describe su forma con híbridos sp³d ni sp³d²: los orbitales d están demasiado altos en energía para mezclarse. Su enlace se explica con enlaces de tres centros y carácter iónico. Aquí solo hay sp, sp² y sp³.')}<button type="button" class="btn mini" data-hacc="cierra">${tr('Entendido')}</button></div>`;
    x.innerHTML = h; x.classList.toggle('con-lew', h.includes('class="lew"'));
    hibMinis.clave = '';
}
let hibRaro = '';
// Miniaturas del 2s y el 2p: se dibujan con el mismo motor y se copian a dos lienzos pequeños
const hibMinis = { clave: '' };
function hibPintaMinis() {
    const m1 = $('#hm1'), m2 = $('#hm2'); if (!m1 || !m2 || !motor.hib) return;
    const el = hibEl(), clave = el + S.fase + S.fondo + (window.devicePixelRatio || 1) + m1.clientWidth; if (hibMinis.clave === clave) return; hibMinis.clave = clave;
    const px = Math.round(m1.clientWidth * Math.min(2, window.devicePixelRatio || 1)), B = baseCamara(-1.15, 0.32), view = 7.2 / hibZetas(el)[1];
    [[m1, hibOrb(el, 1, [1, 0, 0])], [m2, hibOrb(el, 0, [1, 0, 0])]].forEach(([c, o]) => {
        const m = hibMedidas(o, 0.9); Object.assign(o, { iso: m.iso, R: m.R, col: S.fase ? HCOL.pos : HCOL.uno, colN: S.fase ? HCOL.neg : HCOL.uno, alfa: 1 });
        cv.width = px; cv.height = px;
        motor.pintaHibridos({ R: B.R, U: B.U, F: B.F, view, Rb: m.R * 1.05, cut: false, cutN: [1, 0, 0], cutN2: [1, 0, 0], fase: true, claro: false, orbs: [o], atomos: [], enlaces: [], modo: 0, ns: 140 });
        c.width = px; c.height = px; const g = c.getContext('2d'); g.clearRect(0, 0, px, px); g.drawImage(cv, 0, 0);
    });
}
