// Orbitales atómicos · física del modelo (sin dependencias).
// Unidades: longitudes en radios de Bohr (a0); ψ en a0^(-3/2); energías en eV.
// Exacto: átomo de un electrón (H, He+, Li2+…), ecuación de Schrödinger no relativista con núcleo fijo.
// Aproximado: átomos con varios electrones, tratados como orbitales hidrogenoides con carga efectiva.
'use strict';
const A0_PM = 52.9177;        // radio de Bohr en pm (CODATA 2018: 52,917 721 09 pm)
const RYD_EV = 13.605693;     // energía de Rydberg en eV (CODATA 2018)
const LETRA_L = ['s', 'p', 'd', 'f'];
const S3 = Math.sqrt(3), S15 = Math.sqrt(15);

// Orbitales reales. La parte angular es Y = sqrt((2l+1)/4π) · f(x,y,z)/r^l, con f el polinomio de la tabla.
// Cada entrada: subíndice (texto), subíndice (LaTeX), |m|, polinomio, nodos angulares, Y en LaTeX.
const ORB = {
    0: [{ sub: '', tex: '', m: 0, f: () => 1, nodos: '0', Y: '\\frac{1}{\\sqrt{4\\pi}}' }],
    1: [
        { sub: 'x', tex: 'x', m: 1, f: (x) => x, nodos: '1 · plano yz', Y: '\\sqrt{\\frac{3}{4\\pi}}\\,\\frac{x}{r}' },
        { sub: 'y', tex: 'y', m: 1, f: (x, y) => y, nodos: '1 · plano xz', Y: '\\sqrt{\\frac{3}{4\\pi}}\\,\\frac{y}{r}' },
        { sub: 'z', tex: 'z', m: 0, f: (x, y, z) => z, nodos: '1 · plano xy', Y: '\\sqrt{\\frac{3}{4\\pi}}\\,\\frac{z}{r}' },
    ],
    2: [
        { sub: 'xy', tex: 'xy', m: 2, f: (x, y) => S3 * x * y, nodos: '2 · planos xz e yz', Y: '\\sqrt{\\frac{15}{4\\pi}}\\,\\frac{xy}{r^2}' },
        { sub: 'xz', tex: 'xz', m: 1, f: (x, y, z) => S3 * x * z, nodos: '2 · planos xy e yz', Y: '\\sqrt{\\frac{15}{4\\pi}}\\,\\frac{xz}{r^2}' },
        { sub: 'yz', tex: 'yz', m: 1, f: (x, y, z) => S3 * y * z, nodos: '2 · planos xy y xz', Y: '\\sqrt{\\frac{15}{4\\pi}}\\,\\frac{yz}{r^2}' },
        { sub: 'x²−y²', tex: 'x^2-y^2', m: 2, f: (x, y) => S3 / 2 * (x * x - y * y), nodos: '2 · planos x = ±y', Y: '\\sqrt{\\frac{15}{16\\pi}}\\,\\frac{x^2-y^2}{r^2}' },
        { sub: 'z²', tex: 'z^2', m: 0, f: (x, y, z) => (3 * z * z - (x * x + y * y + z * z)) / 2, nodos: '2 conos · 54,7° y 125,3°', Y: '\\sqrt{\\frac{5}{16\\pi}}\\,\\frac{3z^2-r^2}{r^2}' },
    ],
    3: [
        { sub: 'z³', tex: 'z^3', m: 0, f: (x, y, z) => z * (5 * z * z - 3 * (x * x + y * y + z * z)) / 2, nodos: '3 · plano xy y conos a 39,2° y 140,8°', Y: '\\sqrt{\\frac{7}{16\\pi}}\\,\\frac{z(5z^2-3r^2)}{r^3}' },
        { sub: 'xz²', tex: 'xz^2', m: 1, f: (x, y, z) => Math.sqrt(3 / 8) * x * (5 * z * z - (x * x + y * y + z * z)), nodos: '3 · plano yz y conos a 63,4° y 116,6°', Y: '\\sqrt{\\frac{21}{32\\pi}}\\,\\frac{x(5z^2-r^2)}{r^3}' },
        { sub: 'yz²', tex: 'yz^2', m: 1, f: (x, y, z) => Math.sqrt(3 / 8) * y * (5 * z * z - (x * x + y * y + z * z)), nodos: '3 · plano xz y conos a 63,4° y 116,6°', Y: '\\sqrt{\\frac{21}{32\\pi}}\\,\\frac{y(5z^2-r^2)}{r^3}' },
        { sub: 'xyz', tex: 'xyz', m: 2, f: (x, y, z) => S15 * x * y * z, nodos: '3 · planos xy, xz e yz', Y: '\\sqrt{\\frac{105}{4\\pi}}\\,\\frac{xyz}{r^3}' },
        { sub: 'z(x²−y²)', tex: 'z(x^2-y^2)', m: 2, f: (x, y, z) => S15 / 2 * z * (x * x - y * y), nodos: '3 · plano xy y planos x = ±y', Y: '\\sqrt{\\frac{105}{16\\pi}}\\,\\frac{z(x^2-y^2)}{r^3}' },
        { sub: 'x(x²−3y²)', tex: 'x(x^2-3y^2)', m: 3, f: (x, y) => Math.sqrt(5 / 8) * x * (x * x - 3 * y * y), nodos: '3 · planos que contienen el eje z', Y: '\\sqrt{\\frac{35}{32\\pi}}\\,\\frac{x(x^2-3y^2)}{r^3}' },
        { sub: 'y(3x²−y²)', tex: 'y(3x^2-y^2)', m: 3, f: (x, y) => Math.sqrt(5 / 8) * y * (3 * x * x - y * y), nodos: '3 · planos que contienen el eje z', Y: '\\sqrt{\\frac{35}{32\\pi}}\\,\\frac{y(3x^2-y^2)}{r^3}' },
    ],
};
// k = −1: el subnivel completo (los 2l+1 orbitales a la vez). La suma de sus densidades es esférica
// (teorema de Unsöld): Σ|Y_lm|² = (2l+1)/4π. Se representa √(Σ|ψ|²), que no tiene signo.
[1, 2, 3].forEach(l => { ORB[l][-1] = { sub: '', tex: '', m: '—', todos: true, f: (x, y, z) => Math.pow(x * x + y * y + z * z, l / 2), nodos: 'los de cada orbital', Y: `\\sum_{m}\\,|Y_{${l}m}|^2 = \\frac{${2 * l + 1}}{4\\pi}` }; });
const nombreOrb = (n, l, k) => n + LETRA_L[l] + (ORB[l][k].sub ? '<sub>' + ORB[l][k].sub + '</sub>' : '');
const nombreOrbTxt = (n, l, k) => n + LETRA_L[l] + (ORB[l][k].sub ? '(' + ORB[l][k].sub + ')' : '');

