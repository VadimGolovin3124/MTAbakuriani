import type { HouseId } from '@/lib/houses';

// A half-turn moves from the centre of the Forest facade to the centre of Fir.
const forestCentre = .214;
const firCentre = .82;
const longitude = Math.PI / (firCentre - forestCentre);
const latitude = 1.82;
const verticalCorrection = .48;
export const houseYaw = (house: HouseId) => house === 'les' ? 0 : Math.PI;

const vertexSource = `
attribute vec2 position;
varying vec2 screenPosition;
void main() {
  screenPosition = position;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const fragmentSource = `
precision highp float;
uniform sampler2D landscape;
uniform vec2 field;
uniform vec2 look;
uniform vec2 texel;
varying vec2 screenPosition;
void main() {
  vec3 ray = vec3(screenPosition * field, 1.0);
  float c = cos(look.y), s = sin(look.y);
  ray.yz = vec2(c * ray.y + s * ray.z, c * ray.z - s * ray.y);
  float azimuth = look.x + atan(ray.x, ray.z);
  float elevation = atan(ray.y, mix(length(ray.xz), ray.z, ${verticalCorrection}));
  vec2 uv = vec2(${forestCentre} + azimuth / ${longitude}, .5 + elevation / ${latitude});
  vec4 center = texture2D(landscape, uv);
  vec4 neighbors = texture2D(landscape, uv + vec2(texel.x, 0.0))
    + texture2D(landscape, uv - vec2(texel.x, 0.0))
    + texture2D(landscape, uv + vec2(0.0, texel.y))
    + texture2D(landscape, uv - vec2(0.0, texel.y));
  gl_FragColor = vec4(clamp(center.rgb * 1.8 - neighbors.rgb * 0.2, 0.0, 1.0), 1.0);
}`;

function shader(gl: WebGLRenderingContext, kind: number, source: string) {
  const item = gl.createShader(kind);
  if (!item) return null;
  gl.shaderSource(item, source);
  gl.compileShader(item);
  if (gl.getShaderParameter(item, gl.COMPILE_STATUS)) return item;
  gl.deleteShader(item);
  return null;
}

export function createWorldLens(
  camera: HTMLDivElement, canvas: HTMLCanvasElement, image: HTMLImageElement, life: HTMLDivElement, initialYaw: number,
) {
  const context = canvas.getContext('webgl', { alpha:false, antialias:false, depth:false, powerPreference:'low-power' });
  if (!context) return null;
  const gl = context;
  const vertex = shader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = shader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  const texture = gl.createTexture();
  const triangle = gl.createBuffer();
  if (!vertex || !fragment || !program || !texture || !triangle) {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.deleteProgram(program);
    gl.deleteTexture(texture);
    gl.deleteBuffer(triangle);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteTexture(texture);
    gl.deleteBuffer(triangle);
    return null;
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const field = gl.getUniformLocation(program, 'field');
  const look = gl.getUniformLocation(program, 'look');
  const texel = gl.getUniformLocation(program, 'texel');
  const points = [...life.querySelectorAll<HTMLElement>('[data-world-x]')].map(element => ({
    element,
    heading: (Number(element.dataset.worldX) - forestCentre) * longitude,
    elevation: (.5 - Number(element.dataset.worldY)) * latitude,
  }));

  let width = 0, height = 0, fieldX = 1, fieldY = 1, lead = 0;
  let yaw = initialYaw, pitch = 0, ready = false;
  const portrait = matchMedia('(orientation: portrait)');
  const radians = Math.PI / 180;

  function draw() {
    if (!ready || !width || !height || gl.isContextLost()) return;
    const heading = yaw - lead;
    gl.uniform2f(field, fieldX, fieldY);
    gl.uniform2f(look, heading, pitch);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.yaw = String(yaw);

    const cosPitch = Math.cos(pitch), sinPitch = Math.sin(pitch);
    for (const { element, heading: worldHeading, elevation } of points) {
      const angle = worldHeading - heading;
      const x = Math.sin(angle), z = Math.cos(angle);
      const y = Math.tan(elevation) * (1 - verticalCorrection + verticalCorrection * z);
      const depth = cosPitch * z + sinPitch * y;
      const visible = depth > .25;
      element.style.visibility = visible ? '' : 'hidden';
      if (!visible) continue;
      element.style.left = `${(1 + x / depth / fieldX) * width / 2}px`;
      element.style.top = `${(1 - (cosPitch * y - sinPitch * z) / depth / fieldY) * height / 2}px`;
    }
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const resolution = Math.min(devicePixelRatio || 1, 3, 4800 / width, 2700 / height);
    canvas.width = Math.round(width * resolution);
    canvas.height = Math.round(height * resolution);
    gl.viewport(0, 0, canvas.width, canvas.height);
    fieldX = Math.tan((portrait.matches ? 38 : 50) * radians);
    fieldY = Math.min(1.13, Math.max(.62, fieldX * height / width));
    lead = portrait.matches ? 0 : 8 * radians;
    draw();
  }

  function upload() {
    if (!image.complete || !image.naturalWidth || gl.isContextLost()) return;
    let source: TexImageSource = image;
    const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const size = image.naturalWidth;
    if (size > limit) {
      const resized = document.createElement('canvas');
      resized.width = limit;
      resized.height = Math.round(limit / 3);
      const painter = resized.getContext('2d');
      if (!painter) return;
      painter.imageSmoothingQuality = 'high';
      painter.drawImage(image, 0, 0, resized.width, resized.height);
      source = resized;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
    gl.uniform2f(texel, 1 / (size > limit ? limit : image.naturalWidth), 1 / (size > limit ? Math.round(limit / 3) : image.naturalHeight));
    ready = gl.getError() === gl.NO_ERROR;
    draw();
    camera.toggleAttribute('data-projected', ready);
  }
  function fallback() {
    ready = false;
    camera.removeAttribute('data-projected');
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  portrait.addEventListener('change', resize);
  canvas.addEventListener('webglcontextlost', fallback);
  image.addEventListener('load', upload);
  resize();
  upload();

  return {
    look(yawInRadians: number, pitchInRadians = 0) {
      yaw = yawInRadians;
      pitch = pitchInRadians;
      draw();
    },
    dispose() {
      observer.disconnect();
      portrait.removeEventListener('change', resize);
      canvas.removeEventListener('webglcontextlost', fallback);
      image.removeEventListener('load', upload);
      fallback();
      gl.deleteProgram(program);
      gl.deleteTexture(texture);
      gl.deleteBuffer(triangle);
    },
  };
}
