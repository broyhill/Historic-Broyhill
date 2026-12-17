/**
 * WebGL2 engine for WarpCarousel, no dependencies. Each card is a texture painted on a 2D canvas.
 * - dust: the card is a grid of cells; those past the center's edge become particles.
 * - fold: the card turns and bends like paper, with a chromatic fringe on the side edges.
 */

export type WarpEffect = 'dust' | 'fold'
/** Paints the card face. `w` and `h` in texture pixels; draw in proportion to them. */
export type CardPainter = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

export type WarpFrame = {
  /** Distance of each card from the center, in positions. */
  offsets: number[]
  /** Distance at which a card disappears (avoids jumps when the cycle wraps). */
  range: number
  effect: WarpEffect
  time: number
  /** 0..1: the side cards move away and fade. */
  open: number
  /** 0..1: presence of the side cards (effect switch). */
  sides: number
  hideCenter: boolean
}
export type WarpEngine = {
  resize: (view: { width: number; height: number; cardWidth: number; cardHeight: number; dpr: number }) => void
  paint: (painters: CardPainter[]) => void
  render: (f: WarpFrame) => void
  destroy: () => void
}

/** Distance between cards, in card widths. `room` = stage ÷ card: on narrow screens they get closer so the side cards show. */
export const spacingFor = (effect: WarpEffect, aspect: number, room: number) =>
  effect === 'dust'
    ? Math.min(aspect > 1 ? 1.22 : 1.5, Math.max(1.02, room * 0.68))
    : Math.min(aspect > 1 ? 1 : 1.16, Math.max(0.85, room * 0.58))