const fact = (n) => n <= 1 ? 1 : n * fact(n - 1);
// Polinomio asociado de Laguerre L_k^a(x)
function lag(k, a, x) {
    if (k === 0) return 1;
    let L0 = 1, L1 = 1 + a - x;
    for (let j = 1; j < k; j++) { const L2 = ((2 * j + 1 + a - x) * L1 - (j + a) * L0) / (j + 1); L0 = L1; L1 = L2; }
    return L1;
}
// Un orbital se describe con {n, l, k, Z, nu}. Con nu = 0 es hidrogenoide (exacto para un electrón).
// Con nu > 0 es un orbital de tipo Slater (STO) de número cuántico efectivo nu: R ∝ r^(nu−1) · e^(−Z·r/nu), sin nodos radiales.
function gammaLn(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5, s = 1.000000000190015; t -= (x + 0.5) * Math.log(t); for (let j = 0; j < 6; j++) s += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
// Parte radial normalizada (∫R²r²dr = 1), en a0^(-3/2)
function Rnl(n, l, Z, r, nu = 0) {
    if (nu) { const q = 2 * Z / nu, rho = q * r; return Math.sqrt(q * q * q) * Math.exp(-rho / 2 + (nu - 1) * Math.log(Math.max(rho, 1e-300)) - gammaLn(2 * nu + 1) / 2); }
    const q = 2 * Z / n, rho = q * r, N = Math.sqrt(q * q * q * fact(n - l - 1) / (2 * n * fact(n + l)));
    return N * Math.exp(-rho / 2) * Math.pow(rho, l) * lag(n - l - 1, 2 * l + 1, rho);
}
// Parte radial sin normalizar y sin el factor ρ^l (misma expresión que el sombreador); ρ = 2·Z·r/n (o 2·Z·r/nu)
const radU = (o, rho) => o.nu ? Math.exp(-rho / 2) * (o.nu - 1 - o.l < 1e-4 ? 1 : Math.pow(rho, o.nu - 1 - o.l)) : Math.exp(-rho / 2) * lag(o.n - o.l - 1, 2 * o.l + 1, rho);
// ψ sin normalizar y con Z = 1; s = Z·(x, y, z)
function psiU(o, sx, sy, sz) { const q = 2 / (o.nu || o.n); return radU(o, q * Math.hypot(sx, sy, sz)) * ORB[o.l][o.k].f(sx * q, sy * q, sz * q); }
// Factor que convierte psiU en ψ normalizada (a0^(-3/2))
function normaPsi(o) {
    const q = 2 * o.Z / (o.nu || o.n), N = o.nu ? Math.exp(-gammaLn(2 * o.nu + 1) / 2) : Math.sqrt(fact(o.n - o.l - 1) / (2 * o.n * fact(o.n + o.l)));
    return Math.sqrt(q * q * q) * N * Math.sqrt((2 * o.l + 1) / (4 * Math.PI));
}
const claveOrb = (o) => o.n + '_' + o.l + '_' + (o.nu || 0);

// Generador reproducible (mulberry32): las medidas dan siempre el mismo resultado
function semilla(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Tabla radial (Z = 1): función de reparto de r²R², cuantiles, nodos y radio más probable
const _RAD = {};
function radial(o) {
    const key = claveOrb(o); if (_RAD[key]) return _RAD[key];
    const n = o.n, l = o.l, nu = o.nu || 0;
    const N = 6000, rMax = 4 * n * n + 16, F = new Float64Array(N + 1), P = new Float64Array(N + 1);
    for (let j = 0; j <= N; j++) { const r = rMax * j / N, R = Rnl(n, l, 1, r, nu); P[j] = r * r * R * R; }
    for (let j = 1; j <= N; j++) F[j] = F[j - 1] + (P[j] + P[j - 1]) / 2;
    const tot = F[N];
    const cuantil = (u) => { const t = u * tot; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m] < t) lo = m; else hi = m; } const d = F[hi] - F[lo]; return rMax * (lo + (d > 0 ? (t - F[lo]) / d : 0)) / N; };
    // nodos radiales: raíces del polinomio de Laguerre (un STO no tiene)
    const nodos = [], g = (r) => lag(n - l - 1, 2 * l + 1, 2 * r / n);
    if (!nu) for (let j = 1; j <= N; j++) { let a = rMax * (j - 1) / N, b = rMax * j / N; if (g(a) !== 0 && g(a) * g(b) <= 0) { for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (g(a) * g(m) <= 0) b = m; else a = m; } nodos.push((a + b) / 2); } }
    // radio más probable: máximo de r²R²
    let jm = 1; for (let j = 1; j < N; j++) if (P[j] > P[jm]) jm = j;
    const dm = P[jm - 1] - 2 * P[jm] + P[jm + 1], rmp = rMax * (jm + (dm ? 0.5 * (P[jm - 1] - P[jm + 1]) / dm : 0)) / N;
    return _RAD[key] = { rMax, cuantil, nodos, rmp, rMedio: nu ? nu * (2 * nu + 1) / 2 : (3 * n * n - l * (l + 1)) / 2, r995: cuantil(0.995), r98: cuantil(0.98) };
}
// Cota superior de f² sobre la esfera unidad (para el sorteo por aceptación y rechazo)
const _AMAX = {};
function angMax(l, k) {
    const key = l + '_' + k; if (_AMAX[key]) return _AMAX[key];
    let mx = 0; const f = ORB[l][k].f;
    for (let i = 0; i <= 180; i++) for (let j = 0; j < 360; j++) { const t = Math.PI * i / 180, p = Math.PI * j / 180, s = Math.sin(t), v = f(s * Math.cos(p), s * Math.sin(p), Math.cos(t)); mx = Math.max(mx, v * v); }
    return _AMAX[key] = mx * 1.02;
}
// Una posición sorteada con |ψ|² (exacta): radio por inversión de la función de reparto de r²R²
// y dirección por aceptación y rechazo con Y². Devuelve en `sal` x, y, z (para Z = 1) y el signo de ψ.
function sorteoOrbital(o, rnd, sal) {
    const rad = radial(o), f = ORB[o.l][o.k].f, mx = angMax(o.l, o.k);
    let x = 0, y = 0, z = 1, w = 1;
    for (let it = 0; it < 400; it++) {
        z = rnd() * 2 - 1; const a = rnd() * 6.283185307, h = Math.sqrt(1 - z * z); x = h * Math.cos(a); y = h * Math.sin(a); w = f(x, y, z);
        if (rnd() * mx <= w * w) break;
    }
    const r = rad.cuantil(rnd());
    sal[0] = x * r; sal[1] = y * r; sal[2] = z * r;
    sal[3] = w * (o.nu ? 1 : lag(o.n - o.l - 1, 2 * o.l + 1, 2 * r / o.n)) >= 0 ? 1 : -1;
    return sal;
}
// Medidas del orbital (Z = 1): radio de trabajo, máximo de |ψ| e isovalor que encierra una probabilidad p.
// Si X sigue |ψ|², la probabilidad encerrada por la superficie |ψ|² = c es P(|ψ(X)|² > c): un cuantil de la muestra.
const _MED = {};
function medidas(o) {
    const key = claveOrb(o) + '_' + o.k; if (_MED[key]) return _MED[key];
    const M = 160000, v = new Float32Array(M), rnd = semilla(1 + o.n * 131 + o.l * 17 + o.k * 7), p = [0, 0, 0, 0];
    let mx = 0;
    for (let i = 0; i < M; i++) { sorteoOrbital(o, rnd, p); const w = psiU(o, p[0], p[1], p[2]); v[i] = w * w; if (v[i] > mx) mx = v[i]; }
    if (o.l === 0 && !(o.nu > 1)) mx = Math.max(mx, Math.pow(psiU(o, 0, 0, 0), 2));
    v.sort();
    return _MED[key] = { mx: Math.sqrt(mx), R: radial(o).r995 * 1.12, iso: (prob) => Math.sqrt(v[Math.min(M - 1, Math.max(0, Math.floor((1 - prob) * M)))]) };
}

