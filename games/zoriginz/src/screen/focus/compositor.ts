import {
  fragmentSource,
  samplerOrder,
  uniformNames,
  vertexSource,
  type UniformName,
} from "./glsl.ts";
import {
  fadeRadius,
  focusRadius,
  layerSpecs,
  maxLod,
  type LayerName,
  type LayerSpec,
} from "./math.ts";

// The compositor puts the five painted layers on the screen through the focal dissolve: on the GPU with the fragment shader in glsl.ts,
// or, where there is no WebGL (or it fails to build or is lost), with the canvas fallback beside this file. The frame describes the
// moment: where the eye is, the mist, the aura, the time and whether the player asked for less motion.
export type LayerSource = HTMLCanvasElement;
export type LayerSet = Readonly<Record<LayerName, LayerSource>>;

export interface Frame {
  readonly aspect: number;
  readonly aura: number;
  readonly auraStrength: number;
  readonly focus: { readonly x: number; readonly y: number };
  readonly mist: readonly [number, number, number];
  readonly motion: boolean;
  readonly time: number;
}

export interface Compositor {
  draw(layers: LayerSet, frame: Frame): void;
  readonly kind: "canvas" | "webgl" | "webgl2";
}

type Gl = WebGL2RenderingContext | WebGLRenderingContext;

function compile(gl: Gl, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (shader === null) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) === true) return shader;
  gl.deleteShader(shader);
  return null;
}

// Builds the program; null if the GPU refuses it (the caller then draws with the canvas instead).
export function buildProgram(gl: Gl, webgl2: boolean): WebGLProgram | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource(webgl2));
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource(webgl2));
  const program =
    vertex === null || fragment === null ? null : gl.createProgram();
  if (program === null || vertex === null || fragment === null) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "a_position");
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS) === true) return program;
  gl.deleteProgram(program);
  return null;
}

const depths = (
  pick: (name: LayerName) => number,
): [number, number, number, number] => [
  pick("far"),
  pick("mid"),
  pick("focal"),
  pick("front"),
];
// One number of a layer's spec, by the layer's name (every name has a spec).
const specOf = new Map(layerSpecs.map((layer) => [layer.name, layer]));
const spec = (name: LayerName, part: (layer: LayerSpec) => number): number => {
  const found = specOf.get(name);
  return found === undefined ? 0 : part(found);
};

export function createGlCompositor(gl: Gl, webgl2: boolean): Compositor | null {
  if (!webgl2) gl.getExtension("EXT_shader_texture_lod");
  const program = buildProgram(gl, webgl2);
  if (program === null) return null;
  const where = new Map<UniformName, WebGLUniformLocation | null>(
    uniformNames.map((name) => [name, gl.getUniformLocation(program, name)]),
  );
  const at = (name: UniformName): WebGLUniformLocation | null =>
    where.get(name) ?? null;
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const textures = samplerOrder.map(() => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  });
  const names: readonly LayerName[] = ["sky", "far", "mid", "focal", "front"];
  return {
    draw(layers, frame) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      names.forEach((name, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, textures[unit] ?? null);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          layers[name],
        );
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform1i(at(samplerOrder[unit] ?? "u_sky"), unit);
      });
      gl.uniform2f(at("u_focus"), frame.focus.x, frame.focus.y);
      gl.uniform1f(at("u_aspect"), frame.aspect);
      gl.uniform1f(at("u_time"), frame.time);
      gl.uniform1f(at("u_motion"), frame.motion ? 1 : 0);
      gl.uniform1f(at("u_radius"), focusRadius);
      gl.uniform1f(at("u_fade"), fadeRadius);
      gl.uniform3f(at("u_mist"), frame.mist[0], frame.mist[1], frame.mist[2]);
      gl.uniform1f(
        at("u_skyDepth"),
        spec("sky", (layer) => layer.depth),
      );
      gl.uniform4fv(
        at("u_depth"),
        depths((name) => spec(name, (layer) => layer.depth)),
      );
      gl.uniform4fv(
        at("u_radial"),
        depths((name) => spec(name, (layer) => layer.radial)),
      );
      gl.uniform4fv(
        at("u_alphaFade"),
        depths((name) => spec(name, (layer) => layer.alphaFade)),
      );
      gl.uniform1f(at("u_maxLod"), maxLod);
      gl.uniform1i(at("u_aura"), frame.aura);
      gl.uniform1f(at("u_auraStrength"), frame.auraStrength);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    kind: webgl2 ? "webgl2" : "webgl",
  };
}
