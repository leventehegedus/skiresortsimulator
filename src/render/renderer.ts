import { CONFIG } from '@/lib/config';
import { distanceOf, viewProjection, type Camera } from './camera';
import type { TerrainMesh } from './terrainMesh';

const VS = `#version 300 es
in vec3 aPos; in vec3 aNormal; in vec3 aColor;
uniform mat4 uVP;
out vec3 vNormal; out vec3 vColor; out float vDepth;
void main(){ vec4 c = uVP * vec4(aPos,1.0); gl_Position = c; vNormal = aNormal; vColor = aColor; vDepth = c.w; }`;
const FS = `#version 300 es
precision mediump float;
in vec3 vNormal; in vec3 vColor; in float vDepth;
uniform vec3 uFogColor; uniform float uFogStart; uniform float uFogSpan; uniform float uFogMax; uniform float uDark;
out vec4 outColor;
void main(){
  vec3 n = normalize(vNormal);
  float diffuse = max(dot(n, normalize(vec3(-0.46,0.82,0.34))), 0.0);
  vec3 color = pow(max(vColor * (0.50 + 0.78*diffuse), vec3(0.0)), vec3(0.94));
  color *= mix(vec3(1.0), vec3(0.22, 0.28, 0.46), uDark);
  float fog = clamp((vDepth - uFogStart) / uFogSpan, 0.0, uFogMax);
  outColor = vec4(mix(color, uFogColor, fog), 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
    throw new Error(gl.getShaderInfoLog(sh) ?? 'Shader compile failed');
  return sh;
}

export class Renderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject | null = null;
  private vbo: WebGLBuffer | null = null;
  private ibo: WebGLBuffer | null = null;
  private indexCount = 0;
  private objVao: WebGLVertexArrayObject | null = null;
  private objVbo: WebGLBuffer | null = null;
  private objCount = 0;
  private treeVao: WebGLVertexArrayObject | null = null;
  private treeVbo: WebGLBuffer | null = null;
  private treeCount = 0;
  private animVao: WebGLVertexArrayObject | null = null;
  private animVbo: WebGLBuffer | null = null;
  private animCount = 0;
  private uDark: WebGLUniformLocation;
  private blinkFrom: number | null = null;
  private uVP: WebGLUniformLocation;
  private uFog: {
    color: WebGLUniformLocation;
    start: WebGLUniformLocation;
    span: WebGLUniformLocation;
    max: WebGLUniformLocation;
  };

  /** Throws if WebGL2 is unavailable. */
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: true });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    const p = gl.createProgram()!;
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VS));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.bindAttribLocation(p, 1, 'aNormal');
    gl.bindAttribLocation(p, 2, 'aColor');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(p) ?? 'Link failed');
    this.program = p;
    this.uVP = gl.getUniformLocation(p, 'uVP')!;
    this.uDark = gl.getUniformLocation(p, 'uDark')!;
    this.uFog = {
      color: gl.getUniformLocation(p, 'uFogColor')!,
      start: gl.getUniformLocation(p, 'uFogStart')!,
      span: gl.getUniformLocation(p, 'uFogSpan')!,
      max: gl.getUniformLocation(p, 'uFogMax')!,
    };
    gl.enable(gl.DEPTH_TEST);
  }

  setTerrain(mesh: TerrainMesh): void {
    const gl = this.gl;
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.ibo) gl.deleteBuffer(this.ibo);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
    for (let a = 0; a < 3; a++) {
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, a * 12);
    }
    this.ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    this.indexCount = mesh.indices.length;
    gl.bindVertexArray(null);
  }

  /** Uploads the (small) object geometry: built objects, route draft, selection. */
  /** True when some geometry blinks, so the caller must keep redrawing. */
  get blinks(): boolean {
    return this.blinkFrom !== null;
  }

  setObjects(vertices: Float32Array, blinkFrom: number | null = null): void {
    this.blinkFrom = blinkFrom;
    const gl = this.gl;
    if (!this.objVao) {
      this.objVao = gl.createVertexArray();
      this.objVbo = gl.createBuffer();
      gl.bindVertexArray(this.objVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.objVbo);
      for (let a = 0; a < 3; a++) {
        gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, a * 12);
      }
      gl.bindVertexArray(null);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.objVbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
    this.objCount = vertices.length / 9;
  }

  /** Uploads the moving parts (chairs, skiers); called every animation frame. */
  setAnimated(vertices: Float32Array): void {
    const gl = this.gl;
    if (!this.animVao) {
      this.animVao = gl.createVertexArray();
      this.animVbo = gl.createBuffer();
      gl.bindVertexArray(this.animVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.animVbo);
      for (let a = 0; a < 3; a++) {
        gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, a * 12);
      }
      gl.bindVertexArray(null);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.animVbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
    this.animCount = vertices.length / 9;
  }

  /** Uploads the static forest geometry (rebuilt only when pistes or lifts change). */
  setTrees(vertices: Float32Array): void {
    const gl = this.gl;
    if (!this.treeVao) {
      this.treeVao = gl.createVertexArray();
      this.treeVbo = gl.createBuffer();
      gl.bindVertexArray(this.treeVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.treeVbo);
      for (let a = 0; a < 3; a++) {
        gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, a * 12);
      }
      gl.bindVertexArray(null);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.treeVbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    this.treeCount = vertices.length / 9;
  }

  /** Resizes the drawing buffer to the CSS size; returns pixel size. */
  resize(): { w: number; h: number } {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr)),
      h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return { w, h };
  }

  /** `dark` is 0 in daylight and 1 at night. */
  draw(cam: Camera, blinkOn = true, dark = 0): void {
    const gl = this.gl,
      { w, h } = this.resize();
    gl.viewport(0, 0, w, h);
    const night = 1 - 0.78 * dark;
    gl.clearColor(0.78 * night, 0.88 * night, 0.94 * Math.min(1, night + 0.1), 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!this.vao) return;
    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.uVP, false, viewProjection(cam, w / h));
    // Fog scales with camera distance, so zooming does not wash the map out or leave it clear.
    const d = distanceOf(cam),
      F = CONFIG.render.fog;
    gl.uniform3f(this.uFog.color, 0.78 * night, 0.88 * night, 0.94 * Math.min(1, night + 0.1));
    gl.uniform1f(this.uDark, dark);
    gl.uniform1f(this.uFog.start, d * F.startRel);
    gl.uniform1f(this.uFog.span, d * F.spanRel);
    gl.uniform1f(this.uFog.max, F.max);
    gl.bindVertexArray(this.vao);
    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_INT, 0);
    if (this.treeVao && this.treeCount) {
      gl.bindVertexArray(this.treeVao);
      gl.drawArrays(gl.TRIANGLES, 0, this.treeCount);
    }
    if (this.objVao && this.objCount) {
      gl.bindVertexArray(this.objVao);
      gl.drawArrays(
        gl.TRIANGLES,
        0,
        blinkOn || this.blinkFrom === null ? this.objCount : this.blinkFrom,
      );
    }
    if (this.animVao && this.animCount) {
      gl.bindVertexArray(this.animVao);
      gl.drawArrays(gl.TRIANGLES, 0, this.animCount);
    }
    gl.bindVertexArray(null);
  }

  /** Frees GPU buffers. The context itself is kept: React StrictMode re-runs effects on the same canvas. */
  dispose(): void {
    const gl = this.gl;
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.ibo) gl.deleteBuffer(this.ibo);
    if (this.objVao) gl.deleteVertexArray(this.objVao);
    if (this.objVbo) gl.deleteBuffer(this.objVbo);
    if (this.animVao) gl.deleteVertexArray(this.animVao);
    if (this.animVbo) gl.deleteBuffer(this.animVbo);
    if (this.treeVao) gl.deleteVertexArray(this.treeVao);
    if (this.treeVbo) gl.deleteBuffer(this.treeVbo);
    this.vao = this.vbo = this.ibo = this.objVao = this.objVbo = this.treeVao = this.treeVbo = null;
    this.animVao = this.animVbo = null;
    this.objCount = this.treeCount = this.animCount = 0;
  }
}