// ── Fórmula exacta de R_nl en LaTeX (aritmética entera) ──
const mcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { [a, b] = [b, a % b]; } return a; };
const factB = (n) => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
const binB = (n, k) => factB(n) / (factB(k) * factB(n - k));
function parteCuadrada(x) { let a = 1n, u = 1n; for (let p = 2n; p * p <= x; p++) { let e = 0; while (x % p === 0n) { x /= p; e++; } a *= p ** BigInt(e >> 1); if (e & 1) u *= p; } return [a, u * x]; }
function formulaR(n, l) {
    const k = n - l - 1, a = 2 * l + 1, C = binB(k + a, k), nB = BigInt(n);
    let num = 8n * factB(k) * 4n ** BigInt(l) * C * C, den = nB ** 3n * 2n * nB * factB(n + l) * nB ** BigInt(2 * l);
    let g = mcd(num, den); num /= g; den /= g;
    const [ap, up] = parteCuadrada(num), [aq, uq] = parteCuadrada(den);
    let N = ap * up, D = aq; const t = up * uq; g = mcd(N, D); N /= g; D /= g;
    const pre = t === 1n ? (D === 1n ? String(N) : `\\frac{${N}}{${D}}`) : `\\frac{${N}}{${D === 1n ? '' : D}\\sqrt{${t}}}`;
    // polinomio con término independiente 1
    let pol = '';
    for (let j = 0; j <= k; j++) {
        let cn = binB(k + a, k - j) * 2n ** BigInt(j), cd = factB(j) * C * nB ** BigInt(j); g = mcd(cn, cd); cn /= g; cd /= g;
        const pot = j === 0 ? '' : j === 1 ? '\\rho' : `\\rho^{${j}}`;
        const term = j === 0 ? '1' : cd === 1n ? (cn === 1n ? pot : cn + pot) : `\\frac{${cn === 1n ? '' : cn}${pot}}{${cd}}`;
        pol += (j === 0 ? '' : j % 2 ? ' - ' : ' + ') + term;
    }
    const potL = l === 0 ? '' : l === 1 ? '\\rho\\,' : `\\rho^{${l}}\\,`;
    const exp = n === 1 ? 'e^{-\\rho}' : `e^{-\\rho/${n}}`;
    return `R_{${n}${l}}(r) = \\left(\\frac{Z}{a_0}\\right)^{\\!3/2} ${pre === '1' ? '' : pre + '\\,'}${potL}${k ? `\\left(${pol}\\right)\\,` : ''}${exp}`;
}

