// Orbitales atómicos · motor de dibujo (WebGL2, sin bibliotecas).
// 1) Trazado de rayos por píxel de ψ(n, l, m real; Z): isosuperficie, densidad |ψ|² y cortes con curvas de nivel.
// 2) Nube de puntos: cada punto es una posición sorteada con |ψ|² en el momento (ver sorteoOrbital en fisica.js).
// Si no hay WebGL2, crearMotor2D dibuja solo los puntos en un lienzo 2D.
'use strict';
const VERT_VOL = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
const FRAG_VOL = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform vec3 uR,uU,uF,uCutN,uCutN2;
uniform float uView,uRb,uIso,uMx,uZ,uCut,uPhase,uLight,uExp,uCur,uNu,uRef;
uniform int uN,uL,uK,uMode,uNS,uTodos; uniform float uIsoK[7];
out vec4 o;
float lag(int k,float a,float x){ if(k==0) return 1.; float L0=1.,L1=1.+a-x; for(int j=1;j<k;j++){ float L2=((float(2*j+1)+a-x)*L1-(float(j)+a)*L0)/float(j+1); L0=L1; L1=L2; } return L1; }
float angK(vec3 p,int uK){ float x=p.x,y=p.y,z=p.z,r2=dot(p,p);
  if(uL==0) return 1.;
  if(uK<0) return pow(r2,float(uL)*.5);   // subnivel completo: la suma de los 2l+1 orbitales es esférica
  if(uL==1) return uK==0?x:uK==1?y:z;
  if(uL==2){ if(uK==0) return 1.7320508*x*y; if(uK==1) return 1.7320508*x*z; if(uK==2) return 1.7320508*y*z; if(uK==3) return .8660254*(x*x-y*y); return (3.*z*z-r2)*.5; }
  if(uK==0) return z*(5.*z*z-3.*r2)*.5; if(uK==1) return .6123724*x*(5.*z*z-r2); if(uK==2) return .6123724*y*(5.*z*z-r2);
  if(uK==3) return 3.8729833*x*y*z; if(uK==4) return 1.9364917*z*(x*x-y*y); if(uK==5) return .7905694*x*(x*x-3.*y*y); return .7905694*y*(3.*x*x-y*y); }
// Todas las orientaciones a la vez: gana el orbital con mayor |ψ| respecto a su isovalor (unión de las isosuperficies)
float ang(vec3 p){ if(uTodos==0) return angK(p,uK); float m=0.; for(int k=0;k<2*uL+1;k++){ float a=angK(p,k)*uIsoK[k]; if(abs(a)>abs(m)) m=a; } return m; }
float psi(vec3 p){
  if(uNu>0.){ float q=2.*uZ/uNu, rho=q*length(p), e=uNu-1.-float(uL); return exp(-rho*.5)*(e<1e-4?1.:pow(max(rho,1e-9),e))*ang(p*q); }   // orbital de tipo Slater
  float q=2.*uZ/float(uN), rho=q*length(p); return exp(-rho*.5)*lag(uN-uL-1,float(2*uL+1),rho)*ang(p*q); }
const vec3 POS=vec3(.93,.42,.16), NEG=vec3(.15,.45,.82), UNO=vec3(.16,.60,.62);
vec3 tinte(float v){ return uPhase>.5 ? (v>0.?POS:NEG) : UNO; }
vec3 grad(vec3 p){ float e=uRb*.0025; return vec3(abs(psi(p+vec3(e,0,0)))-abs(psi(p-vec3(e,0,0))),abs(psi(p+vec3(0,e,0)))-abs(psi(p-vec3(0,e,0))),abs(psi(p+vec3(0,0,e)))-abs(psi(p-vec3(0,0,e)))); }
vec3 luz(vec3 base, vec3 n){
  vec3 v=-uF, k=normalize(-.5*uR+.62*uU-.6*uF), f=normalize(.75*uR-.1*uU-.5*uF);
  float d=max(dot(n,k),0.), d2=max(dot(n,f),0.), nv=max(dot(n,v),0.);
  vec3 h=normalize(k+v); float s=pow(max(dot(n,h),0.),70.), s2=pow(max(dot(n,h),0.),12.);
  float hemi=.5+.5*dot(n,uU);
  vec3 c=base*(.20+.16*hemi+.72*d+.16*d2)*(.62+.38*smoothstep(0.,.55,nv));
  c+=vec3(1.)*(.42*s+.07*s2)+base*.18*pow(1.-nv,3.);
  return c; }
