const vertexShader = `
attribute vec2 a_position;
attribute vec3 a_color;
attribute vec4 a_data;
attribute float a_flare;
uniform float u_pixel_ratio;
uniform float u_time;
varying vec3 v_color;
varying float v_alpha;
varying float v_flare;
void main() {
  gl_Position = vec4(a_position.x * 2.0 - 1.0, 1.0 - a_position.y * 2.0, 0.0, 1.0);
  gl_PointSize = a_data.x * u_pixel_ratio;
  v_color = a_color;
  float twinkle = 0.08 + 0.92 * (0.5 + 0.5 * sin(u_time * a_data.w + a_data.z));
  v_alpha = a_data.y * twinkle;
  v_flare = a_flare;
}`

const fragmentShader = `
precision highp float;
varying vec3 v_color;
varying float v_alpha;
varying float v_flare;
void main() {
  vec2 point = gl_PointCoord - 0.5;
  float distanceSquared = dot(point, point);
  float core = exp(-distanceSquared * 300.0);
  float pinpoint = exp(-distanceSquared * 1800.0);
  float shortHorizontalRay = exp(-abs(point.x) * 80.0 - abs(point.y) * 24.0);
  float shortVerticalRay = exp(-abs(point.y) * 80.0 - abs(point.x) * 24.0);
  float horizontalRay = exp(-abs(point.x) * 70.0 - abs(point.y) * 7.0);
  float verticalRay = exp(-abs(point.y) * 70.0 - abs(point.x) * 7.0);
  float shortRays = (shortHorizontalRay + shortVerticalRay) * 0.28;
  float flare = (horizontalRay + verticalRay) * v_flare;
  float intensity = core * 1.25 + pinpoint * 1.2 + shortRays + flare * 0.64;
  float alpha = clamp(intensity * v_alpha, 0.0, 1.0);
  vec3 color = mix(v_color, vec3(1.0, 0.99, 0.91), clamp(core * 0.7 + pinpoint * 0.8, 0.0, 1.0));
  gl_FragColor = vec4(color, alpha);
}`

const palettes = [
  [0.78, 0.86, 1.0],
  [0.68, 0.82, 1.0],
  [1.0, 0.87, 0.7],
  [1.0, 0.77, 0.67]
]

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Night sky shader failed to compile:', gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

const maxStars = 1100

function createStars(count: number) {
  const data = new Float32Array(count * 10)

  for (let index = 0; index < count; index++) {
    const offset = index * 10
    const rank = Math.random()
    const color = palettes[Math.floor(Math.random() * palettes.length)]
    data[offset] = Math.random()
    data[offset + 1] = Math.random()
    data[offset + 2] = color[0]
    data[offset + 3] = color[1]
    data[offset + 4] = color[2]
    data[offset + 5] = rank > 0.94 ? 18 + Math.random() * 5 : 11 + Math.random() * 5
    data[offset + 6] = rank > 0.94 ? 0.92 + Math.random() * 0.08 : 0.56 + Math.random() * 0.38
    data[offset + 7] = Math.random() * Math.PI * 2
    data[offset + 8] = 0.45 + Math.random() * 1.5
    data[offset + 9] = rank > 0.992 ? 1 : 0
  }

  return data
}

export function setupNightSky() {
  const canvas = document.getElementById('night-sky')
  if (!(canvas instanceof HTMLCanvasElement)) return
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false
  })
  if (!gl) return

  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShader)
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader)
  if (!vertex || !fragment) return
  const program = gl.createProgram()
  if (!program) return
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Night sky shader failed to link:', gl.getProgramInfoLog(program))
    return
  }

  const attributes = {
    position: gl.getAttribLocation(program, 'a_position'),
    color: gl.getAttribLocation(program, 'a_color'),
    data: gl.getAttribLocation(program, 'a_data'),
    flare: gl.getAttribLocation(program, 'a_flare')
  }
  const time = gl.getUniformLocation(program, 'u_time')
  const pixelRatioUniform = gl.getUniformLocation(program, 'u_pixel_ratio')
  const buffer = gl.createBuffer()
  if (Object.values(attributes).some((location) => location < 0) || !time || !pixelRatioUniform || !buffer) return

  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  // Positions are normalized. Resizing only changes how many stars we draw.
  gl.bufferData(gl.ARRAY_BUFFER, createStars(maxStars), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(attributes.position)
  gl.enableVertexAttribArray(attributes.color)
  gl.enableVertexAttribArray(attributes.data)
  gl.enableVertexAttribArray(attributes.flare)
  const stride = 10 * Float32Array.BYTES_PER_ELEMENT
  gl.vertexAttribPointer(attributes.position, 2, gl.FLOAT, false, stride, 0)
  gl.vertexAttribPointer(attributes.color, 3, gl.FLOAT, false, stride, 2 * Float32Array.BYTES_PER_ELEMENT)
  gl.vertexAttribPointer(attributes.data, 4, gl.FLOAT, false, stride, 5 * Float32Array.BYTES_PER_ELEMENT)
  gl.vertexAttribPointer(attributes.flare, 1, gl.FLOAT, false, stride, 9 * Float32Array.BYTES_PER_ELEMENT)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)
  canvas.dataset.rendererReady = 'true'

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const startedAt = performance.now()
  const frameInterval = 1000 / 60
  let starCount = 0
  let frame = 0
  let nextFrameAt = 0
  let needsResize = true
  let active = false

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
    const width = Math.round(window.innerWidth * ratio)
    const height = Math.round(window.innerHeight * ratio)
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    gl.viewport(0, 0, width, height)
    gl.uniform1f(pixelRatioUniform, ratio)
    starCount = Math.min(maxStars, Math.max(140, Math.round(window.innerWidth * window.innerHeight / 3800)))
    needsResize = false
  }

  const draw = (now: number) => {
    frame = 0
    if (needsResize || now + 0.5 >= nextFrameAt) {
      if (needsResize) resize()
      // Keep the fractional remainder to avoid skipping frames on 60 Hz displays.
      if (now - nextFrameAt > frameInterval) nextFrameAt = now
      nextFrameAt += frameInterval
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(time, reducedMotion.matches ? 0 : (now - startedAt) / 1000)
      gl.drawArrays(gl.POINTS, 0, starCount)
    }
    if (!reducedMotion.matches) frame = requestAnimationFrame(draw)
  }

  const invalidate = () => {
    needsResize = true
    nextFrameAt = 0
    if (active && !frame) frame = requestAnimationFrame(draw)
  }

  window.addEventListener('resize', invalidate, { passive: true })
  reducedMotion.addEventListener('change', invalidate)
  return (visible: boolean) => {
    if (active === visible) return
    active = visible
    if (visible) {
      invalidate()
    } else {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }
}
