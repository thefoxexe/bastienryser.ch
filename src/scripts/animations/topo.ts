/**
 * Courbes de niveau animées (WebGL2) : un champ de bruit fractal lu comme une carte
 * topographique. La souris soulève le terrain, le scroll le fait glisser.
 */

const VERT = `#version 300 es
in vec2 p;
void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseAmt;
uniform float uScroll;
uniform float uSeed;
uniform float uIntensity;
out vec4 o;

vec2 hash(vec2 p){
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p + uSeed) * 43758.5453123);
}
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(dot(hash(i), f), dot(hash(i + vec2(1,0)), f - vec2(1,0)), u.x),
             mix(dot(hash(i + vec2(0,1)), f - vec2(0,1)), dot(hash(i + vec2(1,1)), f - vec2(1,1)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for(int i = 0; i < 5; i++){ v += a * noise(p); p = r * p * 2.03; a *= 0.5; }
  return v;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes.y;
  vec2 m = uMouse * vec2(uRes.x / uRes.y, 1.0);
  float t = uTime * 0.035;
  vec2 q = uv * 1.6 + vec2(0.0, uScroll * 0.6);
  float h = fbm(q + vec2(t, -t * 0.6)) + 0.35 * fbm(q * 0.5 - t);
  float d = length(uv - m);
  h += uMouseAmt * 0.28 * exp(-d * d * 9.0);

  float n = h * 22.0;
  float f = fract(n);
  float w = fwidth(n);
  float line = 1.0 - smoothstep(0.0, w * 1.3, min(f, 1.0 - f));
  float idx = 1.0 - step(0.2, abs(fract((floor(n + 0.5)) / 5.0)));

  vec3 bg = vec3(0.051, 0.051, 0.047);
  vec3 paper = vec3(0.949, 0.945, 0.929);
  vec3 accent = vec3(1.0, 0.302, 0.102);
  float glow = exp(-d * d * 6.0) * uMouseAmt;
  vec3 lc = mix(paper * 0.3, paper * 0.62, idx);
  lc = mix(lc, accent, clamp(glow * 1.2, 0.0, 1.0) * (0.35 + 0.65 * idx));
  // vignette
  vec2 c = gl_FragCoord.xy / uRes - 0.5;
  float vig = smoothstep(0.95, 0.25, length(c));
  vec3 col = mix(bg, lc, line * vig * uIntensity);
  o = vec4(col, 1.0);
}`;

/** Rendu logiciel (pas de GPU) : on se contente d'une image fixe. */
function isSoftware(gl: WebGL2RenderingContext) {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  return /swiftshader|llvmpipe|software|basic render/i.test(name);
}

export function initTopo(canvas: HTMLCanvasElement, opts: { animate: boolean }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return () => {};
  if (isSoftware(gl)) opts = { animate: false };

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uRes = u('uRes'), uTime = u('uTime'), uMouse = u('uMouse'), uMouseAmt = u('uMouseAmt');
  const uScroll = u('uScroll'), uSeed = u('uSeed'), uInt = u('uIntensity');
  gl.uniform1f(uSeed, Number(canvas.dataset.seed || 1));
  gl.uniform1f(uInt, Number(canvas.dataset.intensity || 1));

  const mouse = { x: 0.7, y: 0.5, tx: 0.7, ty: 0.5, amt: 0, tamt: 0 };
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const q = opts.animate ? 0.6 : 0.75;
    canvas.width = Math.max(1, Math.round(w * dpr * q));
    canvas.height = Math.max(1, Math.round(h * dpr * q));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  };
  resize();

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / r.width;
    mouse.ty = 1 - (e.clientY - r.top) / r.height;
    mouse.tamt = 1;
  };
  const onLeave = () => (mouse.tamt = 0);

  let raf = 0;
  let visible = true;
  const start = performance.now();
  let last = 0;
  const frame = (now: number) => {
    if (opts.animate && now - last < 31) {
      raf = requestAnimationFrame(frame);
      return;
    }
    last = now;
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;
    mouse.amt += (mouse.tamt - mouse.amt) * 0.04;
    gl.uniform1f(uTime, opts.animate ? (now - start) / 1000 : 12);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform1f(uMouseAmt, mouse.amt);
    gl.uniform1f(uScroll, window.scrollY / window.innerHeight);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (opts.animate && visible) raf = requestAnimationFrame(frame);
  };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    cancelAnimationFrame(raf);
    if (visible && opts.animate) raf = requestAnimationFrame(frame);
  });
  io.observe(canvas);

  window.addEventListener('resize', resize);
  if (opts.animate) {
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
  }
  requestAnimationFrame((t) => {
    frame(t);
    canvas.classList.add('is-ready');
  });

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onMove);
  };
}