vec3 mapa(float v){ float a=pow(clamp(abs(v)/uMx,0.,1.),.5);
  vec3 fu,pa; if(uPhase>.5){ fu=v>0.?vec3(.80,.26,.05):vec3(.05,.28,.70); pa=v>0.?vec3(.99,.86,.74):vec3(.78,.88,.99); } else { fu=vec3(.03,.36,.40); pa=vec3(.80,.94,.94); }
  return mix(pa,fu,a); }
bool quitado(vec3 p){ return uCut>.5 && dot(p,uCutN)>0. && dot(p,uCutN2)>0.; }
void over(inout vec4 acc, vec3 c, float a){ acc.rgb+=(1.-acc.a)*a*c; acc.a+=(1.-acc.a)*a; }
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/(.5*min(uRes.x,uRes.y));
  vec3 ro=(uv.x*uR+uv.y*uU)*uView-uF*uRb*1.5, rd=uF;
  vec4 acc=vec4(0.);
  float b=dot(ro,rd), c=dot(ro,ro)-uRb*uRb, h=b*b-c;
  if(h<0.){ o=vec4(0.); return; }
  h=sqrt(h); float t0=-b-h, t1=-b+h;
  float px=uView/(.5*min(uRes.x,uRes.y));
  float dt=(t1-t0)/float(uNS), t=t0; bool was=false; float fp=abs(psi(ro+rd*t))-uIso; if(quitado(ro+rd*t)){ was=true; fp=-1.; }
  bool iso=(uMode==0);
  for(int i=0;i<uNS;i++){ float tp=t; t+=dt; vec3 p=ro+rd*t; bool q=quitado(p);
    if(q){ was=true; fp=-1.; continue; }
    if(was){ was=false; float a=tp,bb=t; for(int j=0;j<8;j++){ float m=.5*(a+bb); if(quitado(ro+rd*m)) a=m; else bb=m; }
      // cara del corte: mapa de ψ con curvas de nivel (cada curva, un factor 2 en |ψ|), líneas nodales y contorno del isovalor
      vec3 pc=ro+rd*bb; float v=psi(pc), lv=log2(max(abs(v),1e-12)/uIso);
      float vx=psi(pc+px*uR), vy=psi(pc+px*uU);
      float gw=length(vec2(log2(max(abs(vx),1e-12)/uIso)-lv, log2(max(abs(vy),1e-12)/uIso)-lv)), gv=length(vec2(vx-v,vy-v));
      float cur=1.-smoothstep(.2,1.5,abs(fract(lv)-.5)/max(gw,1e-4)); if(lv<-6.||gw>.5) cur=0.; cur*=uCur;
      float nodo=1.-smoothstep(.7,2.,abs(v)/max(gv,1e-12));
      vec3 cm=mapa(v), tinta=uLight>.5?vec3(.10,.14,.20):vec3(.04,.06,.10);
      float borde=smoothstep(uRb*.99,uRb*.9,length(pc));
      float cara=abs(dot(pc,uCutN))<abs(dot(pc,uCutN2))?1.:.86; float filo=1.-smoothstep(.0,1.4,abs(lv)/max(gw,1e-4));
      if(iso){
        if(abs(v)>uIso){ cm=mix(cm,tinta,.30*cur); cm=mix(cm,tinta,.9*nodo); cm*=cara; over(acc,cm,1.); break; }
        float al=clamp(pow(abs(v)/uIso,.8),0.,1.)*.16; vec3 lin=uLight>.5?tinta:mix(cm,vec3(1.),.35); cm=mix(cm,lin,.9*cur);
        float lej=smoothstep(uRb*.86,uRb*.6,length(pc)); al=max(al,.5*cur*step(-1.6,lv)); al=max(al,.75*nodo*lej); al=max(al,.9*filo);
        cm=mix(cm,lin,nodo); cm=mix(cm,tinta,filo); over(acc,cm,al*borde);
      } else {
        float al=(1.-exp(-abs(v)/uRef*.8*uExp))*.96; cm=mix(cm,tinta,.34*cur); cm*=cara;
        float lej=smoothstep(uRb*.9,uRb*.6,length(pc)); al=max(al,.55*nodo*lej); cm=mix(cm,tinta,.8*nodo*lej); over(acc,cm,al*borde);
        if(acc.a>.985) break;
      }
      fp=abs(v)-uIso; tp=bb; }
    if(iso){ float f=abs(psi(p))-uIso;
      if(f>0. && fp<=0.){ float a=tp,bb=t; for(int j=0;j<8;j++){ float m=.5*(a+bb); if(abs(psi(ro+rd*m))-uIso>0.) bb=m; else a=m; }
        p=ro+rd*bb; vec3 n=-normalize(grad(p)); float v=psi(p+(-n)*uRb*.004);
        over(acc,luz(tinte(v),n),1.); break; }
      fp=f;
    } else { float v=psi(p), d=v*v/(uRef*uRef), b2=clamp(abs(v)/uMx,0.,1.);
      float a=1.-exp(-uExp*pow(d,.8)*dt/uRb*3.2);
      vec3 col=tinte(v); col=mix(col,vec3(1.),uLight>.5?0.:.6*pow(b2,.7)); if(uLight>.5) col*=mix(1.,.7,pow(b2,.7));
      over(acc,col,a); if(acc.a>.985) break; }
  }
  o=acc;
}`;
const VERT_PTS = `#version 300 es
precision highp float;
in vec3 aP; in float aT; in float aS;
uniform vec2 uRes; uniform vec3 uR,uU,uF,uCutN,uCutN2;
uniform float uView,uRb,uTime,uLife,uAcum,uPx,uCut;
out float vA; out float vS; out float vH;
void main(){
  float edad=(uTime-aT)/uLife, joven=uTime-aT;
  bool fuera = (uAcum<.5 && (edad>1.||edad<0.)) || (uCut>.5 && dot(aP,uCutN)>0. && dot(aP,uCutN2)>0.);
  if(fuera){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; vA=0.; vS=0.; vH=0.; return; }
  float m=min(uRes.x,uRes.y); vec2 q=vec2(dot(aP,uR),dot(aP,uU))/uView;
  float d=clamp(-dot(aP,uF)/uRb,-1.,1.);                 // +1: hacia quien mira
  vH = 1.-smoothstep(.0,.13,joven);                        // destello al aparecer
  float vida = uAcum>.5 ? .62 : pow(1.-edad,1.5);
  vA = vida*(.48+.52*(d*.5+.5)) + .6*vH;
  vS = aS;
  gl_Position=vec4(q.x*m/uRes.x, q.y*m/uRes.y, 0., 1.);
  gl_PointSize = uPx*(1.+.42*d)*(uAcum>.5?.78:1.)*(1.+1.5*vH);
}`;
const FRAG_PTS = `#version 300 es
precision highp float;
in float vA; in float vS; in float vH;
uniform float uPhase,uLight; uniform int uPal; uniform vec3 uPc[16]; uniform vec3 uPn[16];
out vec4 o;
void main(){
  vec2 c=gl_PointCoord*2.-1.; float r=dot(c,c); if(r>1.) discard;
  float nucleo=smoothstep(1.,.0,r), halo=nucleo*nucleo;
  vec3 col;
  if(uPal>0){ int i=clamp(int(abs(vS)+.5)-1,0,15); col = vS>0.?uPc[i]:uPn[i]; if(uLight>.5) col*=.8; else col=mix(col,vec3(1.),.18); }   // modo Híbridos: un color por orbital
  else if(uLight>.5) col = uPhase>.5 ? (vS>0.?vec3(.82,.33,.06):vec3(.08,.33,.74)) : vec3(.05,.40,.44);
  else col = uPhase>.5 ? (vS>0.?vec3(1.,.56,.24):vec3(.36,.66,1.)) : vec3(.42,.86,.86);
  if(uLight<.5) col=mix(col,vec3(1.),.6*vH*halo);
  float a=clamp(vA*mix(halo,nucleo,.35),0.,1.);
  o=vec4(col*a,a);
}`;

// Modo «Híbridos»: unión de las isosuperficies de varios orbitales (2s y 2p de Slater mezclados, o 1s del H),
// cada uno con su color e isovalor, más núcleos (esferas) y enlaces (cápsulas) para la forma de la molécula.
// ψ_i(p) = A·r^ks·e^(−ζs·r) + (B·q)·e^(−ζp·r), q = p − centro: A y B llevan ya los coeficientes y las normas.
const HMX = 16;
const FRAG_HIB = `#version 300 es
precision highp float;
#define MX ${HMX}
uniform vec2 uRes; uniform vec3 uR,uU,uF,uCutN,uCutN2;
uniform float uView,uRb,uLight,uCut,uExp,uRef,uMx;
uniform int uN,uNS,uMode; uniform vec3 uC[MX]; uniform vec4 uD[MX]; uniform vec3 uZt[MX];
uniform float uIso[MX]; uniform float uA[MX]; uniform float uRi[MX]; uniform vec3 uCol[MX]; uniform vec3 uColN[MX];
uniform int uNA; uniform vec4 uAt[12]; uniform vec3 uAc[12];
uniform int uNB; uniform vec4 uBa[24]; uniform vec3 uBb[24]; uniform vec3 uBc[24];
out vec4 o;
float psiI(int i, vec3 p){ vec3 q=p-uC[i]; float r=length(q); vec3 z=uZt[i];
  return uD[i].x*(z.z>.5?r:1.)*exp(-z.x*r) + dot(uD[i].yzw,q)*exp(-z.y*r); }
