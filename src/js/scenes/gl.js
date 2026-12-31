/**
 * The drawn scenes of the site (black hood, four finishes, film) share ONE WebGL2 context: phones
 * allow very few of them. A scene is drawn in a canvas nobody sees, then copied into the canvas of
 * the page, as the photos in relief do (src/js/relief.js).
 *
 * `graphics()` returns null without a graphics card: the still picture of the scene stays.
 */
let kit;

export function graphics({ software = false } = {}) {
  if (kit !== undefined) return kit;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: !software });
  if (!gl) return (kit = null);
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const waiting = new Set();
  const listeners = { lost: new Set(), restored: new Set() };
  let alive = true;

  const start = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  };
  start();

  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };

  kit = {
    gl,
    canvas,
    get alive() {
      return alive;
    },
    /** compiled away from the page's own thread where the browser knows how: await ready() first */
    program(vertex, fragment) {
      const p = gl.createProgram();
      const shaders = [shader(gl.VERTEX_SHADER, vertex), shader(gl.FRAGMENT_SHADER, fragment)];
      shaders.forEach((s) => gl.attachShader(p, s));
      gl.bindAttribLocation(p, 0, 'a');
      gl.linkProgram(p);
      waiting.add(p);
      const at = {};
      return {
        p,
        why: () => shaders.map((s) => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(p),
        /** numbers, vectors (arrays), textures ({ t: texture, u: unit }), 4 × 4 matrices ({ m }) */
        set(values) {
          gl.useProgram(p);
          for (const [name, x] of Object.entries(values)) {
            const l = (at[name] ??= gl.getUniformLocation(p, name) || 0);
            if (!l) continue;
            if (x.t) {
              gl.activeTexture(gl.TEXTURE0 + x.u);
              gl.bindTexture(gl.TEXTURE_2D, x.t);
              gl.uniform1i(l, x.u);
            } else if (typeof x === 'number') gl.uniform1f(l, x);
            else if (x.m) gl.uniformMatrix4fv(l, false, x.m);
            else if (x.each) gl[`uniform${x.each}fv`](l, x.all);
            else gl[`uniform${x.length}fv`](l, x);
          }
        },
      };
    },
    async ready(...programs) {
      if (parallel) while (alive && programs.some((x) => !gl.getProgramParameter(x.p, parallel.COMPLETION_STATUS_KHR))) await new Promise((ok) => setTimeout(ok, 16));
      for (const x of programs) {
        waiting.delete(x.p);
        if (alive && !gl.getProgramParameter(x.p, gl.LINK_STATUS)) throw new Error(x.why());
      }
      return alive;
    },
    /** (float: numbers finer than the 256 steps of a colour) */
    texture(w, h, { data = null, repeat = false, mip = false, near = false, float = false } = {}) {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, data);
      else if (w === undefined || data?.width) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, data);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      if (mip && data) gl.generateMipmap(gl.TEXTURE_2D);
      const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      const filter = near ? gl.NEAREST : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filter);
      return t;
    },
    /** draws into a texture; returns the frame to draw into it again */
    into(texture, w, h, draw, frame = gl.createFramebuffer()) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.viewport(0, 0, w, h);
      draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return frame;
    },
    quad: () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4),
    /** draws w × h dots, then copies them in the visible canvas */
    show(ctx, w, h, draw) {
      if (canvas.width < w) canvas.width = w;
      if (canvas.height < h) canvas.height = h;
      gl.viewport(0, 0, w, h);
      draw();
      ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, ctx.canvas.width, ctx.canvas.height);
    },
    on: (what, fn) => listeners[what].add(fn),
  };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    alive = false;
    listeners.lost.forEach((fn) => fn());
  });
  canvas.addEventListener('webglcontextrestored', () => {
    alive = true;
    start();
    listeners.restored.forEach((fn) => fn());
  });
  return kit;
}
