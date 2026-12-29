/**
 * AYRA in three dimensions. Her own portrait is laid over a surface shaped by the depth of her
 * face (nose forward, ears and hair back), so when she turns, her nose, cheeks and hair shift
 * against each other as a real head does. Her head turns on her neck; her shoulders follow less.
 * Expressions are the same patches the flat picture uses, read from one sheet.
 */

/** Each expression: where it sits on the portrait and where it is on the sheet (x, y, w, h). */
export const FACES = [
  { name: "smile", at: [0.347222, 0.4375, 0.298611, 0.101562], uv: [0.003906, 0.00432, 0.251953, 0.168467] },
  { name: "happy", at: [0.288194, 0.317383, 0.423611, 0.234375], uv: [0.259766, 0.00432, 0.357422, 0.388769] },
  { name: "thinking", at: [0.288194, 0.3125, 0.423611, 0.109375], uv: [0.621094, 0.00432, 0.357422, 0.181425] },
  { name: "left", at: [0.288194, 0.3125, 0.423611, 0.109375], uv: [0.003906, 0.397408, 0.357422, 0.181425] },
  { name: "right", at: [0.288194, 0.3125, 0.423611, 0.109375], uv: [0.365234, 0.397408, 0.357422, 0.181425] },
  { name: "down", at: [0.288194, 0.3125, 0.423611, 0.109375], uv: [0.003906, 0.583153, 0.357422, 0.181425] },
  { name: "calm", at: [0.288194, 0.3125, 0.423611, 0.109375], uv: [0.365234, 0.583153, 0.357422, 0.181425] },
  { name: "oh", at: [0.381944, 0.451497, 0.234375, 0.10026], uv: [0.726562, 0.583153, 0.197754, 0.166307] },
  { name: "ah", at: [0.381944, 0.451497, 0.234375, 0.10026], uv: [0.003906, 0.768898, 0.197754, 0.166307] },
  { name: "ee", at: [0.364583, 0.451497, 0.269097, 0.136719], uv: [0.205566, 0.768898, 0.227051, 0.226782] },
  { name: "closed", at: [0.308449, 0.336914, 0.385995, 0.078125], uv: [0.436523, 0.768898, 0.325684, 0.12959] },
] as const;
export type FaceName = (typeof FACES)[number]["name"];

export type Pose = {
  /** Degrees. */
  yaw: number;
  pitch: number;
  roll: number;
  /** Shift, in percent of her width and height. */
  x: number;
  y: number;
  scale: number;
};

export type Ayra3D = {
  draw: (pose: Pose, faces: readonly number[], listening: number, seconds: number) => void;
  dispose: () => void;
};

const N = FACES.length;

const VERT = `#version 300 es
in vec2 a_uv;
uniform sampler2D u_depth;
uniform vec3 u_rot;
uniform vec2 u_shift;
uniform float u_scale;
uniform float u_breath;
out vec2 v_uv;
void main() {
  v_uv = a_uv;
  float d = texture(u_depth, a_uv).r;
  float relief = clamp((d - 0.35) / 0.55, 0.0, 1.0);
  // 1 on her head, easing to 0 below her neck.
  float head = smoothstep(0.66, 0.5, a_uv.y);
  float w = mix(0.3, 1.0, head);
  // Units of the portrait's height, y down, z towards the viewer.
  vec3 p = vec3((a_uv.x - 0.5) * 0.5625, a_uv.y - 0.5, (relief - 0.85) * 0.15 * mix(0.45, 1.0, head));
  // Breathing lifts and widens her chest a little; her head rides on it.
  float chest = smoothstep(0.56, 0.92, a_uv.y);
  p.x *= 1.0 + 0.007 * u_breath * chest;
  p.y -= 0.0035 * u_breath * (0.35 + chest);
  // She turns about the base of her neck.
  vec3 pivot = vec3(0.0, 0.1, -0.07);
  vec3 q = (p - pivot) * u_scale;
  float r = u_rot.z * w, a = u_rot.y * w, b = u_rot.x * w;
  q.xy = vec2(q.x * cos(r) - q.y * sin(r), q.x * sin(r) + q.y * cos(r));
  q.yz = vec2(q.y * cos(a) - q.z * sin(a), q.y * sin(a) + q.z * cos(a));
  q.xz = vec2(q.x * cos(b) + q.z * sin(b), -q.x * sin(b) + q.z * cos(b));
  q += pivot;
  q.xy += u_shift * mix(0.5, 1.0, head);
  float k = 2.2 / (2.2 - q.z);
  gl_Position = vec4(q.x * k / 0.28125, -q.y * k / 0.5, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_portrait;
uniform sampler2D u_listening;
uniform sampler2D u_faces;
uniform float u_listen;
uniform vec4 u_at[${N}];
uniform vec4 u_uv[${N}];
uniform float u_on[${N}];
out vec4 color;
void main() {
  vec3 c = texture(u_portrait, v_uv).rgb;
  if (u_listen > 0.003) c = mix(c, texture(u_listening, v_uv).rgb, u_listen);
  // Measured here, outside the loop, so a patch's edge never reads a blurred copy of the sheet.
  vec2 dx = dFdx(v_uv);
  vec2 dy = dFdy(v_uv);
  for (int i = 0; i < ${N}; i++) {
    if (u_on[i] < 0.003) continue;
    vec2 q = (v_uv - u_at[i].xy) / u_at[i].zw;
    if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) continue;
    vec2 k = u_uv[i].zw / u_at[i].zw;
    vec4 s = textureGrad(u_faces, u_uv[i].xy + q * u_uv[i].zw, dx * k, dy * k);
    c = mix(c, s.rgb, s.a * u_on[i]);
  }
  color = vec4(c, 1.0);
}`;

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error(`image ${src}`));
    img.src = src;
  });