float g(int i, vec3 p){ vec3 q=p-uC[i]; if(dot(q,q)>uRi[i]*uRi[i]) return -1.; return abs(psiI(i,p))/uIso[i]-1.; }
vec3 luz(vec3 base, vec3 n){
  vec3 v=-uF, k=normalize(-.5*uR+.62*uU-.6*uF), f=normalize(.75*uR-.1*uU-.5*uF);
  float d=max(dot(n,k),0.), d2=max(dot(n,f),0.), nv=max(dot(n,v),0.);
  vec3 h=normalize(k+v); float s=pow(max(dot(n,h),0.),70.), s2=pow(max(dot(n,h),0.),12.);
  float hemi=.5+.5*dot(n,uU);
  vec3 c=base*(.20+.16*hemi+.72*d+.16*d2)*(.62+.38*smoothstep(0.,.55,nv));
  c+=vec3(1.)*(.42*s+.07*s2)+base*.18*pow(1.-nv,3.);
  return c; }
void over(inout vec4 acc, vec3 c, float a){ acc.rgb+=(1.-acc.a)*a*c; acc.a+=(1.-acc.a)*a; }
bool quitado(vec3 p){ return uCut>.5 && dot(p,uCutN)>0. && dot(p,uCutN2)>0.; }
float esfera(vec3 ro, vec3 rd, vec4 s){ vec3 oc=ro-s.xyz; float b=dot(oc,rd), c=dot(oc,oc)-s.w*s.w, h=b*b-c; return h<0.?-1.:-b-sqrt(h); }
float capsula(vec3 ro, vec3 rd, vec3 pa, vec3 pb, float ra){   // cápsula de pa a pb (I. Quílez)
  vec3 ba=pb-pa, oa=ro-pa; float baba=dot(ba,ba), bard=dot(ba,rd), baoa=dot(ba,oa), rdoa=dot(rd,oa), oaoa=dot(oa,oa);
  float a=baba-bard*bard, b=baba*rdoa-baoa*bard, c=baba*oaoa-baoa*baoa-ra*ra*baba, h=b*b-a*c;
  if(h>=0.){ float t=(-b-sqrt(h))/a, y=baoa+t*bard; if(y>0. && y<baba) return t;
    vec3 oc=(y<=0.)?oa:ro-pb; b=dot(rd,oc); c=dot(oc,oc)-ra*ra; h=b*b-c; if(h>0.) return -b-sqrt(h); }
  return -1.; }
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/(.5*min(uRes.x,uRes.y));
  vec3 ro=(uv.x*uR+uv.y*uU)*uView-uF*uRb*1.5, rd=uF;
  vec4 acc=vec4(0.);
  // sólidos: núcleos y enlaces, con su impacto exacto
  float tS=1e9; vec3 nS=vec3(0.), cS=vec3(0.);
  for(int a=0;a<12;a++){ if(a>=uNA) break; float t=esfera(ro,rd,uAt[a]); if(t>0. && t<tS){ tS=t; nS=normalize(ro+rd*t-uAt[a].xyz); cS=uAc[a]; } }
  for(int b=0;b<24;b++){ if(b>=uNB) break; float t=capsula(ro,rd,uBa[b].xyz,uBb[b],uBa[b].w); if(t>0. && t<tS){ tS=t; vec3 p=ro+rd*t, ba=uBb[b]-uBa[b].xyz, pa=p-uBa[b].xyz; float hh=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); nS=(pa-hh*ba)/uBa[b].w; cS=uBc[b]; } }
  float b=dot(ro,rd), c=dot(ro,ro)-uRb*uRb, h=b*b-c;
  if(h>=0. && uN>0){
    h=sqrt(h); float t0=-b-h, t1=min(-b+h,tS);
    float dt=(-b+h-t0)/float(uNS), t=t0;
    float prev[MX]; bool fuera=quitado(ro+rd*t);
    for(int i=0;i<MX;i++){ if(i>=uN) break; prev[i]=fuera?-1.:g(i,ro+rd*t); }
    for(int s=0;s<400;s++){ if(s>=uNS || t>=t1) break; float tp=t; t=min(t+dt,t1); vec3 p=ro+rd*t;
      bool q=quitado(p);
      if(q){ fuera=true; for(int i=0;i<MX;i++){ if(i>=uN) break; prev[i]=-1.; } continue; }
      if(fuera){ fuera=false; float a0=tp,a1=t; for(int j=0;j<8;j++){ float m=.5*(a0+a1); if(quitado(ro+rd*m)) a0=m; else a1=m; }
        vec3 pc=ro+rd*a1; int k=-1; float mx=0.;
        for(int i=0;i<MX;i++){ if(i>=uN) break; float f=g(i,pc); prev[i]=f; if(f>mx){ mx=f; k=i; } }
        if(uMode==0 && k>=0){ float v=psiI(k,pc); vec3 col=(v>0.?uCol[k]:uColN[k])*(abs(dot(pc,uCutN))<abs(dot(pc,uCutN2))?.80:.70);
          float borde=1.-smoothstep(.0,.06,mx); col=mix(col,uLight>.5?vec3(.1,.14,.2):vec3(1.),.35*borde); over(acc,col,max(uA[k],.6)); if(acc.a>.985) break; }
        tp=a1; }
      if(uMode==0){
        for(int i=0;i<MX;i++){ if(i>=uN) break; float f=g(i,p);
          if(f>0. && prev[i]<=0.){ float a0=tp,a1=t; for(int j=0;j<9;j++){ float m=.5*(a0+a1); if(g(i,ro+rd*m)>0.) a1=m; else a0=m; }
            vec3 qq=ro+rd*a1; float e=uRb*.002;
            vec3 gr=vec3(g(i,qq+vec3(e,0,0))-g(i,qq-vec3(e,0,0)), g(i,qq+vec3(0,e,0))-g(i,qq-vec3(0,e,0)), g(i,qq+vec3(0,0,e))-g(i,qq-vec3(0,0,e)));
            vec3 n=-normalize(gr+1e-9); float v=psiI(i,qq-n*uRb*.004);
            over(acc,luz(v>0.?uCol[i]:uColN[i],n),uA[i]); }
          prev[i]=f; }
        if(acc.a>.985) break;
      } else {
        float d=0.; vec3 col=vec3(0.);
        for(int i=0;i<MX;i++){ if(i>=uN) break; vec3 qq=p-uC[i]; if(dot(qq,qq)>uRi[i]*uRi[i]) continue; float v=psiI(i,p), w=v*v*uA[i]; d+=w; col+=w*(v>0.?uCol[i]:uColN[i]); }
        if(d>0.){ col/=d; float dd=d/(uRef*uRef), b2=clamp(sqrt(d)/uMx,0.,1.);
          float a=1.-exp(-uExp*pow(dd,.8)*dt/uRb*3.2);
          col=mix(col,vec3(1.),uLight>.5?0.:.5*pow(b2,.7)); if(uLight>.5) col*=mix(1.,.75,pow(b2,.7));
          over(acc,col,a); if(acc.a>.985) break; }
      }
    }
  }
  if(tS<1e8 && acc.a<.985) over(acc,luz(cS,nS),1.);
  o=acc;
}`;

const _px = new Uint8Array(4);
function crearMotor(cv) {
    const gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; return { p, U: (n) => n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)) }; };
    let PV, PP, PH = null;
    try { PV = prog(VERT_VOL, FRAG_VOL); PP = prog(VERT_PTS, FRAG_PTS); } catch (e) { console.error(e); return null; }
    try { PH = prog(VERT_VOL, FRAG_HIB); } catch (e) { console.error(e); }   // sin él, el modo Híbridos se queda en puntos
    // triángulo que cubre la pantalla
    const vaoV = gl.createVertexArray(); gl.bindVertexArray(vaoV);
    const bV = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bV); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const la = gl.getAttribLocation(PV.p, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
    // puntos: x, y, z, instante de aparición, signo de ψ
    const vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP);
    const bP = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bP);
    [['aP', 3, 0], ['aT', 1, 12], ['aS', 1, 16]].forEach(([n, k, off]) => { const l = gl.getAttribLocation(PP.p, n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 20, off); } });
    gl.bindVertexArray(null);
    let cap = 0, perdido = false;
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdido = true; });
    const comunes = (P, u) => {
        gl.uniform2f(P.U('uRes'), cv.width, cv.height); gl.uniform3fv(P.U('uR'), u.R); gl.uniform3fv(P.U('uU'), u.U); gl.uniform3fv(P.U('uF'), u.F);
        gl.uniform3fv(P.U('uCutN'), u.cutN); gl.uniform3fv(P.U('uCutN2'), u.cutN2); gl.uniform1f(P.U('uCut'), u.cut ? 1 : 0);
        gl.uniform1f(P.U('uView'), u.view); gl.uniform1f(P.U('uRb'), u.Rb); gl.uniform1f(P.U('uPhase'), u.fase ? 1 : 0); gl.uniform1f(P.U('uLight'), u.claro ? 1 : 0);
    };
    return {
        gl, webgl: true,
        get perdido() { return perdido; },
        limpia() { gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); },
        // u: {R, U, F, view, Rb, iso, mx, Z, n, l, k, modo, fase, claro, cut, cutN, cutN2, cur, ns, exp}
        pintaVolumen(u) {
            this.limpia(); gl.disable(gl.BLEND); gl.useProgram(PV.p); gl.bindVertexArray(vaoV); comunes(PV, u);
            gl.uniform1f(PV.U('uIso'), u.iso); gl.uniform1f(PV.U('uMx'), u.mx); gl.uniform1f(PV.U('uZ'), u.Z); gl.uniform1f(PV.U('uNu'), u.nu || 0); gl.uniform1f(PV.U('uRef'), u.ref); gl.uniform1f(PV.U('uExp'), u.exp || 1); gl.uniform1f(PV.U('uCur'), u.cur ? 1 : 0);
            gl.uniform1i(PV.U('uN'), u.n); gl.uniform1i(PV.U('uL'), u.l); gl.uniform1i(PV.U('uK'), u.k); gl.uniform1i(PV.U('uMode'), u.modo); gl.uniform1i(PV.U('uNS'), u.ns); gl.uniform1i(PV.U('uTodos'), u.isoK ? 1 : 0); gl.uniform1fv(PV.U('uIsoK'), u.isoK || [1, 1, 1, 1, 1, 1, 1]);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        hib: !!PH,
        // u: lo común + {orbs: [{c, A, B, zs, zp, ks, iso, alfa, R, col, colN}], atomos: [{p, r, col}], enlaces: [{a, b, r, col}], modo, ns, exp, ref, mx}
        pintaHibridos(u) {
            this.limpia(); gl.disable(gl.BLEND); gl.useProgram(PH.p); gl.bindVertexArray(vaoV); comunes(PH, u);
            const os = u.orbs.slice(0, HMX), n = os.length, f = (k) => new Float32Array(HMX * k);
            const C = f(3), D = f(4), Zt = f(3), I = f(1).fill(1), A = f(1), Ri = f(1), Co = f(3), Cn = f(3);
            os.forEach((o, i) => { C.set(o.c, i * 3); D.set([o.A, o.B[0], o.B[1], o.B[2]], i * 4); Zt.set([o.zs, o.zp, o.ks], i * 3); I[i] = o.iso; A[i] = o.alfa; Ri[i] = o.R; Co.set(o.col, i * 3); Cn.set(o.colN, i * 3); });
            gl.uniform1i(PH.U('uN'), n); gl.uniform3fv(PH.U('uC'), C); gl.uniform4fv(PH.U('uD'), D); gl.uniform3fv(PH.U('uZt'), Zt);
            gl.uniform1fv(PH.U('uIso'), I); gl.uniform1fv(PH.U('uA'), A); gl.uniform1fv(PH.U('uRi'), Ri); gl.uniform3fv(PH.U('uCol'), Co); gl.uniform3fv(PH.U('uColN'), Cn);
            const at = u.atomos.slice(0, 12), pa = new Float32Array(48), pc = new Float32Array(36);
            at.forEach((a, i) => { pa.set([a.p[0], a.p[1], a.p[2], a.r], i * 4); pc.set(a.col, i * 3); });
            gl.uniform1i(PH.U('uNA'), at.length); gl.uniform4fv(PH.U('uAt'), pa); gl.uniform3fv(PH.U('uAc'), pc);
            const en = u.enlaces.slice(0, 24), ba = new Float32Array(96), bb = new Float32Array(72), bc = new Float32Array(72);
            en.forEach((e, i) => { ba.set([e.a[0], e.a[1], e.a[2], e.r], i * 4); bb.set(e.b, i * 3); bc.set(e.col, i * 3); });
            gl.uniform1i(PH.U('uNB'), en.length); gl.uniform4fv(PH.U('uBa'), ba); gl.uniform3fv(PH.U('uBb'), bb); gl.uniform3fv(PH.U('uBc'), bc);
            gl.uniform1i(PH.U('uMode'), u.modo); gl.uniform1i(PH.U('uNS'), u.ns); gl.uniform1f(PH.U('uExp'), u.exp || 1); gl.uniform1f(PH.U('uRef'), u.ref || 1); gl.uniform1f(PH.U('uMx'), u.mx || 1);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        espera() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, _px); },
        ptsReserva(n) { cap = n; gl.bindBuffer(gl.ARRAY_BUFFER, bP); const d = new Float32Array(n * 5); for (let i = 0; i < n; i++) d[i * 5 + 3] = -1e9; gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); },
        ptsEscribe(desde, datos) { gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferSubData(gl.ARRAY_BUFFER, desde * 20, datos); },
        // u: lo común + {tiempo, vida, acum, px, cuantos}
        pintaPuntos(u) {
            this.limpia(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(PP.p); gl.bindVertexArray(vaoP); comunes(PP, u);
            gl.uniform1i(PP.U('uPal'), u.paleta ? 1 : 0);
            if (u.paleta) { const a = new Float32Array(48), b = new Float32Array(48); u.paleta.forEach((p, i) => { if (i < 16) { a.set(p[0], i * 3); b.set(p[1], i * 3); } }); gl.uniform3fv(PP.U('uPc'), a); gl.uniform3fv(PP.U('uPn'), b); }
            gl.uniform1f(PP.U('uTime'), u.tiempo); gl.uniform1f(PP.U('uLife'), u.vida); gl.uniform1f(PP.U('uAcum'), u.acum ? 1 : 0); gl.uniform1f(PP.U('uPx'), u.px);
            gl.drawArrays(gl.POINTS, 0, Math.min(cap, u.cuantos));
        },
    };
}

// Alternativa sin WebGL2: solo la nube de puntos, en un lienzo 2D
function crearMotor2D(cv) {
    const g = cv.getContext('2d'); let D = new Float32Array(0), cap = 0;
    return {
        webgl: false, perdido: false,
        limpia() { g.clearRect(0, 0, cv.width, cv.height); },
        pintaVolumen() { this.limpia(); }, espera() { },
        ptsReserva(n) { cap = n; D = new Float32Array(n * 5); for (let i = 0; i < n; i++) D[i * 5 + 3] = -1e9; },
        ptsEscribe(desde, datos) { D.set(datos, desde * 5); },
        pintaPuntos(u) {
            this.limpia(); const w = cv.width, h = cv.height, m = Math.min(w, h) / 2, n = Math.min(cap, u.cuantos);
            const cols = u.claro ? ['#d1540f', '#1454bd', '#0d666f'] : ['#ff8f3d', '#5ca8ff', '#6bdbdb'];
            for (let i = 0; i < n; i++) {
                const j = i * 5, x = D[j], y = D[j + 1], z = D[j + 2], ed = (u.tiempo - D[j + 3]) / u.vida;
                if (!u.acum && (ed > 1 || ed < 0)) continue;
                if (u.cut && x * u.cutN[0] + y * u.cutN[1] + z * u.cutN[2] > 0 && x * u.cutN2[0] + y * u.cutN2[1] + z * u.cutN2[2] > 0) continue;
                const d = -(x * u.F[0] + y * u.F[1] + z * u.F[2]) / u.Rb, joven = u.tiempo - D[j + 3] < 0.2;
                g.globalAlpha = Math.min(1, (u.acum ? 0.6 : Math.pow(1 - ed, 1.5)) * (0.48 + 0.26 * (d + 1)) + (joven ? 0.5 : 0));
                g.fillStyle = joven && !u.claro ? '#fff' : cols[u.fase || u.paleta ? (D[j + 4] > 0 ? 0 : 1) : 2];
                const r = u.px * 0.3 * (1 + 0.42 * d) * (joven ? 1.4 : 1);
                g.beginPath(); g.arc(w / 2 + (x * u.R[0] + y * u.R[1] + z * u.R[2]) / u.view * m, h / 2 - (x * u.U[0] + y * u.U[1] + z * u.U[2]) / u.view * m, r, 0, 6.2832); g.fill();
            }
            g.globalAlpha = 1;
        },
    };
}
// Base de la cámara (ortográfica): R derecha, U arriba, F hacia dentro. El eje z es la vertical.
function baseCamara(yaw, pitch) {
    const cp = Math.cos(pitch), c = [cp * Math.cos(yaw), cp * Math.sin(yaw), Math.sin(pitch)], F = c.map(v => -v);
    let R = [F[1], -F[0], 0]; const m = Math.hypot(R[0], R[1]) || 1; R = R.map(v => v / m);
    const U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
    return { R, U, F };
}