const COMMON = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uHalf, uCard, uGrid;
uniform float uOff, uX, uPersp, uTime, uAlpha, uDpr, uDust;
float rnd(uint n) {
  n = (n << 13U) ^ n;
  n = n * (n * n * 15731U + 789221U) + 1376312589U;
  return float(n & 0x7fffffffU) / 2147483647.0;
}
vec4 project(vec3 p) { return vec4(p.xy / uHalf, 0.0, (uPersp - p.z) / uPersp); }
// How loose the cell already is: 0 inside the center, growing outwards.
float loose(float u) { return max(0.0, abs(uOff + (u - 0.5) * 0.9) - 0.46); }
`

const SHEET_VS = `${COMMON}
in vec2 aUv;
out vec2 vUv;
out float vTurn;
void main() {
  vUv = aUv;
  vec3 p = vec3((aUv.x - 0.5) * uCard.x, (0.5 - aUv.y) * uCard.y, 0.0);
  if (uDust < 0.5) {
    float a = clamp(uOff, -2.6, 2.6) * (uCard.x > uCard.y ? 0.92 : 1.0);
    float c = cos(a), s = sin(a), y = aUv.y * 2.0 - 1.0;
    // Landscape cards turn and bend less, to stay readable. The curve flips past 90 degrees, like a page turning.
    p.z = -(uCard.x > uCard.y ? 0.34 : mix(0.62, 0.34, smoothstep(0.5, 1.0, abs(uOff)))) * min(uCard.x, uCard.y) * c * smoothstep(0.0, 0.5, abs(uOff)) * (0.6 - y * y);
    p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
    vTurn = abs(s);
  } else vTurn = 0.0;
  p.x += uX;
  gl_Position = project(p);
}`

const SHEET_FS = `${COMMON}
uniform sampler2D uTex;
in vec2 vUv;
in float vTurn;
out vec4 outColor;
vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
void main() {
  vec4 c = texture(uTex, vUv);
  if (uDust > 0.5) {
    vec2 cell = min(floor(vUv * uGrid), uGrid - 1.0);
    uint id = uint(cell.y) * uint(uGrid.x) + uint(cell.x);
    if (loose((cell.x + 0.5) / uGrid.x) > rnd(id * 5U) * 0.12) discard;
  } else {
    float edge = min(vUv.x, 1.0 - vUv.x);
    float fringe = smoothstep(0.1, 0.0, edge) * smoothstep(0.05, 0.6, vTurn);
    vec3 rainbow = hue(0.56 - 0.4 * vUv.y + 0.05 * sin(uOff * 3.0));
    c.rgb = mix(c.rgb * (1.0 - 0.14 * vTurn), rainbow * c.a, fringe * 0.92);
  }
  outColor = c * uAlpha;
}`

const DUST_VS = `${COMMON}
uniform sampler2D uTex;
out vec4 vColor;
void main() {
  uint id = uint(gl_VertexID), cols = uint(uGrid.x);
  vec2 uv = (vec2(float(id % cols), float(id / cols)) + 0.5) / uGrid;
  float p = loose(uv.x);
  vec4 c = textureLod(uTex, uv, 1.0);
  if (p <= rnd(id * 5U) * 0.12 || c.a < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
  vec3 r = vec3(rnd(id * 5U + 1U), rnd(id * 5U + 2U), rnd(id * 5U + 3U)) - 0.5;
  float q = pow(p, 1.25), phase = rnd(id * 5U + 4U) * 6.2831;
  vec3 pos = vec3((uv.x - 0.5) * uCard.x, (0.5 - uv.y) * uCard.y, 0.0);
  pos += r * q * vec3(0.55, 0.42, 0.7) * uCard.x;
  pos.x += sign(uOff) * q * 0.22 * uCard.x;
  pos.y += (r.x + 0.5) * q * 0.16 * uCard.y;
  pos.z += q * 0.3 * uCard.x;
  pos.xy += vec2(sin(uTime * 0.7 + phase), cos(uTime * 0.55 + phase * 1.7)) * min(p, 1.0) * 0.03 * uCard.x;
  pos.x += uX;
  gl_Position = project(pos);
  gl_PointSize = uCard.x / uGrid.x * uDpr * mix(1.5, 0.95, min(p, 1.0)) / gl_Position.w;
  float gray = dot(c.rgb, vec3(0.3, 0.59, 0.11));
  float a = (1.0 - smoothstep(0.25, 1.75, p)) * uAlpha;
  vColor = vec4(mix(c.rgb, vec3(gray), min(p * 0.55, 0.7)) / c.a * a, a);
}`

const DUST_FS = `#version 300 es
precision mediump float;
in vec4 vColor;
out vec4 outColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  outColor = vColor * smoothstep(0.5, 0.32, d);
}`

const UNIFORMS = ['uHalf', 'uCard', 'uGrid', 'uOff', 'uX', 'uPersp', 'uTime', 'uAlpha', 'uDpr', 'uDust'] as const
type Program = { program: WebGLProgram; at: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null> }

function build(gl: WebGL2RenderingContext, vs: string, fs: string): Program | null {
  const program = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s))
    gl.attachShader(program, s)
    gl.deleteShader(s)
  }
  gl.bindAttribLocation(program, 0, 'aUv')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  return { program, at: Object.fromEntries(UNIFORMS.map((u) => [u, gl.getUniformLocation(program, u)])) as Program['at'] }
}

const MESH = 24
const MAX_CELLS = 22000

/** Returns null without WebGL2: the component then shows only the center card. */
export function createWarpEngine(canvas: HTMLCanvasElement): WarpEngine | null {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true })
  if (!gl) return null
  const sheet = build(gl, SHEET_VS, SHEET_FS)
  const dust = build(gl, DUST_VS, DUST_FS)
  if (!sheet || !dust) return null

  const uv: number[] = []
  for (let y = 0; y < MESH; y++) for (let x = 0; x < MESH; x++)
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) uv.push((x + dx) / MESH, (y + dy) / MESH)
  const mesh = gl.createVertexArray()
  const none = gl.createVertexArray()
  const buffer = gl.createBuffer()
  gl.bindVertexArray(mesh)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  let textures: WebGLTexture[] = []
  let view = { width: 1, height: 1, cardWidth: 1, cardHeight: 1, dpr: 1 }
  let grid = [1, 1]

  return {
    resize(next) {
      view = next
      canvas.width = Math.round(view.width * view.dpr)
      canvas.height = Math.round(view.height * view.dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      const cell = Math.max(2.2, Math.sqrt((view.cardWidth * view.cardHeight) / MAX_CELLS))
      grid = [Math.round(view.cardWidth / cell), Math.round(view.cardHeight / cell)]
    },

    paint(painters) {
      textures.forEach((t) => gl.deleteTexture(t))
      const scale = Math.max(2, view.dpr)
      const w = Math.round(view.cardWidth * scale)
      const h = Math.round(view.cardHeight * scale)
      const ansio = gl.getExtension('EXT_texture_filter_anisotropic')
      textures = painters.map((paint) => {
        const face = document.createElement('canvas')
        face.width = w
        face.height = h
        const ctx = face.getContext('2d')
        // 1 px transparent margin: smooths the outline when the card turns.
        if (ctx) { ctx.translate(1, 1); paint(ctx, w - 2, h - 2) }
        const tex = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, face)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        if (ansio) gl.texParameterf(gl.TEXTURE_2D, ansio.TEXTURE_MAX_ANISOTROPY_EXT, 8)
        return tex
      })
    },

    render({ offsets, range, effect, time, open, sides, hideCenter }) {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      const isDust = effect === 'dust'
      const step = view.cardWidth * spacingFor(effect, view.cardWidth / view.cardHeight, view.width / view.cardWidth)
      const order = offsets
        .map((off, i) => ({ off, i, far: Math.abs(off) }))
        .filter((o) => o.far < range && textures[o.i])
        .sort((a, b) => b.far - a.far)

      for (const { off, i, far } of order) {
        const center = far < 0.5
        if (center && hideCenter) continue
        const side = Math.min(1, far * 2)
        const shifted = off + Math.sign(off) * open * 1.1 * side
        let alpha = 1 - Math.min(1, Math.max(0, (far - (range - 0.7)) / 0.6))
        if (!isDust) alpha *= 1 - 0.58 * Math.min(1, Math.max(0, (far - 1.05) / 0.8))
        alpha *= 1 - side * (1 - sides * (1 - open))
        if (alpha <= 0.003) continue

        const draw = (p: Program) => {
          gl.useProgram(p.program)
          gl.uniform2f(p.at.uHalf, view.width / 2, view.height / 2)
          gl.uniform2f(p.at.uCard, view.cardWidth, view.cardHeight)
          gl.uniform2f(p.at.uGrid, grid[0], grid[1])
          gl.uniform1f(p.at.uOff, shifted)
          gl.uniform1f(p.at.uX, shifted * step)
          gl.uniform1f(p.at.uPersp, Math.max(view.cardWidth, view.cardHeight) * 2.8)
          gl.uniform1f(p.at.uTime, time)
          gl.uniform1f(p.at.uAlpha, alpha)
          gl.uniform1f(p.at.uDpr, view.dpr)
          gl.uniform1f(p.at.uDust, isDust ? 1 : 0)
        }
        gl.bindTexture(gl.TEXTURE_2D, textures[i])
        // Past one position nothing is left whole: only particles.
        if (!isDust || Math.abs(shifted) < 1.05) {
          draw(sheet)
          gl.bindVertexArray(mesh)
          gl.drawArrays(gl.TRIANGLES, 0, MESH * MESH * 6)
        }
        if (isDust && far > 0.002) {
          draw(dust)
          gl.bindVertexArray(none)
          gl.drawArrays(gl.POINTS, 0, grid[0] * grid[1])
        }
      }
    },

    destroy() {
      textures.forEach((t) => gl.deleteTexture(t))
      gl.deleteBuffer(buffer)
      gl.deleteVertexArray(mesh)
      gl.deleteVertexArray(none)
      gl.deleteProgram(sheet.program)
      gl.deleteProgram(dust.program)
    },
  }
}