// ── Elementos H–Kr ──
const ELEM = [
    ['H', 'hidrógeno', '²S<sub>1/2</sub>'], ['He', 'helio', '¹S<sub>0</sub>'], ['Li', 'litio', '²S<sub>1/2</sub>'], ['Be', 'berilio', '¹S<sub>0</sub>'], ['B', 'boro', '²P<sub>1/2</sub>'], ['C', 'carbono', '³P<sub>0</sub>'],
    ['N', 'nitrógeno', '⁴S<sub>3/2</sub>'], ['O', 'oxígeno', '³P<sub>2</sub>'], ['F', 'flúor', '²P<sub>3/2</sub>'], ['Ne', 'neón', '¹S<sub>0</sub>'], ['Na', 'sodio', '²S<sub>1/2</sub>'], ['Mg', 'magnesio', '¹S<sub>0</sub>'],
    ['Al', 'aluminio', '²P<sub>1/2</sub>'], ['Si', 'silicio', '³P<sub>0</sub>'], ['P', 'fósforo', '⁴S<sub>3/2</sub>'], ['S', 'azufre', '³P<sub>2</sub>'], ['Cl', 'cloro', '²P<sub>3/2</sub>'], ['Ar', 'argón', '¹S<sub>0</sub>'],
    ['K', 'potasio', '²S<sub>1/2</sub>'], ['Ca', 'calcio', '¹S<sub>0</sub>'], ['Sc', 'escandio', '²D<sub>3/2</sub>'], ['Ti', 'titanio', '³F<sub>2</sub>'], ['V', 'vanadio', '⁴F<sub>3/2</sub>'], ['Cr', 'cromo', '⁷S<sub>3</sub>'],
    ['Mn', 'manganeso', '⁶S<sub>5/2</sub>'], ['Fe', 'hierro', '⁵D<sub>4</sub>'], ['Co', 'cobalto', '⁴F<sub>9/2</sub>'], ['Ni', 'níquel', '³F<sub>4</sub>'], ['Cu', 'cobre', '²S<sub>1/2</sub>'], ['Zn', 'cinc', '¹S<sub>0</sub>'],
    ['Ga', 'galio', '²P<sub>1/2</sub>'], ['Ge', 'germanio', '³P<sub>0</sub>'], ['As', 'arsénico', '⁴S<sub>3/2</sub>'], ['Se', 'selenio', '³P<sub>2</sub>'], ['Br', 'bromo', '²P<sub>3/2</sub>'], ['Kr', 'kriptón', '¹S<sub>0</sub>'],
];
// Radio atómico calculado (pm): E. Clementi, D. L. Raimondi y W. P. Reinhardt, J. Chem. Phys. 47, 1300 (1967)
const RADIO_PM = [53, 31, 167, 112, 87, 67, 56, 48, 42, 38, 190, 145, 118, 111, 98, 88, 79, 71, 243, 194, 184, 176, 171, 166, 161, 156, 152, 149, 145, 142, 136, 125, 114, 103, 94, 88];
const SUBS = ['1s', '2s', '2p', '3s', '3p', '3d', '4s', '4p'];           // orden de presentación
const LLENADO = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p'];
const CABE = { s: 2, p: 6, d: 10 };
// Configuración del estado fundamental: {'1s': 2, …}
function configuracion(Z) {
    const c = {}; let q = Z;
    for (const s of LLENADO) { const e = Math.min(q, CABE[s[1]]); if (e > 0) c[s] = e; q -= e; }
    if (Z === 24) { c['3d'] = 5; c['4s'] = 1; }
    if (Z === 29) { c['3d'] = 10; c['4s'] = 1; }
    return c;
}
function configuracionHTML(Z) {
    const c = configuracion(Z), nobles = [[18, 'Ar', ['1s', '2s', '2p', '3s', '3p']], [10, 'Ne', ['1s', '2s', '2p']], [2, 'He', ['1s']]];
    const nucleo = nobles.find(g => Z > g[0]);
    return (nucleo ? '[' + nucleo[1] + '] ' : '') + SUBS.filter(s => c[s] && !(nucleo && nucleo[2].includes(s))).map(s => s + '<sup>' + c[s] + '</sup>').join(' ');
}
// Reglas de Slater: J. C. Slater, Phys. Rev. 36, 57 (1930)
const GRUPO = { '1s': 0, '2s': 1, '2p': 1, '3s': 2, '3p': 2, '3d': 3, '4s': 4, '4p': 4 };
function zefSlater(Z, sub) {
    const c = configuracion(Z), g = GRUPO[sub], n = +sub[0]; let S = 0;
    for (const s in c) {
        const e = c[s] - (s === sub ? 1 : 0), gs = GRUPO[s], ns = +s[0];
        if (gs > g) continue;
        if (gs === g) S += e * (g === 0 ? 0.30 : 0.35);
        else if (sub[1] === 'd') S += e;
        else S += e * (ns === n - 1 ? 0.85 : 1);
    }
    return Z - S;
}
// Cargas efectivas SCF: E. Clementi y D. L. Raimondi, J. Chem. Phys. 38, 2686 (1963). Índice: Z − (primer Z con ese subnivel)
const ZEF_CR = {
    '1s': [1, [1.000, 1.688, 2.691, 3.685, 4.680, 5.673, 6.665, 7.658, 8.650, 9.642, 10.626, 11.609, 12.591, 13.575, 14.558, 15.541, 16.524, 17.508, 18.490, 19.473, 20.457, 21.441, 22.426, 23.414, 24.396, 25.381, 26.367, 27.353, 28.339, 29.325, 30.309, 31.294, 32.278, 33.262, 34.247, 35.232]],
    '2s': [3, [1.279, 1.912, 2.576, 3.217, 3.847, 4.492, 5.128, 5.758, 6.571, 7.392, 8.214, 9.020, 9.825, 10.629, 11.430, 12.230, 13.006, 13.776, 14.574, 15.377, 16.181, 16.984, 17.794, 18.599, 19.405, 20.213, 21.020, 21.828, 22.599, 23.365, 24.127, 24.888, 25.643, 26.398]],
    '2p': [5, [2.421, 3.136, 3.834, 4.453, 5.100, 5.758, 6.802, 7.826, 8.963, 9.945, 10.961, 11.977, 12.993, 14.008, 15.027, 16.041, 17.055, 18.065, 19.073, 20.075, 21.084, 22.089, 23.092, 24.095, 25.097, 26.098, 27.091, 28.082, 29.074, 30.065, 31.056, 32.047]],
    '3s': [11, [2.507, 3.308, 4.117, 4.903, 5.642, 6.367, 7.068, 7.757, 8.680, 9.602, 10.340, 11.033, 11.709, 12.368, 13.018, 13.676, 14.322, 14.961, 15.594, 16.219, 16.996, 17.790, 18.596, 19.403, 20.219, 21.033]],
    '3p': [13, [4.066, 4.285, 4.886, 5.482, 6.116, 6.764, 7.726, 8.658, 9.406, 10.104, 10.785, 11.466, 12.109, 12.778, 13.435, 14.085, 14.731, 15.369, 16.204, 17.014, 17.850, 18.705, 19.571, 20.434]],
    '4s': [19, [3.495, 4.398, 4.632, 4.817, 4.981, 5.133, 5.283, 5.434, 5.576, 5.711, 5.842, 5.965, 7.067, 8.044, 8.944, 9.758, 10.553, 11.316]],
    '3d': [21, [7.120, 8.141, 8.983, 9.757, 10.528, 11.180, 11.855, 12.530, 13.201, 13.878, 15.093, 16.251, 17.378, 18.477, 19.559, 20.626]],
    '4p': [31, [6.222, 6.780, 7.449, 8.287, 9.028, 9.338]],
};
const zefCR = (Z, sub) => { const t = ZEF_CR[sub]; return t[1][Z - t[0]]; };
const zef = (Z, sub, metodo) => metodo === 'cr' ? zefCR(Z, sub) : zefSlater(Z, sub);
// Número cuántico efectivo del STO: n* de Slater (1; 2; 3; 3,7) o n con las cargas de Clementi-Raimondi
const N_SLATER = [0, 1, 2, 3, 3.7];
const nuSTO = (n, metodo) => metodo === 'cr' ? n : N_SLATER[n];
// Distribución radial del átomo, 4πr²ρ(r) = Σ N_i · r² R_i², con un STO por subnivel
function distribucionAtomo(Z, metodo) {
    const c = configuracion(Z), capas = SUBS.filter(s => c[s]).map(s => ({ sub: s, n: +s[0], l: LETRA_L.indexOf(s[1]), e: c[s], z: zef(Z, s, metodo), nu: nuSTO(+s[0], metodo) }));
    capas.forEach(q => { q.D = (r) => { const R = Rnl(q.n, q.l, q.z, r, q.nu); return q.e * r * r * R * R; }; });
    return { capas, total: (r) => capas.reduce((a, q) => a + q.D(r), 0) };
}

