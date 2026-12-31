/** headless-gl ne connaît qu'une partie de WebGL 2 : ce qui manque est remplacé, juste assez pour Three.js. */
export function complete(gl) {
  const rien = () => {}, K = { TEXTURE_3D: 0x806f, TEXTURE_2D_ARRAY: 0x8c1a, RGBA8: 0x8058, RGBA16F: 0x881a, RGBA32F: 0x8814, HALF_FLOAT: 0x140b, SRGB8_ALPHA8: 0x8c43, R8: 0x8229, RED: 0x1903, RG: 0x8227, DEPTH_COMPONENT24: 0x81a6, DEPTH_COMPONENT16: 0x81a5, DEPTH_COMPONENT32F: 0x8cac, DEPTH24_STENCIL8: 0x88f0, UNSIGNED_INT_24_8: 0x84fa, R16F: 0x822d, RG16F: 0x822f, RG8: 0x822b, MAX_SAMPLES: 0x8d57, MIN: 0x8007, MAX: 0x8008, UNIFORM_BUFFER: 0x8a11, READ_FRAMEBUFFER: 0x8ca8, DRAW_FRAMEBUFFER: 0x8ca9 };
  for (const k in K) if (gl[k] === undefined) gl[k] = K[k];
  for (const f of ['texImage3D', 'texSubImage3D', 'texStorage3D', 'invalidateFramebuffer', 'blitFramebuffer', 'bindBufferBase', 'uniformBlockBinding', 'readBuffer', 'bindSampler']) if (!gl[f]) gl[f] = rien;
  gl.fenceSync ??= () => ({}); gl.clientWaitSync ??= () => 0x911a; gl.deleteSync ??= rien; gl.renderbufferStorageMultisample ??= (t, s, f, w, h) => gl.renderbufferStorage(t, f, w, h);
  const fmt = (i) => ({ [K.RGBA8]: [i, gl.RGBA, gl.UNSIGNED_BYTE], [K.SRGB8_ALPHA8]: [i, gl.RGBA, gl.UNSIGNED_BYTE], [K.RGBA16F]: [i, gl.RGBA, K.HALF_FLOAT], [K.RGBA32F]: [i, gl.RGBA, gl.FLOAT], [K.R8]: [i, K.RED, gl.UNSIGNED_BYTE] })[i] ?? [gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE];
  gl.texStorage2D ??= (t, n, i, w, h) => { const [a, b, c] = fmt(i), faces = t === gl.TEXTURE_CUBE_MAP ? [0, 1, 2, 3, 4, 5].map((k) => gl.TEXTURE_CUBE_MAP_POSITIVE_X + k) : [t]; for (let k = 0; k < n; k++) for (const f of faces) gl.texImage2D(f, k, a, Math.max(1, w >> k), Math.max(1, h >> k), 0, b, c, null); };
  return gl;
}
