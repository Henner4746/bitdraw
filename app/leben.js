/* Leben: Jede Form bewegt sich so, wie sie es in echt tut. Haie schlängeln, Wale schlagen auf und ab, Flügel schlagen, Tiere atmen,
   Bäume wiegen sich, Planeten drehen. Gerechnet auf der Grafikkarte; dieselbe Rechnung gibt es in JavaScript für die Schilder. */
(() => {
  'use strict';
  const ART = { fisch: 1, wal: 2, fluegel: 3, atmet: 4, kriecht: 5, wogt: 6, paddelt: 7, weht: 8, dreht: 9, schaukelt: 10, schwebt: 11, pumpt: 12, pendelt: 13 }, MAX = 6;
  // Ortskoordinaten einer Form: x nach vorn (Kopf), y nach unten, z zur Seite, jeweils -1 bis 1. c.z ist die halbe Höhe, c.w die Stärke.
  const GLSL = `
  uniform int uLebN; uniform vec4 uLebA[${MAX}], uLebB[${MAX}], uLebC[${MAX}]; uniform float uLebMix;
  void leben(inout vec3 B, inout vec3 N, float id, float zeit, float da) {
    float mix0 = uLebMix * da; if (mix0 < .004) return;
    for (int k = 0; k < ${MAX}; k++) { if (k >= uLebN) break; vec4 a = uLebA[k]; if (id < a.x || id > a.y) continue;
      vec4 b = uLebB[k], c = uLebC[k]; vec3 v = (B - b.xyz) / b.w, q = vec3(v.x * c.x - v.z * c.y, v.y, v.z * c.x + v.x * c.y), n = vec3(N.x * c.x - N.z * c.y, N.y, N.z * c.x + N.x * c.y), d = vec3(0.);
      float t = zeit * a.w, hoch = clamp((c.z - q.y) / (2. * c.z), 0., 1.), w = 0.; int art = int(a.z + .5);
      if (art == 1 || art == 2) { float u = max(0., .6 - q.x), s = (.006 + .045 * u * u) * sin(q.x * 3. + t * 2.5); if (art == 1) d.z = s * 1.25; else d.y = s; d.y += .018 * sin(t * .8); n.x += (art == 1 ? n.z : n.y) * .35 * u * cos(q.x * 3. + t * 2.5) * .3; }
      else if (art == 3) { float s = smoothstep(.1, .42, abs(q.z)), f = .62 * sin(t) * s; d.y = -sin(f) * abs(q.z) + .03 * sin(t + 1.6) * (1. - s); d.z = q.z * (cos(f) - 1.); n.y += f * .5 * sign(q.z) * n.z; }
      else if (art == 4) { float brust = exp(-(q.x - .05) * (q.x - .05) * 3.), fest = smoothstep(.12, .62, hoch), kopf = smoothstep(.32, .95, q.x) * fest, rute = smoothstep(.45, 1., -q.x) * fest, atem = sin(t * 1.5); d.y = -.012 * atem * fest + .022 * kopf * sin(t * .72); d.z = q.z * .05 * atem * brust * fest + .05 * kopf * sin(t * .47) + .11 * rute * rute * sin(t * 1.35); d.x = .006 * atem * fest; }
      else if (art == 5) { d.z = .022 * sin(q.x * 6. + t * 2.6); d.y = -.008 * abs(sin(t * 2.6 + q.x * 4.)); }
      else if (art == 6) { float u = 1. - hoch; d.x = .075 * u * u * sin(q.y * 4.2 - t * 1.9 + q.z * 2.); d.z = .075 * u * u * cos(q.y * 3.7 - t * 1.6 + q.x * 2.); d.y = .025 * sin(t * 1.1); d.xz += q.xz * .05 * sin(t * 1.9) * u; }
      else if (art == 7) { float s = smoothstep(.22, .7, abs(q.z)); d.y = .17 * s * sin(t * 1.5 + q.x * 1.4) + .02 * sin(t * .75); d.x = .05 * s * cos(t * 1.5); }
      else if (art == 8) { float h = hoch * hoch; d.x = .05 * h * sin(t * .85) + .009 * hoch * sin(t * 3.1 + q.x * 11. + q.z * 8.); d.z = .028 * h * sin(t * .63 + 1.); d.y = .006 * hoch * sin(t * 2.7 + q.x * 9.); }
      else if (art == 9 || art == 13) { w = art == 9 ? t * .32 : .55 * sin(t * .34); float C = cos(w * mix0), S = sin(w * mix0); if (art == 9) { C = cos(w); S = sin(w); } vec3 r = vec3(q.x * C + q.z * S, q.y, q.z * C - q.x * S); n = vec3(n.x * C + n.z * S, n.y, n.z * C - n.x * S); d = (r - q) / mix0; }
      else if (art == 10 || art == 11) { float r = (art == 10 ? .06 : .045) * sin(t * .9), s = (art == 10 ? .035 : .03) * sin(t * .67 + .8); d = vec3(q.y * -s, q.x * s - q.z * r + .022 * sin(t * .8), q.y * r); }
      else if (art == 12) { float a2 = sin(t * 1.25); d = q * vec3(.045, .03, .055) * a2; }
      d *= c.w; q += d * mix0; B = b.xyz + vec3(q.x * c.x + q.z * c.y, q.y, q.z * c.x - q.x * c.y) * b.w; N = vec3(n.x * c.x + n.z * c.y, n.y, n.z * c.x - n.x * c.y); break; }
  }`;
  const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // Derselbe Weg für einen einzelnen Punkt (Schilder)
  function punkt(L, p, zeit, m0) {
    const { c, m, cw, sw, gy, st, tempo, art } = L, v = [(p[0] - c[0]) / m, (p[1] - c[1]) / m, (p[2] - c[2]) / m], q = [v[0] * cw - v[2] * sw, v[1], v[2] * cw + v[0] * sw], t = zeit * tempo, hoch = Math.max(0, Math.min(1, (gy - q[1]) / (2 * gy))), d = [0, 0, 0], S = Math.sin, C = Math.cos;
    if (art === 1 || art === 2) { const u = Math.max(0, .6 - q[0]), s = (.006 + .045 * u * u) * S(q[0] * 3 + t * 2.5); if (art === 1) d[2] = s * 1.25; else d[1] = s; d[1] += .018 * S(t * .8); }
    else if (art === 3) { const s = glatt(.1, .42, Math.abs(q[2])), f = .62 * S(t) * s; d[1] = -S(f) * Math.abs(q[2]) + .03 * S(t + 1.6) * (1 - s); d[2] = q[2] * (C(f) - 1); }
    else if (art === 4) { const fest = glatt(.12, .62, hoch), kopf = glatt(.32, .95, q[0]) * fest, rute = glatt(.45, 1, -q[0]) * fest, atem = S(t * 1.5); d[1] = -.012 * atem * fest + .022 * kopf * S(t * .72); d[2] = .05 * kopf * S(t * .47) + .11 * rute * rute * S(t * 1.35); d[0] = .006 * atem * fest; }
    else if (art === 6) { const u = 1 - hoch; d[0] = .075 * u * u * S(q[1] * 4.2 - t * 1.9 + q[2] * 2); d[2] = .075 * u * u * C(q[1] * 3.7 - t * 1.6 + q[0] * 2); d[1] = .025 * S(t * 1.1); }
    else if (art === 7) { const s = glatt(.22, .7, Math.abs(q[2])); d[1] = .17 * s * S(t * 1.5 + q[0] * 1.4) + .02 * S(t * .75); d[0] = .05 * s * C(t * 1.5); }
    else if (art === 8) { const h = hoch * hoch; d[0] = .05 * h * S(t * .85); d[2] = .028 * h * S(t * .63 + 1); }
    else if (art === 9 || art === 13) { const w = art === 9 ? t * .32 : .55 * S(t * .34) * m0, a = C(w), b = S(w); d[0] = (q[0] * a + q[2] * b - q[0]) / m0; d[2] = (q[2] * a - q[0] * b - q[2]) / m0; }
    else if (art === 10 || art === 11) { const r = (art === 10 ? .06 : .045) * S(t * .9), s = (art === 10 ? .035 : .03) * S(t * .67 + .8); d[0] = -q[1] * s; d[1] = q[0] * s - q[2] * r + .022 * S(t * .8); d[2] = q[1] * r; }
    else if (art === 12) { const a = S(t * 1.25); d[0] = q[0] * .045 * a; d[1] = q[1] * .03 * a; d[2] = q[2] * .055 * a; }
    for (let j = 0; j < 3; j++) q[j] += d[j] * st * m0; return [c[0] + (q[0] * cw + q[2] * sw) * m, c[1] + q[1] * m, c[2] + (q[2] * cw - q[0] * sw) * m];
  }
  window.Leben = { ART, MAX, GLSL, punkt };
})();