// ── Formato ──
// Idioma: tr() traduce un texto en español (js/i18n.js); DEC es el separador decimal; miles() agrupa cifras
const tr = (s, v) => window.i18n ? window.i18n.t(s, v) : s;
const LANG = window.i18n ? window.i18n.lang : 'es', DEC = LANG === 'en' ? '.' : ',';
const miles = (n) => n.toLocaleString({ es: 'es-ES', en: 'en-GB', ca: 'ca-ES', va: 'ca-ES-valencia', eu: 'eu-ES', gl: 'gl-ES', pt: 'pt-BR' }[LANG]);
const coma = (x, d) => x.toFixed(d).replace('.', DEC).replace('-', '−');
function cifras(x, c = 3) { if (x === 0) return '0'; const d = Math.max(0, c - 1 - Math.floor(Math.log10(Math.abs(x)))); return coma(x, Math.min(d, 6)); }
const SUPER = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
function cientifica(x, c = 2) { if (!x) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); if (e >= -1 && e <= 2) return cifras(x, c); let m = +(x / Math.pow(10, e)).toFixed(c - 1), ex = e; if (Math.abs(m) >= 10) { m /= 10; ex++; } return coma(m, c - 1) + ' · 10' + String(ex).split('').map(ch => SUPER[ch]).join(''); }
// Especie de un electrón con carga nuclear Z: H, He⁺, Li²⁺…
const especie = (Z) => ELEM[Z - 1][0] + (Z === 1 ? '' : (Z === 2 ? '' : String(Z - 1).split('').map(ch => SUPER[ch]).join('')) + '⁺');