/** Sets her up on the canvas; gives null where the browser can't draw her this way. */
export async function createAyra3D(
  canvas: HTMLCanvasElement,
  art: { portrait: string; listening: string; faces: string; depth: string },
  lost: () => void,
): Promise<Ayra3D | null> {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (!gl) return null;
  let images: HTMLImageElement[];
  try {
    images = await Promise.all([art.portrait, art.listening, art.faces, art.depth].map(load));
  } catch {
    return null;
  }
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = shader(gl.VERTEX_SHADER, VERT);
  const fs = shader(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  // A fine grid, so the surface bends smoothly.
  const COLS = 96;
  const ROWS = 170;
  const uv = new Float32Array((COLS + 1) * (ROWS + 1) * 2);
  for (let y = 0, i = 0; y <= ROWS; y++)
    for (let x = 0; x <= COLS; x++) {
      uv[i++] = x / COLS;
      uv[i++] = y / ROWS;
    }
  const idx = new Uint16Array(COLS * ROWS * 6);
  for (let y = 0, i = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const a = y * (COLS + 1) + x;
      const b = a + COLS + 1;
      idx.set([a, b, a + 1, a + 1, b, b + 1], i);
      i += 6;
    }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a_uv");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  const textures = images.map((img, unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // The depth map stays smooth; her pictures get mipmaps so she is crisp at any size.
    if (unit === 3) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    else {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }
    return t;
  });
  const u = (name: string) => gl.getUniformLocation(prog, name);
  gl.uniform1i(u("u_portrait"), 0);
  gl.uniform1i(u("u_listening"), 1);
  gl.uniform1i(u("u_faces"), 2);
  gl.uniform1i(u("u_depth"), 3);
  gl.uniform4fv(u("u_at"), new Float32Array(FACES.flatMap((f) => [...f.at])));
  gl.uniform4fv(u("u_uv"), new Float32Array(FACES.flatMap((f) => [...f.uv])));
  const uRot = u("u_rot");
  const uShift = u("u_shift");
  const uScale = u("u_scale");
  const uBreath = u("u_breath");
  const uListen = u("u_listen");
  const uOn = u("u_on");
  const on = new Float32Array(N);
  const rad = Math.PI / 180;
  let gone = false;
  const onLost = (e: Event) => {
    e.preventDefault();
    gone = true;
    lost();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    draw(pose, faces, listening, seconds) {
      if (gone) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const h = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(uRot, pose.yaw * rad, pose.pitch * rad, pose.roll * rad);
      gl.uniform2f(uShift, (pose.x / 100) * 0.5625, pose.y / 100);
      gl.uniform1f(uScale, pose.scale);
      gl.uniform1f(uBreath, Math.sin(seconds * 1.12));
      gl.uniform1f(uListen, listening);
      for (let i = 0; i < N; i++) on[i] = faces[i] ?? 0;
      gl.uniform1fv(uOn, on);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gone = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      for (const t of textures) gl.deleteTexture(t);
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    },
  };
}
