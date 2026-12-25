/* Kino: Nachbearbeitung auf der Grafikkarte. Das Bild der Teilchen landet erst in einer Textur, dann kommen Leuchten,
   Lichtschweife beim Flug, ein Lichthof in der Farbe des Motivs und Abdunkeln am Rand dazu.
   Auf schwachen Geräten (Stufe 2) oder wenn etwas fehlt, zeichnet der Schwarm wie früher direkt. */
(() => {
  'use strict';
  const VS = `#version 300 es
  out vec2 v; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`, kopf = `#version 300 es
  precision highp float; in vec2 v; out vec4 o; uniform sampler2D uA, uB, uC, uD, uE; uniform highp sampler2D uT; uniform vec4 uF, uG; uniform vec2 uW, uO; uniform vec2 uS; uniform vec4 uP, uQ; uniform vec3 uL; uniform vec2 uV; uniform float uZ;\n`;
  // Helles herausziehen und verkleinern
  const HELL = kopf + `void main(){ vec4 s = vec4(0.); for (int i = 0; i < 4; i++) s += texture(uA, v + (vec2(i & 1, i >> 1) - .5) * 2. * uS); s *= .25; float m = max(s.r, max(s.g, s.b)), sat = m - min(s.r, min(s.g, s.b)), k = smoothstep(uP.x, uP.x + .38, m + sat * uP.y); o = vec4(s.rgb * k, 1.); }`;
  const KLEIN = kopf + `void main(){ vec3 s = texture(uA, v).rgb * 4.; for (int i = 0; i < 4; i++) s += texture(uA, v + (vec2(i & 1, i >> 1) - .5) * 2. * uS).rgb; o = vec4(s / 8., 1.); }`;
  const GROSS = kopf + `void main(){ vec3 s = vec3(0.); s += texture(uA, v + vec2(-2., 0.) * uS).rgb + texture(uA, v + vec2(2., 0.) * uS).rgb + texture(uA, v + vec2(0., 2.) * uS).rgb + texture(uA, v + vec2(0., -2.) * uS).rgb; for (int i = 0; i < 4; i++) s += 2. * texture(uA, v + (vec2(i & 1, i >> 1) - .5) * 2. * uS).rgb; o = vec4(s / 12. * uP.x + texture(uB, v).rgb, 1.); }`;
  const SCHWEIF = kopf + `void main(){ vec4 a = texture(uA, v), b = texture(uB, v + uP.yz) * uP.x; o = max(a, b - .004); }`;
  // Kamera-Unschärfe: Wie weit ist dieser Punkt von der Schärfe weg? uF: Ort der Schärfe und Stärke, uG: Bildmitte, Maß, Pixel je Punkt
  const UN = `float un(vec2 v){ float z = (1. - 2. * texture(uT, v).r) * 900.; if (z < -880.) return uF.w * .8; vec2 p = (vec2(v.x, 1. - v.y) * uW - uG.xy) * (1000. - z) / 1000.; return smoothstep(.16, 1., (abs(z - uF.z) * 1.15 + length(p - uF.xy) * .5) / uG.z) * uF.w; }`;
  const OBJEKTIV = kopf + UN + `
  void main(){ float m = un(v), R = uP.x; vec4 s = texture(uA, v); float g = 1.; for (int i = 1; i < 30; i++) { float f = sqrt(float(i) / 30.), w = float(i) * 2.39996; vec2 o2 = vec2(cos(w), sin(w)) * f, q = v + o2 * R * uS; float n = un(q); vec4 c = texture(uA, q); float k = smoothstep(f - .12, f + .08, max(n, m * .55)) * (1. + 3. * pow(max(c.r, max(c.g, c.b)), 5.)); s += c * k; g += k; } o = s / g; }`;
  const SPIEGEL = kopf + `const vec2 T[9] = vec2[](vec2(0.), vec2(.9, .2), vec2(-.7, .6), vec2(.1, -.95), vec2(-.5, -.5), vec2(.5, .8), vec2(-.95, -.1), vec2(.6, -.6), vec2(-.1, .5));
  void main(){ vec3 s = vec3(0.); for (int i = 0; i < 9; i++) s += texture(uA, v + T[i] * uS * uP.x).rgb; o = vec4(s / 9. * uP.y, 0.); }`;
  // Lichtstrahlen: Von jedem Punkt ein Stück Richtung Lampe schauen. Was davor steht, wirft einen Schatten in die Luft.
  const STRAHL = kopf + `float r(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){ vec2 d = uP.xy - v; float s = 0., j = r(gl_FragCoord.xy); for (int i = 0; i < 12; i++) s += 1. - texture(uA, v + d * (float(i) + j) / 12. * .75).a; s /= 12.; s *= s;
    vec2 q = (v - uP.xy) * vec2(1., uQ.x); float w = atan(q.x, -q.y), b = .62 + .38 * sin(w * 19. + uQ.y * .13) * sin(w * 33. - uQ.y * .09 + 1.3); b *= smoothstep(.5, 0., abs(w - uP.z)); o = vec4(vec3(s * b * exp(-dot(q, q) * .32)), 1.); }`;
  const FERTIG = kopf + UN + `float r(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    vec4 s = texture(uA, v); if (uF.w > .01) s = mix(s, texture(uE, v), smoothstep(.06, .3, un(v))), s.rgb *= 1. - uG.w * smoothstep(.1, .9, un(v)); float frei = (1. - .9 * smoothstep(uV.x, uV.y, 1. - v.y)) * (1. - .88 * smoothstep(uO.x, uO.y, v.y)); s *= frei; vec3 g = texture(uB, v).rgb * (.35 + .65 * frei); vec4 t = texture(uC, v) * frei; float korn = (r(gl_FragCoord.xy + uQ.w) - .5) / 255.;
    vec2 d = (v - uP.xy) * vec2(1., uQ.x); float hof = exp(-dot(d, d) * uQ.y);
    if (uQ.z > .5) {   // heller Grund: Schweife wie Farbe im Wasser, kein Leuchten
      float a = t.a * uP.w * (1. - s.a); o = vec4(s.rgb + t.rgb * uP.w * (1. - s.a), s.a + a) * uZ; o.rgb += korn; return;
    }
    vec3 licht = uL * hof * (1. + .0 * d.x), glut = g * uP.z + max(t.rgb - s.rgb, 0.) * uP.w;
    vec2 e = v - .5; float rand = smoothstep(.35, .95, dot(e, e) * 2.1) * .42;
    vec3 strahl = (uL * .8 + .035) * texture(uD, v).r * uQ.z * -1.; vec3 c = (s.rgb + licht * (1. - s.a) + strahl * (1. - s.a * .7) + glut) * uZ; o = vec4(c * (1. - rand) + korn, max(s.a, rand));
  }`;
  class Kino {
    constructor(gl) {
      this.gl = gl; const bau = (t, q) => { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, vs = bau(gl.VERTEX_SHADER, VS);
      const p = (q) => { const g = gl.createProgram(); gl.attachShader(g, vs); gl.attachShader(g, bau(gl.FRAGMENT_SHADER, q)); gl.linkProgram(g); if (!gl.getProgramParameter(g, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(g)); const u = {}; for (const k of ['uA', 'uB', 'uC', 'uD', 'uS', 'uP', 'uQ', 'uL', 'uV', 'uZ', 'uE', 'uT', 'uF', 'uG', 'uW', 'uO']) u[k] = gl.getUniformLocation(g, k); return { g, u }; };
      this.hell = p(HELL); this.klein = p(KLEIN); this.gross = p(GROSS); this.schweif = p(SCHWEIF); this.fertig = p(FERTIG); this.spiegelP = p(SPIEGEL); this.strahlP = p(STRAHL); this.objektiv = p(OBJEKTIV); this.leer = gl.createVertexArray(); this.w = this.h = 0; this.flug = 0;
    }
    ziel(w, h, tief) {
      const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let d = null; let dt = null; if (tief === 'lesbar') { dt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, dt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dt, 0); } else if (tief) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Kino: Zeichenfläche fehlt'); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, d, dt, w, h };
    }
    groesse(w, h) {
      if (w === this.w && h === this.h) return; const gl = this.gl; for (const z of this.alle || []) { gl.deleteTexture(z.t); gl.deleteFramebuffer(z.f); if (z.d) gl.deleteRenderbuffer(z.d); if (z.dt) gl.deleteTexture(z.dt); }
      this.w = w; this.h = h; this.szene = this.ziel(w, h, 'lesbar'); this.st = []; let a = w, b = h; for (let i = 0; i < 5; i++) { a = Math.max(2, Math.round(a / (i ? 2 : 4))); b = Math.max(2, Math.round(b / (i ? 2 : 4))); this.st.push(this.ziel(a, b)); } this.auf = this.st.slice(0, 4).map((z) => this.ziel(z.w, z.h)); const u = Math.round(w / 2), v = Math.round(h / 2); this.s1 = this.ziel(u, v); this.s2 = this.ziel(u, v); this.sp = this.ziel(u, v, true); this.ob = this.ziel(u, v); this.st1 = this.ziel(Math.round(w / 5), Math.round(h / 5)); this.alle = [this.szene, ...this.st, ...this.auf, this.s1, this.s2, this.sp, this.st1, this.ob];
    }
    spiegelAnfang() { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.sp.f); gl.viewport(0, 0, this.sp.w, this.sp.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
    spiegelEnde() { const gl = this.gl; gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(this.leer); this.lauf(this.spiegelP, this.szene, [this.sp], (u) => { gl.uniform2f(u.uS, 1 / this.sp.w, 1 / this.sp.h); gl.uniform4f(u.uP, 3.2, .62, 0, 0); }); }
    anfang(w, h) { this.groesse(w, h); this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.szene.f); }
    lauf(prog, ziel, tex, satz) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, ziel ? ziel.f : null); gl.viewport(0, 0, ziel ? ziel.w : this.w, ziel ? ziel.h : this.h); gl.useProgram(prog.g); tex.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t || t); gl.uniform1i(prog.u[['uA', 'uB', 'uC', 'uD', 'uE', 'uT'][i]], i); }); satz(prog.u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    ende(s, dt) {
      const gl = this.gl, hell = s.hell; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.leer);
      const S = this.st, px = (z) => [1 / z.w, 1 / z.h], fliegt = s.zeit < (s.fertigUm || 0) || s.knall > .01; this.flug += ((fliegt ? 1 : 0) - this.flug) * Math.min(1, dt * (fliegt ? 8 : 2.4));
      const un = s.fest && s.scharfMix > .01, F = s.scharfOrt2 || [0, 0, 0], objektiv = (u) => { gl.uniform4f(u.uF, F[0], F[1], F[2], un ? s.scharfMix : 0); gl.uniform4f(u.uG, s.mitte[0] + s.schub, s.mitte[1], s.weit * s.zoom, s.hell ? 0 : s.dunkler || 0); gl.uniform2f(u.uW, s.W, s.H); };
      if (un) this.lauf(this.objektiv, this.ob, [this.szene, this.szene, this.szene, this.szene, this.szene, this.szene.dt], (u) => { gl.uniform2f(u.uS, 1 / this.w, 1 / this.h); gl.uniform4f(u.uP, 13 * s.dpr, 0, 0, 0); objektiv(u); });
      if (!hell) {
        this.lauf(this.hell, S[0], [this.szene], (u) => { gl.uniform2f(u.uS, ...px(this.szene)); gl.uniform4f(u.uP, s.fest ? .84 : .56, .2, 0, 0); });
        for (let i = 1; i < 5; i++) this.lauf(this.klein, S[i], [S[i - 1]], (u) => gl.uniform2f(u.uS, ...px(S[i - 1])));
        let v = S[4]; for (let i = 3; i >= 0; i--) { this.lauf(this.gross, this.auf[i], [v, S[i]], (u) => { gl.uniform2f(u.uS, ...px(v)); gl.uniform4f(u.uP, .92, 0, 0, 0); }); v = this.auf[i]; }
      }
      const an = !hell && s.fest && !s.stufe, ort = [s.mitte[0] / s.W - .62, 1.16]; if (an) this.lauf(this.strahlP, this.st1, [this.szene], (u) => { const q = [s.mitte[0] / s.W - ort[0], (1 - s.mitte[1] / s.H - ort[1]) * s.H / s.W]; gl.uniform4f(u.uP, ort[0], ort[1], Math.atan2(q[0], -q[1]), 0); gl.uniform4f(u.uQ, s.H / s.W, s.zeit, 0, 0); });
      if (this.flug > .01) { this.lauf(this.schweif, this.s2, [this.szene, this.s1], (u) => gl.uniform4f(u.uP, Math.exp(-dt * (hell ? 6.5 : 4.6)), 0, 0, 0)); [this.s1, this.s2] = [this.s2, this.s1]; }
      this.lauf(this.fertig, null, [this.szene, hell ? S[4] : this.auf[0], this.s1, this.st1, this.ob, this.szene.dt], (u) => { objektiv(u); const l = s.licht || [0, 0, 0], k = s.lichtStark * (1 + .07 * Math.sin(s.zeit * 1.1)); gl.uniform4f(u.uP, s.mitte[0] / s.W, 1 - (s.mitte[1] + (s.lichtHoch || 0)) / s.H, s.fest ? .24 : .24, this.flug * (hell ? .55 : .8)); gl.uniform4f(u.uQ, s.H / s.W, 4.4, hell ? 1 : an ? -1 : 0, (s.zeit * 60) % 97); gl.uniform3f(u.uL, l[0] * k, l[1] * k, l[2] * k); const a = s.fest && s.saum ? s.saum / s.H : 2; gl.uniform2f(u.uV, a - .03, a + .05); const ob = s.fest && s.saumOben ? 1 - s.saumOben / s.H : 2; gl.uniform2f(u.uO, ob - .035, ob + .03); gl.uniform1f(u.uZ, s.blende); });
      gl.activeTexture(gl.TEXTURE0);
    }
  }
  window.Kino = Kino;
})();
