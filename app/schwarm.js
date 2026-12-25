/* Schwarm: ein Vorrat an Teilchen, aus dem sich Grafiken Teil für Teil bedienen (WebGL2).
   Jedes Teilchen kennt Start, Ziel und Startzeit; die Bewegung rechnet die Grafikkarte. */
(() => {
  'use strict';
  // Licht für feste Körper: von links oben vorn. Die Schattenkarte zeigt, was das Licht zuerst trifft.
  const LICHT = (() => { const v = [-.46, -.74, .5], l = Math.hypot(...v); return v.map((x) => x / l); })();
  const LU = (() => { const v = [LICHT[2], 0, -LICHT[0]], l = Math.hypot(...v); return v.map((x) => x / l); })(), LV = [LICHT[1] * LU[2] - LICHT[2] * LU[1], LICHT[2] * LU[0] - LICHT[0] * LU[2], LICHT[0] * LU[1] - LICHT[1] * LU[0]];
  const v3 = (v) => `vec3(${v.map((x) => x.toFixed(6)).join(',')})`, SK = 1024;
  const LEB = window.Leben ? window.Leben.GLSL : 'uniform float uLebMix; void leben(inout vec3 B, inout vec3 N, float id, float zeit, float da) {}';
  const SVS = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aA; layout(location=1) in vec4 aB; layout(location=4) in vec4 aCb; layout(location=5) in vec4 aT; layout(location=6) in vec3 aM;
  uniform float uZeit, uZoom, uWeit; uniform mat3 uR; uniform vec3 uUr;${LEB}
  void main(){
    float e = clamp((uZeit - aT.x) / aT.y, 0., 1.); bool wirft = aB.w > .5 && aB.w < 1.05 && aM.z <= 0. && aCb.a > .99 && e > .6;
    vec3 ort = aB.xyz, quer = vec3(0., 1., 0.); if (wirft) leben(ort, quer, aM.y, uZeit, e); vec3 p = mix(aA, uR * (ort - uUr) * uZoom, e * e * (3. - 2. * e));
    gl_Position = wirft ? vec4(dot(p, ${v3(LU)}) / uWeit, dot(p, ${v3(LV)}) / uWeit, -dot(p, ${v3(LICHT)}) / uWeit, 1.) : vec4(9.);
    gl_PointSize = max(2., aT.w * uZoom * ${(SK / 2).toFixed(1)} / uWeit * 1.25);
  }`;
  const SFS = `#version 300 es
  precision highp float; out vec4 o; void main(){ vec2 q = gl_PointCoord * 2. - 1.; if (dot(q, q) > 1.) discard; vec3 e = fract(gl_FragCoord.z * vec3(1., 255., 65025.)); e -= e.yzz * vec3(1. / 255., 1. / 255., 0.); o = vec4(e, 1.); }`;   // Tiefe in drei Farbkanälen: Tiefentexturen liest nicht jeder Treiber im Vertexprogramm
  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aA; layout(location=1) in vec4 aB; layout(location=2) in vec3 aN;
  layout(location=3) in vec4 aCa; layout(location=4) in vec4 aCb; layout(location=5) in vec4 aT; layout(location=6) in vec3 aM;
  uniform vec2 uRes; uniform vec2 uMitte; uniform float uSchub; uniform float uZeit, uDpr, uPuls, uFokus, uFokusMix, uHalo, uZoom, uWirbel, uKern, uRuhe, uFest;
  uniform mat3 uR; uniform vec3 uFinger;
  uniform vec4 uScharf, uFeld, uStoss; uniform vec3 uNeig, uGlut; uniform float uKnall; uniform int uNur; uniform vec4 uSpiegel; uniform vec2 uSchein; uniform float uTitel; uniform float uPunkt, uStreu; flat out float vU;
  uniform highp sampler2D uKarte; uniform float uWeit, uHell; uniform int uProben; uniform vec3 uRand, uUr;
  out vec4 vC; flat out float vFest; flat out vec4 vS; uniform vec3 uGrund;
  const vec2 R16[16] = vec2[](vec2(-.94,-.4),vec2(.95,-.77),vec2(-.09,-.93),vec2(.34,.29),vec2(-.92,.46),vec2(-.82,-.88),vec2(-.38,.28),vec2(.97,.18),vec2(.44,-.98),vec2(.54,-.47),vec2(-.26,-.42),vec2(.79,.19),vec2(-.24,1.),vec2(-.81,.91),vec2(.2,.79),vec2(.14,-.14));
  ${LEB}
  #ifdef OHNE_SCHATTEN
  float sonne(vec3 p, float weit, float ab){ return .86; }
  #else
  float sonne(vec3 p, float weit, float ab){   // 1 = im Licht, 0 = im Schatten, weiche Kante
    vec3 q = vec3(dot(p, ${v3(LU)}), dot(p, ${v3(LV)}), -dot(p, ${v3(LICHT)})) / uWeit * .5 + .5; float s = 0.;
    for (int i = 0; i < uProben; i++) { ivec2 o = ivec2((q.xy + R16[i] * weit / uWeit * .5) * 1024.); s += dot(texelFetch(uKarte, clamp(o, ivec2(0), ivec2(1023)), 0).rgb, vec3(1., 1. / 255., 1. / 65025.)) < q.z - ab / uWeit * .5 ? 0. : 1.; } return s / float(uProben);
  }
  #endif
  uniform vec4 uLinie[14]; uniform vec3 uText[14];   // mitwandernde Beschriftungen: Linie von/bis, Textort und Sichtbarkeit
  void main(){
    if (uNur == 3) { if (aCb.a > .95 || aB.w < .5 || aB.w > 1.1 || aM.z > 0. || fract(aM.x * 97.31) > uSchein.x) { gl_Position = vec4(9.); gl_PointSize = 0.; vC = vec4(0.); vFest = 0.; vU = 0.; vS = vec4(0.); return; } } else if (uNur > 0) { bool schrift = (aM.y > 9990. && aB.w < .5) || aB.w > 1.4; if (schrift != (uNur > 1)) { gl_Position = vec4(9.); gl_PointSize = 0.; vC = vec4(0.); vFest = 0.; vU = 0.; vS = vec4(0.); return; } }
    if ((uTitel < .01 && aM.y > 9997.5) || (uSpiegel.w > .5 && (aB.w < .5 || aB.w > 1.1 || aM.z > 0. || aM.y < .5))) { gl_Position = vec4(9.); gl_PointSize = 0.; vC = vec4(0.); vFest = 0.; vU = 0.; vS = vec4(0.); return; }
    float t = clamp((uZeit - aT.x) / aT.y, 0., 1.);
    float e = t < .5 ? 4.*t*t*t : 1. - pow(-2.*t+2., 3.) / 2.;
    float spin = aB.w, seed = aM.x, hell = 1.;
    vec3 B = aB.xyz, aQ = aN;
    if (spin > .5 && spin < 1.1 && aM.z <= 0.) leben(B, aQ, aM.y, uZeit, e);
    if (spin > .5) {
      float tiefe = 1. + uPuls * (1. - .35 * smoothstep(-120., 160., B.y));
      B = uR * ((B - uUr) * tiefe) * uZoom;
      if (uKern > 0. && B.z < 0. && length(B.xy) < uKern * uZoom) hell = 0.;
      if (spin > 2.5) { int k = int(aB.x + .5); B = vec3(aN.z < 0. ? uText[k].xy + aN.xy : mix(uLinie[k].xy, uLinie[k].zw, aN.z), 30.); hell *= uText[k].z; }
      else if (spin > 1.5) B += vec3(aN.xy, 30.);
      else if (dot(aN, aN) > .1) { float nz = (uR * aN).z; hell *= mix(.07, 1., smoothstep(-.15, .6, nz)) + .45 * pow(1. - abs(nz), 3.); }
    }
    vec3 p; float a = 1.;
    if (aM.z > 0.) {
      vec3 A = spin > .5 ? uR * (aA - uUr) * uZoom : aA;
      float f = fract(uZeit * aM.z + seed);
      p = mix(A, B, f); a = t;
      p.xy += (vec2(fract(seed*91.7), fract(seed*47.3)) - .5) * 5.;
    } else {
      p = mix(aA, B, e);
      float bogen = sin(3.14159 * e), w = seed * 6.28318 + uZeit * .6;
      p.xy += bogen * uWirbel * vec2(cos(w + p.y * .012), sin(w * 1.3 + p.x * .012)) * (.35 + fract(seed * 13.7));
      p.z += bogen * 140. * (fract(seed * 7.3) - .3);
    }
    float frei = aM.y < .5 ? 1. : 0.;
    if (uStreu > .001 && spin > .5 && spin < 1.5) { float w = smoothstep(.15, 1., sin(aB.y * .016 + aB.x * .009 - uZeit * 1.1) * .5 + .5) * uStreu; p += vec3(sin(aB.y * .03 + uZeit + seed * 6.), cos(aB.x * .03 - uZeit * .8 + seed * 6.), sin(seed * 40. + uZeit)) * vec3(46., 46., 90.) * w * (.25 + seed); }
    vec2 treib = vec2(sin(uZeit * .23 + seed * 40.), cos(uZeit * .19 + seed * 71.));
    p.xy += treib * mix(.05, 26., frei);
    if (uFinger.z > 0.) { vec2 d = p.xy - uFinger.xy + vec2(spin > .5 && spin < 2.5 ? uSchub * e : 0., 0.); float l = length(d) + .01; float nah = uFinger.z * exp(-l*l/1300.); if (uFest > .5 && spin > .5 && spin < 1.1) { float r1 = fract(seed * 77.7), r2 = fract(seed * 31.3), auf = step(.45, fract(seed * 11.9)); vec2 wirbel = vec2(cos(r1 * 6.28 + uZeit * 3.), sin(r1 * 6.28 + uZeit * 3.)); p.xy += (d / l * 5. + wirbel * (4. + 20. * r2)) * nah * .5 * auf; p.z += nah * 30. * r2 * auf; } else p.xy += d / l * 34. * nah * mix(.25, 1., frei); }
    float stoss = 0.;
    if (spin > .5 && spin < 1.5 && aM.z <= 0.) {
      if (uStoss.w >= 0.) { vec3 d = p - uStoss.xyz; float l = length(d) + .01, q = (l - uStoss.w * 620.) / 46.; stoss = exp(-q * q) * exp(-uStoss.w * 2.1); p += d / l * stoss * 24.; }
      if (uKnall > .001) { vec3 d = normalize(p + vec3(.01, .02, .03)); float r1 = fract(seed * 77.7), r2 = fract(seed * 31.3); p += (d * (50. + 330. * r1 * r1) + vec3(sin(seed * 60. + uZeit * 1.4), cos(seed * 47. + uZeit * 1.2), sin(seed * 33. - uZeit)) * (30. + 60. * r2)) * uKnall; }
    }
    if (spin < .5 && frei > .5) p.xy += uNeig.xy * (p.z + 60.) * .5;
    vec3 pq = p, hoch = uR * vec3(0., 1., 0.); float fern = 1.;   // Spiegelung im Boden: derselbe Körper, an der Standfläche umgeklappt
    if (uSpiegel.w > .5) { float h = dot(p - uR * (vec3(0., uSpiegel.x, 0.) - uUr) * uZoom, hoch); if (h > 2.) { gl_Position = vec4(9.); gl_PointSize = 0.; vC = vec4(0.); vFest = 0.; vU = 0.; vS = vec4(0.); return; } pq = p - 2. * h * hoch; fern = exp(h / (uSpiegel.y * uZoom)) * uSpiegel.w; }
    float persp = 1000. / max(120., 1000. - pq.z);
    float schub = spin > .5 && spin < 2.5 ? uSchub * e : 0.;   // das Modell rückt zur Seite, Überschrift und Schilder bleiben
    vec2 s = (uMitte + vec2(schub, 0.) + pq.xy * persp) / uRes * 2. - 1.;
    bool boden = spin > 1.1 && spin < 1.3, koerper = spin > .5 && spin < 1.5 && aM.z <= 0.; float frei0 = aM.y < .5 ? 1. : 0.;
    gl_Position = vec4(s.x, -s.y, uFest > .5 ? (koerper ? clamp(-pq.z / 900., -.85, .85) : frei0 > .5 ? .95 : spin > 2.5 ? (aN.z < -2.5 ? -.94 : aN.z < -1.5 ? -.93 : aN.z < 0. ? -.95 : -.92) : aM.z > 0. ? -.9 : -.95) : 0., 1.);
    float fok = uFokus > .5 && aM.y < 9000. ? (abs(aM.y - uFokus) < .5 ? 1.25 : mix(1., .5, uFokusMix)) : 1.;
    float g = mix(aT.z, aT.w, e) * persp;
    gl_PointSize = max(1., g * uDpr * (uHalo > 0. ? uHalo : 1.));
    vec4 c = mix(aCa, aCb, e);
    float funkeln = frei > .5 ? (.6 + .4 * sin(uZeit * (1. + seed * 2.) + seed * 90.)) * uRuhe : 1.;
    vFest = uFest > .5 && koerper ? 1. : 0.; vU = 0.; if (vFest > .5 && !boden) fok = uScharf.w > 0. ? 1. : mix(1., fok, .8);
    if (vFest > .5) {
      vec3 n = uR * aQ; float da = dot(aN, aN); vS = vec4(0.); if (da > .1 && da < .9) { n = normalize(n); if (n.z < 0.) n = -n; }   // dünne Flächen (kurze Normale) zeigen immer ihre Vorderseite
      float sicht = uSpiegel.w > .5 ? n.z - 2. * dot(n, hoch) * hoch.z : n.z;
      if (boden) {   // Bühne: auf hellem Grund ein gerasterter Schatten, auf dunklem ein Lichtkegel mit Schatten darin
        float s = sonne(p, 7., 2.) * .45 + sonne(p, 20., 3.) * .33 + sonne(p, 46., 3.) * .22, rand = aCb.a, st = uHell > .5 ? (1. - s) : s * .62 + .02; st *= rand * t;
        gl_PointSize *= uZoom * (n.z < .02 ? 0. : 1.) * sqrt(clamp(st, 0., 1.)); if (st < .03) gl_PointSize = 0.; vFest = 2.; vC = vec4(c.rgb, uHell > .5 ? 1. : .34);
      } else {
        if (da > .1 && sicht < -.12 && e > .97) { gl_Position = vec4(9.); gl_PointSize = 0.; vC = vec4(0.); return; }   // Rückseite: gar nicht erst rechnen
        if (da < .1) n = vec3(0., -.5, .86);
        vec3 f = c.rgb * c.rgb, himmel = mix(vec3(.62, .7, .86), uGrund * uGrund, .28) * (uHell > .5 ? 1. : .75) + .07, unten = mix(vec3(.3, .24, .2), uGrund * uGrund, .3) * .5 + .03;
        float nl = dot(n, ${v3(LICHT)}), s = sonne(p + n * 2.5, 3.5, 2.2), ecke = .42 + .58 * sonne(p + n * 9., 26., 4.); if (da < .1) { s = 1.; ecke = 1.; }   // Sterne und Elektronen leuchten selbst
        float haupt = max(0., nl * .86 + .14) * mix(.1, 1., s);
        vec3 licht = vec3(1.22, 1.12, .96) * haupt + mix(unten, himmel, .5 - .5 * n.y) * ecke * 1.05;
        vec3 rot = f * vec3(1.15, .85, .8) * smoothstep(.45, 0., abs(nl - .06)) * .16 * s;   // warme Kante zwischen Licht und Schatten
        float kante = pow(1. - clamp(n.z, 0., 1.), 3.2) * smoothstep(-.2, .7, n.x * .75 - n.y * .5 + .25);
        vec3 h = normalize(${v3(LICHT)} + vec3(0., 0., 1.)); float glanz = pow(max(0., dot(n, h)), 34.) * s * .34;
        vec3 l = f * licht + rot + uRand * kante * .5 * ecke + glanz;
        if (aCb.a > 1.001) {   // Strich: Richtung steckt als Winkel in der Deckkraft, bezogen auf die Fläche
          vec3 U = normalize(cross(aQ, abs(aQ.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), V = cross(aQ, U); float w = (aCb.a - 1.) * 3.14159; vec3 d = uR * (U * cos(w) + V * sin(w)); float ld = length(d.xy);
          vS = vec4(ld > .05 ? d.xy / ld : vec2(1., 0.), mix(1., 3.1, ld), 1.); gl_PointSize *= 2.2; l *= .9 + .28 * fract(seed * 57.3);
        }
        if (aCb.a < .95) gl_PointSize *= 1.3, l = f * (1.5 + .3 * sin(uZeit * 2.3 + (B.x + B.y) * .02)) + .1 * kante;   // leuchtet von selbst
        float glueh = (e > .985 ? exp(-max(0., uZeit - aT.x - aT.y) * 2.6) : .55 * e) * (1. - .72 * max(c.r, max(c.g, c.b))); l += (f * 1.25 + uGlut * .32) * glueh * uNeig.z + (uGlut * .9 + f * .8) * stoss * (uHell > .5 ? .35 : 1.);   // frisch eingeschlagen glüht es nach, die Druckwelle leuchtet
        gl_PointSize *= mix(.3, 1., e * e) * uZoom;   // im Flug fein, erst beim Einrasten volle Größe
        if (da > .1 && sicht < -.12 && e > .97) gl_PointSize = 0.;
        float bahn = (p.x + p.y * .45 + uWeit * 1.5 - fract(uZeit / 6.5) * uWeit * 5.2) / (uWeit * .13); l += (f * .75 + uGlut * .09) * exp(-bahn * bahn) * step(.5, uNeig.z) * step(.985, e);
        if (uScharf.w > .01 && uNur < 1) {   // Ohne Kinolicht: Schärfe wie bei einer Kamera: Was nicht auf der Höhe des Fingers liegt, zerfließt in große Lichtscheiben
          float un = smoothstep(.2, .95, (abs(p.z - uScharf.z) * 1.15 + length(p.xy - uScharf.xy) * .62) / uWeit) * uScharf.w; vU = un;
          gl_PointSize = gl_PointSize * (1. + un * 1.3) + un * 5. * uDpr; gl_Position.xy += (vec2(fract(seed * 77.7), fract(seed * 31.3)) - .5) * un * 26. / uRes; if (un > .22) vS.w = 0.; l *= 1. + un * .12;
        }
        if (uNur == 3) { vFest = 0.; vU = 4.; vC = vec4(c.rgb, .02 * e * e * (1. + .22 * sin(uZeit * 2.3 + seed * 5.))); gl_PointSize = uSchein.y * uZoom * uDpr * (.7 + .6 * fract(seed * 13.1)); return; }
        vec3 k = l * .74; if (uHell < .5) { float grau = dot(k, vec3(.3, .59, .11)); k = max(vec3(0.), mix(vec3(grau), k, 1.22)); } vec3 film = uHell > .5 ? l / (1. + l * .16) : k * (2.51 * k + .03) / (k * (2.43 * k + .59) + .14) * .9;   // auf dunklem Grund Filmkurve: satte Schatten, Lichter laufen weich aus statt auszubrennen
        vC = vec4(mix(uGrund, sqrt(clamp(film, 0., 1.)), min(1., fok)) * fern, c.a);
      }
    } else {
      if (uFeld.x > 0. && koerper) {   // Mengen: Feld mit weichem Rand, feine Schicht und Gestalt blenden ein
        if (aM.y < 2.5) { vec2 r = smoothstep(vec2(0.), vec2(9.), uFeld.xy - abs(B.xy)); hell *= r.x * r.y * (aM.y > 1.5 ? uFeld.z : 1.) * (1. - uFeld.w); gl_PointSize *= uPunkt; } else hell *= uFeld.w;
      }
      if (uHell < .5 && uFest < .5 && spin < .5 && frei < .5 && aM.y < 9990. && uNeig.z > .5) { float bahn = (p.x + p.y * .5 + 420. - fract(uZeit / 5.5) * 1500.) / 46.; c.rgb += (vec3(.55) + c.rgb * .5) * exp(-bahn * bahn) * .55; }
      vC = vec4(c.rgb, c.a * a * hell * fok * funkeln * (aM.y > 9997.5 ? uTitel : 1.)); if (frei > .5 && aT.w > 8.) vU = 2.;
    }
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec4 vC; flat in float vFest, vU; flat in vec4 vS; uniform float uDpr; out vec4 o; uniform float uForm, uHalo, uAdd;
  void main(){
    gl_FragDepth = gl_FragCoord.z;
    vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q), a;
    if (vFest > .5) { if (d > 1. || vC.a < .3) discard; if (vU > .03 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233)) + vU * 9.) * 43758.5453) < vU * .62 + d * vU * .3) discard; if (vFest > 1.5) { o = vec4(vC.rgb * vC.a, vC.a); return; }
      if (vS.w > .5) {   // heller Strich auf dunklem Grundton: So bleiben zwischen den Strichen Fugen statt Löcher
        vec2 s = vec2(dot(q, vS.xy), dot(q, vec2(-vS.y, vS.x)) * vS.z); float ds = dot(s, s);
        if (ds > 1.) { if (d > .5) discard; gl_FragDepth = gl_FragCoord.z + .004; o = vec4(vC.rgb * vC.rgb * .46 + vC.rgb * .24, 1.); return; }
        o = vec4(vC.rgb * (1.04 - .2 * ds) - .05 * s.y, 1.); return;
      }
      float perle = dot(vec3(q, sqrt(1. - d)), vec3(-.46, -.66, .6)); o = vec4(vC.rgb * (.9 + .2 * perle) + .05 * smoothstep(.86, 1., perle), 1.); return; }
    if (vU > 3.5) { if (d > 1.) discard; o = vec4(vC.rgb * pow(1. - d, 2.6) * vC.a, 0.); return; }   // Lichthof um alles, was von selbst leuchtet
    if (uHalo > 0.) a = pow(max(0., 1. - d), 2.) * .045;
    else if (vU > 1.5) a = pow(max(0., 1. - d), 1.6);
    else if (uForm < .5) a = 1.;
    else { if (d > 1.) discard; a = uForm < 1.5 ? 1. - d * .55 : smoothstep(1., .72, d); }
    a *= min(vC.a, 1.4);
    o = vec4(vC.rgb * a, uAdd > .5 ? 0. : min(a, 1.));
  }`;
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  class Schwarm {
    constructor(canvas, n, o = {}) {
      this.c = canvas; this.N = n; this.masse = o.fest || null; this.stufe = 0;   // 1 und 2: sparsamer zeichnen, wenn das Handy nicht mitkommt
      const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: !!o.fest });
      if (!gl) throw new Error('WebGL2 fehlt');
      const bau = (typ, src) => { const s = gl.createShader(typ); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const binde = (vs) => { const p = gl.createProgram(); gl.attachShader(p, bau(gl.VERTEX_SHADER, vs)); gl.attachShader(p, bau(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
      let p; this.schatten = !/ohneschatten/.test(location.search) && !o.ohneSchatten; const ohne = VS.replace('#version 300 es\n', '#version 300 es\n#define OHNE_SCHATTEN 1\n');   // Kann ein Grafiktreiber die Schattenkarte nicht, geht es ohne weiter
      try { p = binde(this.schatten ? VS : ohne); } catch (e) { console.error(e); this.schatten = false; p = binde(ohne); } this.p = p;
      this.namen = () => { this.u = {}; for (const k of ['uRes','uMitte','uSchub','uZeit','uDpr','uPuls','uFokus','uFokusMix','uHalo','uZoom','uWirbel','uKern','uRuhe','uFest','uGrund','uLinie','uText','uR','uFinger','uForm','uAdd','uKarte','uWeit','uHell','uRand','uUr','uProben','uScharf','uFeld','uPunkt','uStreu','uStoss','uNeig','uGlut','uKnall','uNur','uSpiegel','uTitel','uSchein','uLebN','uLebA','uLebB','uLebC','uLebMix']) this.u[k] = gl.getUniformLocation(this.p, k); }; this.namen(); this.ohneSchatten = () => { if (!this.schatten) return; this.schatten = false; this.p = binde(ohne); this.namen(); if (this.beiOhne) this.beiOhne(); };
      const ps = this.ps = gl.createProgram(); gl.attachShader(ps, bau(gl.VERTEX_SHADER, SVS)); gl.attachShader(ps, bau(gl.FRAGMENT_SHADER, SFS)); gl.linkProgram(ps); if (!gl.getProgramParameter(ps, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(ps));
      this.us = {}; for (const k of ['uZeit', 'uZoom', 'uWeit', 'uR', 'uUr', 'uLebN', 'uLebA', 'uLebB', 'uLebC', 'uLebMix']) this.us[k] = gl.getUniformLocation(ps, k); this.weit = 200; this.schub = this.schubZiel = 0; this.ur = [0, 0, 0]; this.hell = false; this.rand = [.3, .4, .6];
      this.karte = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.karte); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SK, SK, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.karte, 0); const tief = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, tief); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SK, SK); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, tief); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const br = [3, 4, 3, 4, 4, 4, 3];
      this.d = br.map((b) => new Float32Array(n * b));
      this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
      this.b = br.map((b, i) => { const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, this.d[i], gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, b, gl.FLOAT, false, 0, 0); return q; });
      this.zeit = 0; this.yaw = 0; this.kipp = 0; this.zoom = 1; this.R = new Float32Array(9);
      this.fokus = 0; this.fokusMix = 0; this.finger = [0, 0, 0]; this.kern = 0; this.ruhe = 1; this.ruheZiel = 1; this.fest = false; this.grund = [0, 0, 0]; this.linien = new Float32Array(56); this.texte = new Float32Array(42); this.vorBild = null; this.pulsAn = false; this.puls = 0; this.wiegen = 0; this.drehX = 0; this.drehY = 0;
      this.welt = { form: 1, add: true, halo: 7, wirbel: 60, staub: [1, 1, 1, .4] };
      this.naechste = 1; this.frei = []; this.scharf = [0, 0, 0]; this.scharfZiel = 0; this.scharfMix = 0; this.neu = new Set(); this.feld = [0, 0, 0, 0]; this.punkt = 1; this.streu = 0; this.stoss = [0, 0, 0, -1]; this.leben = []; this.lebMix = 0; this.lebZiel = 1; this.lebA = new Float32Array(24); this.lebB = new Float32Array(24); this.lebC = new Float32Array(24); this.lage = [0, 0, 0, 1]; this.schein = null; this.titel = this.titelZiel = 1; this.boden = null; this.knall = 0; this.knallZiel = 0; this.knallHalt = false; this.blende = 1; this.blendeZiel = 1; this.blendeTempo = 8; this.neig = [0, 0]; this.neigZiel = [0, 0]; this.kamY = 0; this.kamX = 0; this.licht = [0, 0, 0]; this.lichtZiel = [0, 0, 0]; this.lichtStark = 1; this.glut = [1, .7, .4]; this.kino = null; if (window.Kino && !o.ohneKino && !/ohnekino/.test(location.search)) try { this.kino = new window.Kino(gl); } catch (e) { console.warn('Kino aus:', e.message); }
      const M = this.d[6], T = this.d[5];
      for (let i = 0; i < n; i++) { M[i * 3] = Math.random(); T[i * 4 + 1] = 1; this.frei.push(i); }
      this.mischen(this.frei); this.groesse();
      for (let i = 0; i < n; i++) this.alsStaub(i, 0, 1);
      this.dirty = true; this.matrix();
    }
    mischen(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } }
    groesse() {
      if (this.masse) { [this.W, this.H, this.dpr] = this.masse; this.c.width = Math.round(this.W * this.dpr); this.c.height = Math.round(this.H * this.dpr); this.mitte = this.mitte || [this.W / 2, this.H * .4]; return; }   // feste Maße: Clip
      this.dpr = Math.min([3, 2, 1.5][this.stufe], devicePixelRatio || 1); this.W = this.c.clientWidth || innerWidth; this.H = this.c.clientHeight || innerHeight;
      this.c.width = Math.round(this.W * this.dpr); this.c.height = Math.round(this.H * this.dpr);
      this.mitte = this.mitte || [this.W / 2, this.H * .4];
    }
    matrix() {
      const y = this.yaw + Math.sin(this.zeit * .35) * this.wiegen + this.drehX + this.kamY + this.neig[0] * .55, x = Math.max(-1.5, Math.min(1.5, this.kipp + this.drehY + this.kamX + this.neig[1] * .4));
      const a = Math.cos(y), b = Math.sin(y), c = Math.cos(x), d = Math.sin(x);
      // Spalten: erst um y, dann um x
      this.R.set([a, d * b, -c * b, 0, c, d, b, -d * a, c * a]);
    }
    drehen(x, y, z) { const R = this.R; return [R[0]*x+R[3]*y+R[6]*z, R[1]*x+R[4]*y+R[7]*z, R[2]*x+R[5]*y+R[8]*z]; }
    // Punkt im Modell -> Bildschirm
    schirm(x, y, z) { const q = this.drehen(x - this.ur[0], y - this.ur[1], z - this.ur[2]).map((v) => v * this.zoom), p = 1000 / (1000 - q[2]); return [this.mitte[0] + this.schub + q[0] * p, this.mitte[1] + q[1] * p, q[2]]; }
    jetzt(i) {   // sichtbare Stelle eines Teilchens, damit der nächste Flug dort beginnt
      const [A, B, N, , , T, M] = this.d, t = Math.max(0, Math.min(1, (this.zeit - T[i*4]) / T[i*4+1]));
      let x = B[i*4], y = B[i*4+1], z = B[i*4+2]; const s = B[i*4+3], aus = this.lage;
      if (s > .5) { const R = this.R, p = x - this.ur[0], q0 = y - this.ur[1], r = z - this.ur[2], zo = this.zoom; x = (R[0] * p + R[3] * q0 + R[6] * r) * zo; y = (R[1] * p + R[4] * q0 + R[7] * r) * zo; z = (R[2] * p + R[5] * q0 + R[8] * r) * zo; if (s > 2.5) { const k = Math.round(B[i*4]), L = this.linien, q = this.texte, f = N[i*3+2]; x = f < 0 ? q[k*3] + N[i*3] : L[k*4] + (L[k*4+2] - L[k*4]) * f; y = f < 0 ? q[k*3+1] + N[i*3+1] : L[k*4+1] + (L[k*4+3] - L[k*4+1]) * f; z = 30; } else if (s > 1.5) { x += N[i*3]; y += N[i*3+1]; } }
      if (M[i*3+2] > 0) { aus[0] = x; aus[1] = y; aus[2] = z; aus[3] = 1; return aus; }
      const e = t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3) / 2, k = i * 3; if (s > .5 && s < 2.5) x += this.schub;   // mal e beim Mischen
      aus[0] = A[k] + (x - A[k]) * e; aus[1] = A[k+1] + (y - A[k+1]) * e; aus[2] = A[k+2] + (z - A[k+2]) * e; aus[3] = e; return aus;   // immer dasselbe Feld, gleich auslesen
    }
    starten(i, warten, dauer) {
      const [A, , , Ca, Cb, T] = this.d, j = this.jetzt(i), e = Number.isFinite(j[3]) ? j[3] : 1; if (!Number.isFinite(T[i*4+2])) T[i*4+2] = 1;
      for (let k = 0; k < 3; k++) A[i*3+k] = Number.isFinite(j[k]) ? j[k] : 0;
      for (let k = 0; k < 4; k++) Ca[i*4+k] += (Cb[i*4+k] - Ca[i*4+k]) * e;
      T[i*4+2] += (T[i*4+3] - T[i*4+2]) * e;
      T[i*4] = this.zeit + (warten || 0); T[i*4+1] = Math.max(.01, dauer || 1);   // nie NaN: ein einziger falscher Wert ließe das Teilchen für immer stehen
    }
    alsStaub(i, warten, dauer) {
      this.starten(i, warten, dauer);
      const [, B, N, , Cb, T, M] = this.d, f = this.welt.staub, sicht = Math.random() < .09; T[i*4+2] = Math.min(T[i*4+2], 2.2);
      B[i*4] = (Math.random() - .5) * this.W * 1.25; B[i*4+1] = (Math.random() - .5) * this.H * 1.35 + (this.H / 2 - this.mitte[1]); B[i*4+2] = (Math.random() - .7) * 260; B[i*4+3] = 0;
      N[i*3] = N[i*3+1] = N[i*3+2] = 0;
      Cb[i*4] = f[0]; Cb[i*4+1] = f[1]; Cb[i*4+2] = f[2]; Cb[i*4+3] = sicht ? f[3] * Math.random() : 0;
      T[i*4+3] = .8 + Math.random() * 1.2; M[i*3+1] = 0; M[i*3+2] = 0; if (Math.random() < .0005) { T[i*4+3] = 10 + Math.random() * 26; Cb[i*4+3] = .05 + Math.random() * .08; B[i*4+2] = 160 + Math.random() * 260; B[i*4] *= .8; B[i*4+1] *= .8; }
    }
    /* punkte: flaches Array, 11 Werte je Punkt: x y z  nx ny nz  r g b a  groesse ; reihe 0..1 steckt in o.reihe(i) */
    teil(punkte, o = {}) {
      const id = o.id || this.naechste++, n = Math.min(punkte.length / 11, this.frei.length), st = ruhig();
      const [A, B, N, , Cb, T, M] = this.d, dauer = st ? .01 : (o.dauer || 1.1), zug = st ? 0 : (o.zug || 0), spin = o.spin || 0, liste = [];
      const schritt = punkte.length / 11 / Math.max(1, n); const paar = o.fliessen && !st && n > 50 ? this.paaren(punkte, n, schritt, spin) : null;
      for (let k = 0; k < n; k++) {
        const i = paar ? paar[0][k] : this.frei.pop(), q = (paar ? paar[1][k] : Math.floor(k * schritt)) * 11; liste.push(i);
        const r = o.reihe ? o.reihe(punkte, q, k / n) : k / n;
        this.starten(i, zug * r + (st ? 0 : Math.random() * .12), dauer * (st ? 1 : .75 + Math.random() * .5));
        B[i*4] = punkte[q]; B[i*4+1] = punkte[q+1]; B[i*4+2] = punkte[q+2]; B[i*4+3] = spin;
        N[i*3] = punkte[q+3]; N[i*3+1] = punkte[q+4]; N[i*3+2] = punkte[q+5];
        Cb[i*4] = punkte[q+6]; Cb[i*4+1] = punkte[q+7]; Cb[i*4+2] = punkte[q+8]; Cb[i*4+3] = punkte[q+9];
        T[i*4+3] = punkte[q+10]; M[i*3+1] = id; M[i*3+2] = 0;
      }
      this.fertigUm = Math.max(this.fertigUm || 0, this.zeit + zug + dauer * 1.4 + .4); this.dirty = true; return { id, liste };
    }
    paaren(P, n, schritt, spin) {
      const I = this.frei.splice(this.frei.length - n, n), m = Math.max(1, Math.round(Math.sqrt(n / 14)));
      // erst in Zeilen, dann in jeder Zeile nach x: Schlüssel und Nummer stecken zusammen in einer Zahl, so sortiert der Browser ohne Vergleichsfunktion
      const S = new Float64Array(n), ordnen = (X, Y) => { for (let k = 0; k < n; k++) S[k] = Math.round((Y[k] + 4000) * 64) * 131072 + k; S.sort(); const s = Math.ceil(n / m), r = new Int32Array(n); for (let j = 0; j < n; j++) r[j] = S[j] % 131072; for (let j = 0; j < n; j++) S[j] = Math.floor(j / s) * 68719476736 + Math.round((Math.max(-3999, Math.min(3999, X[r[j]])) + 4000) * 64) * 131072 + r[j]; S.sort(); for (let j = 0; j < n; j++) r[j] = S[j] % 131072; return r; };
      const ax = new Float32Array(n), ay = new Float32Array(n), zx = new Float32Array(n), zy = new Float32Array(n), R = this.R, ux = this.ur[0], uy = this.ur[1], uz = this.ur[2];
      for (let k = 0; k < n; k++) { const q = Math.floor(k * schritt) * 11, j = this.jetzt(I[k]); ax[k] = j[0]; ay[k] = j[1]; if (spin > .5) { const a = P[q] - ux, b = P[q + 1] - uy, c = P[q + 2] - uz; zx[k] = R[0] * a + R[3] * b + R[6] * c; zy[k] = R[1] * a + R[4] * b + R[7] * c; } else { zx[k] = P[q]; zy[k] = P[q + 1]; } }
      const von = ordnen(ax, ay), nach = ordnen(zx, zy), v2 = new Int32Array(n), n2 = new Int32Array(n); for (let k = 0; k < n; k++) { v2[k] = I[von[k]]; n2[k] = Math.floor(nach[k] * schritt); } return [v2, n2];
    }
    // Lebende Formen anmelden: { von, bis (Nummern), art, tempo, st, c (Mitte), m (Maß), cw, sw, gy (halbe Höhe) }
    lebenSenden(u) { const gl = this.gl, L = this.leben, A = this.lebA, B = this.lebB, C = this.lebC; L.forEach((l, i) => { A.set([l.von, l.bis, l.art, l.tempo], i * 4); B.set([...l.c, l.m], i * 4); C.set([l.cw, l.sw, l.gy, l.st], i * 4); }); gl.uniform1i(u.uLebN, L.length); gl.uniform4fv(u.uLebA, A); gl.uniform4fv(u.uLebB, B); gl.uniform4fv(u.uLebC, C); gl.uniform1f(u.uLebMix, L.length ? this.lebMix : 0); }
    // Druckwelle von einem Punkt des Modells aus; Knall: alles stiebt auseinander und findet zurück
    welle(p) { if (ruhig()) return; const q = p ? this.drehen(p[0] - this.ur[0], p[1] - this.ur[1], p[2] - this.ur[2]).map((v) => v * this.zoom) : [0, 0, 0]; this.stoss = [...q, 0]; }
    sprengen(k = 1) { if (ruhig()) return; this.knallZiel = k; }
    // Teilchen, die dauernd von a nach b laufen (Datenpakete, Blut)
    fluss(a, b, n, farbe, groesse, tempo, o = {}) {
      const [A, B, N, Ca, Cb, T, M] = this.d, id = o.id || this.naechste++, st = ruhig();
      for (let k = 0; k < n && this.frei.length; k++) {
        const i = this.frei.pop();
        A.set(a, i*3); B.set([b[0], b[1], b[2], o.spin || 0], i*4); N.set([0,0,0], i*3);
        Ca.set([farbe[0], farbe[1], farbe[2], 0], i*4); Cb.set(farbe, i*4);
        T.set([this.zeit + (o.warten || 0), .8, groesse, groesse], i*4); M[i*3+1] = id; M[i*3+2] = st ? 1e-6 : tempo;
      }
      this.dirty = true; return id;
    }
    /* Schneller Tausch für die Reise: ein Körper wird zum nächsten, ohne Sortieren und ohne kleine Arrays.
       alt: Teilchen des alten Körpers in räumlicher Reihenfolge; Q: neuer Körper, 11 Werte je Punkt, ebenso geordnet, Maß 1 */
    tauschen(alt, Q, n, m, groesse, id, zug, dauer) {
      const [A, B, N, Ca, Cb, T, M] = this.d, R = this.R, ux = this.ur[0], uy = this.ur[1], uz = this.ur[2], zo = this.zoom, zeit = this.zeit, a = alt.length, st = ruhig(), F = this.frei, L = new Int32Array(n), W = this.W, H = this.H, f = this.welt.staub; if (a < n && F.length < n - a) n = a + F.length;
      const lage = [0, 0, 0, 1], wo = (i) => { const i4 = i * 4, i3 = i * 3, t = Math.max(0, Math.min(1, (zeit - T[i4]) / T[i4 + 1])), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; let x = B[i4], y = B[i4 + 1], z = B[i4 + 2]; if (B[i4 + 3] > .5) { const p = x - ux, q = y - uy, r = z - uz; x = (R[0] * p + R[3] * q + R[6] * r) * zo; y = (R[1] * p + R[4] * q + R[7] * r) * zo; z = (R[2] * p + R[5] * q + R[8] * r) * zo; } lage[0] = A[i3] + (x - A[i3]) * e; lage[1] = A[i3 + 1] + (y - A[i3 + 1]) * e; lage[2] = A[i3 + 2] + (z - A[i3 + 2]) * e; lage[3] = e; };
      const los = (i, warten, d, aus) => { const i4 = i * 4, i3 = i * 3; wo(aus); A[i3] = lage[0]; A[i3 + 1] = lage[1]; A[i3 + 2] = lage[2]; if (aus !== i) { const v = aus * 4; for (let k = 0; k < 4; k++) Ca[i4 + k] = Cb[v + k]; Ca[i4 + 3] = 0; T[i4 + 2] = 1; } else { const e = lage[3]; for (let k = 0; k < 4; k++) Ca[i4 + k] += (Cb[i4 + k] - Ca[i4 + k]) * e; T[i4 + 2] += (T[i4 + 3] - T[i4 + 2]) * e; } T[i4] = zeit + warten; T[i4 + 1] = st ? .01 : d; };
      let letzt = -1; const paar = new Int32Array(n * 2); for (let k = 0; k < n; k++) { const j = a ? Math.floor(k * a / n) : -1, neu = j === letzt || !a; paar[k * 2] = neu ? F.pop() : alt[j]; paar[k * 2 + 1] = a ? alt[j] : paar[k * 2]; if (neu) los(paar[k * 2], 0, 1, paar[k * 2 + 1]); letzt = j; }   // Wer dazukommt, startet bei seinem Nachbarn
      const bleibt = new Set(); if (a > n) { for (let k = 0; k < n; k++) bleibt.add(paar[k * 2]); for (let k = 0; k < a; k++) { const i = alt[k]; if (bleibt.has(i)) continue; const i4 = i * 4, i3 = i * 3; los(i, 0, .8, i); B[i4] = (Math.random() - .5) * W * 1.25; B[i4 + 1] = (Math.random() - .5) * H * 1.35 + (H / 2 - this.mitte[1]); B[i4 + 2] = (Math.random() - .7) * 260; B[i4 + 3] = 0; N[i3] = N[i3 + 1] = N[i3 + 2] = 0; Cb[i4] = f[0]; Cb[i4 + 1] = f[1]; Cb[i4 + 2] = f[2]; Cb[i4 + 3] = Math.random() < .09 ? f[3] * Math.random() : 0; T[i4 + 3] = .8 + Math.random() * 1.2; M[i3 + 1] = M[i3 + 2] = 0; F.push(i); } }
      for (let k = 0; k < n; k++) { const i = paar[k * 2], i4 = i * 4, i3 = i * 3, q = k * 11; if (paar[k * 2 + 1] === i) los(i, 0, 1, i); T[i4] = zeit + (st ? 0 : zug * Math.random()); T[i4 + 1] = st ? .01 : dauer * (.75 + Math.random() * .5); B[i4] = Q[q] * m; B[i4 + 1] = Q[q + 1] * m; B[i4 + 2] = Q[q + 2] * m; B[i4 + 3] = 1; N[i3] = Q[q + 3]; N[i3 + 1] = Q[q + 4]; N[i3 + 2] = Q[q + 5]; Cb[i4] = Q[q + 6]; Cb[i4 + 1] = Q[q + 7]; Cb[i4 + 2] = Q[q + 8]; Cb[i4 + 3] = Q[q + 9]; T[i4 + 3] = groesse; M[i3 + 1] = id; M[i3 + 2] = 0; L[k] = i; }
      this.fertigUm = Math.max(this.fertigUm || 0, zeit + zug + dauer * 1.25 + .1); this.dirty = true; return L.subarray(0, n);
    }
    // Neue Bildmitte, ohne dass etwas springt: Was gerade fliegt, startet dort, wo man es zuletzt gesehen hat
    versetzen(x, y) { const dx = this.mitte[0] - x, dy = this.mitte[1] - y, A = this.d[0]; this.mitte = [x, y]; if (!dx && !dy) return; for (let i = 0; i < A.length; i += 3) { A[i] += dx; A[i + 1] += dy; } this.dirty = true; }
    // halten: Teilchen, die stehen bleiben sollen (die Wolke beim Warten), bis freigeben() sie ins neue Bild schickt
    allesLoesen(halten) {
      const M = this.d[6], alt = [], rest = [], steht = halten ? new Set(halten) : null; this.fokus = 0; this.gehalten = halten || null;
      for (let i = 0; i < this.N; i++) { if (steht && steht.has(i)) { M[i*3+1] = 8999; continue; } if (M[i*3+1] > 0) { this.alsStaub(i, Math.random() * .15, .7 + Math.random() * .6); alt.push(i); } else rest.push(i); }
      this.mischen(alt); this.mischen(rest); this.frei = rest.concat(alt);   // eben noch Sichtbares baut zuerst das Neue
      this.naechste = 1; this.dirty = true;
    }
    freigeben() { const L = this.gehalten; if (!L) return; this.gehalten = null; const M = this.d[6]; for (const i of L) { M[i*3+1] = 0; this.starten(i, 0, .6); } this.mischen(L); this.frei.push(...L); this.dirty = true; }
    staubFarbe() { const [, , , , Cb, , M] = this.d, f = this.welt.staub; for (let i = 0; i < this.N; i++) if (M[i*3+1] < .5) { Cb[i*4] = f[0]; Cb[i*4+1] = f[1]; Cb[i*4+2] = f[2]; } this.dirty = true; }
    // Die Schattenkarte muss nur neu, wenn sich etwas bewegt; auf sparsamen Geräten höchstens jedes vierte Bild
    schattenNeu() { const k = [...this.R, this.zoom, ...this.ur].reduce((q, v, i) => q + v * (i + 1.37), 0), ruht = !this.leben.length && this.zeit > this.fertigUm && Math.abs(k - this.altK) < .0015; this.zaehler = (this.zaehler || 0) + 1; if (ruht || (this.stufe && this.zaehler % 4)) return false; this.altK = k; return true; }
    bild(dt) {
      // Nie mehr als zwei Bilder im Voraus abschicken. Braucht das erste mit Schatten über eine Sekunde, geht es ohne Schatten weiter.
      const G = this.gl, Z = this.zaeune = this.zaeune || []; while (Z.length && G.getSyncParameter(Z[0][0], G.SYNC_STATUS) === G.SIGNALED) G.deleteSync(Z.shift()[0]);
      if (Z.length && Z[0][2] && performance.now() - Z[0][1] > 1000 && !window.TAKT_MAX && !this.masse) this.ohneSchatten();
      if (Z.length > 2 && !window.TAKT_MAX && !this.masse) { this.zeit += dt; return; }
      const gl = this.gl, u = this.u, w = this.welt; this.zeit += dt; this.matrix(); if (this.vorBild) this.vorBild(dt);
      this.fokusMix += ((this.fokus ? 1 : 0) - this.fokusMix) * Math.min(1, dt * 9);
      if (this.pulsAn && !ruhig()) { const vor = this.schlag || 0, t = this.schlag = (vor + dt * (this.pulsHz || 1.05)) % 1; if (vor < .12 && t >= .12 && this.beiSchlag) this.beiSchlag(); this.puls = .055 * (Math.exp(-Math.pow((t - .12) / .06, 2)) + .6 * Math.exp(-Math.pow((t - .34) / .08, 2))); } else this.puls *= .9;
      gl.bindVertexArray(this.vao);
      if (this.dirty) { this.b.forEach((b, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.d[i]); }); this.dirty = false; this.neu.clear(); }
      for (const i of this.neu) { gl.bindBuffer(gl.ARRAY_BUFFER, this.b[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.d[i]); } this.neu.clear();   // Regler ändern nur Ort oder Farbe
      this.lebMix += ((ruhig() || this.zeit < (this.fertigUm || 0) - .6 ? 0 : this.lebZiel) - this.lebMix) * Math.min(1, dt * 1.6);
      if (this.fest && this.schatten && this.schattenNeu()) {   // erst aus Sicht des Lichts
        gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, SK, SK); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(this.ps); gl.uniform1f(this.us.uZeit, this.zeit); gl.uniform1f(this.us.uZoom, this.zoom); gl.uniform3f(this.us.uUr, ...this.ur); this.lebenSenden(this.us); gl.uniform1f(this.us.uWeit, this.weit * this.zoom); gl.uniformMatrix3fv(this.us.uR, false, this.R); gl.drawArrays(gl.POINTS, 0, this.N); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST);
      }
      for (let j = 0; j < 2; j++) this.neig[j] += (this.neigZiel[j] - this.neig[j]) * Math.min(1, dt * 7); for (let j = 0; j < 3; j++) this.licht[j] += (this.lichtZiel[j] - this.licht[j]) * Math.min(1, dt * 1.8);
      if (this.stoss[3] >= 0) { this.stoss[3] += dt; if (this.stoss[3] > 2.4) this.stoss[3] = -1; } this.knall += (this.knallZiel - this.knall) * Math.min(1, dt * (this.knallZiel > this.knall ? 9 : 2.6)); if (!this.knallHalt && this.knallZiel && this.knall > this.knallZiel * .97) this.knallZiel = 0; this.blende += (this.blendeZiel - this.blende) * Math.min(1, dt * this.blendeTempo);
      let kino = this.kino && this.stufe < 2 ? this.kino : null; if (kino) try { kino.anfang(this.c.width, this.c.height); } catch (e) { console.warn('Kino aus:', e.message); kino = this.kino = null; gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.karte);
      gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(this.p); gl.uniform1i(u.uKarte, 0); gl.uniform4f(u.uStoss, ...this.stoss); gl.uniform1f(u.uKnall, this.knall); this.titel += (this.titelZiel - this.titel) * Math.min(1, dt * 5); gl.uniform1f(u.uTitel, this.titel); gl.uniform4f(u.uSpiegel, 0, 1, 0, 0); gl.uniform3f(u.uNeig, this.neig[0], this.neig[1], ruhig() ? 0 : this.hell ? .55 : 1); gl.uniform3f(u.uGlut, ...this.glut); this.lebenSenden(u); gl.uniform4f(u.uFeld, ...this.feld); gl.uniform1f(u.uPunkt, this.punkt); gl.uniform1f(u.uStreu, this.streu); gl.uniform1i(u.uProben, [16, 5, 1][this.stufe]); gl.uniform1f(u.uWeit, this.weit * this.zoom); gl.uniform1f(u.uHell, this.hell ? 1 : 0); gl.uniform3f(u.uRand, ...this.rand); gl.uniform3f(u.uUr, ...this.ur);
      { const z = this.fest && Number.isFinite(this.schubZiel) ? this.schubZiel : 0; this.schub = Math.abs(z - this.schub) < .2 ? z : this.schub + (z - this.schub) * Math.min(1, dt * 2.5); } this.scharfMix += (this.scharfZiel - this.scharfMix) * Math.min(1, dt * 5); { const q = this.drehen(this.scharf[0] - this.ur[0], this.scharf[1] - this.ur[1], this.scharf[2] - this.ur[2]); this.scharfOrt2 = q.map((v) => v * this.zoom); gl.uniform4f(u.uScharf, q[0] * this.zoom, q[1] * this.zoom, q[2] * this.zoom, this.scharfMix < .01 ? 0 : this.scharfMix); }
      const add = w.add && !this.fest; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      if (this.fest) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); }
      gl.uniform2f(u.uRes, this.W, this.H); gl.uniform2f(u.uMitte, this.mitte[0], this.mitte[1]); gl.uniform1f(u.uSchub, this.schub); gl.uniform1f(u.uZeit, this.zeit); gl.uniform1f(u.uDpr, this.dpr);
      gl.uniform1f(u.uPuls, this.puls); gl.uniform1f(u.uFokus, this.fokus || (this.fokusMix > .02 ? this.letzter || 0 : 0)); gl.uniform1f(u.uFokusMix, this.fokusMix); if (this.fokus) this.letzter = this.fokus;
      gl.uniform1f(u.uZoom, this.zoom); gl.uniform1f(u.uWirbel, w.wirbel); gl.uniform1f(u.uKern, this.kern); this.ruhe += (this.ruheZiel - this.ruhe) * Math.min(1, dt * 2); gl.uniform1f(u.uRuhe, this.ruhe); gl.uniformMatrix3fv(u.uR, false, this.R); gl.uniform3f(u.uFinger, ...this.finger);
      gl.uniform1f(u.uForm, this.fest ? 2 : w.form); gl.uniform1f(u.uAdd, add ? 1 : 0); gl.uniform1f(u.uFest, this.fest ? 1 : 0); gl.uniform3f(u.uGrund, ...this.grund); if (this.fest) { gl.uniform4fv(u.uLinie, this.linien); gl.uniform3fv(u.uText, this.ohneWort ? new Float32Array(this.texte.length) : this.texte); }
      if (w.halo && !this.fest) { gl.uniform1f(u.uHalo, w.halo); gl.drawArrays(gl.POINTS, 0, (this.N / 5) | 0); }
      gl.uniform1f(u.uHalo, 0); gl.uniform1i(u.uNur, kino ? 1 : 0);
      if (kino && this.fest && !this.hell && !this.stufe && this.boden !== null && this.knall < .25 && this.drehen(0, -1, 0)[2] > .02) {   // der Boden glänzt: erst die Spiegelung, weich gezeichnet, dann der Körper darüber
        kino.spiegelAnfang(); gl.uniform1f(u.uDpr, this.dpr / 2); gl.disable(gl.BLEND); gl.uniform4f(u.uSpiegel, this.boden, this.weit * .42, 0, 1 - this.knall * 4); gl.uniform1i(u.uProben, 4); gl.drawArrays(gl.POINTS, 0, this.N); kino.spiegelEnde();
        gl.bindVertexArray(this.vao); gl.useProgram(this.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.karte); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.uniform1f(u.uDpr, this.dpr); gl.uniform4f(u.uSpiegel, 0, 1, 0, 0); gl.uniform1i(u.uProben, 16);
      }
      gl.drawArrays(gl.POINTS, 0, this.N); gl.disable(gl.DEPTH_TEST);
      if (kino) {   // Schrift kommt nach dem Leuchten, damit sie gestochen scharf bleibt
        kino.ende(this, dt); gl.bindVertexArray(this.vao); gl.useProgram(this.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.karte); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); if (this.fest) { gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); } if (this.schein && !this.hell && this.fest) { gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform2f(u.uSchein, Math.min(1, 64 / this.schein[0]), this.schein[1]); gl.uniform1i(u.uNur, 3); gl.drawArrays(gl.POINTS, 0, this.N); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); } gl.uniform1i(u.uNur, 2); gl.drawArrays(gl.POINTS, 0, this.N); gl.disable(gl.DEPTH_TEST);
      }
      const zaun = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (zaun) { gl.flush(); Z.push([zaun, performance.now(), this.fest && this.schatten]); }
    }
  }
  window.Schwarm = Schwarm;
})();
