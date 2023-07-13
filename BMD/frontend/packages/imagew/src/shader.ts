// reference https://www.khronos.org/registry/webgl/specs/latest/1.0/#5.14.9
import { FRAGMENT_SHADER, VERTEX_SHADER } from "./constants";

interface Shader<T extends FRAGMENT_SHADER | VERTEX_SHADER> {
  readonly shader: WebGLShader;
  deleteStatus(): GLboolean;
  shaderType(): T;
  delete(): void;
}

class ShaderCompileError extends Error {
  constructor(msg: string | null) {
    super(msg ?? "unknown shader compile error");
    this.name = "ShaderCompileError";
  }
}

function makeShader<T extends FRAGMENT_SHADER | VERTEX_SHADER>(
  gl: WebGL2RenderingContext,
  type: FRAGMENT_SHADER | VERTEX_SHADER,
  source: string
): Shader<T> {
  const shader = gl.createShader(type);
  if (!shader) {
    // TODO: 添加获得错误原因的逻辑
    throw new Error(`Failed to construct vertex shader`);
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new ShaderCompileError(gl.getShaderInfoLog(shader));
  }
  return {
    shader,
    deleteStatus() {
      return gl.getShaderParameter(shader, gl.DELETE_STATUS);
    },
    shaderType() {
      return gl.getShaderParameter(shader, gl.SHADER_TYPE);
    },
    delete() {
      gl.deleteShader(shader);
    },
  };
}

export type VertexShader = Shader<VERTEX_SHADER>;
export type FragmentShader = Shader<FRAGMENT_SHADER>;

export function makeVertexShader(
  gl: WebGL2RenderingContext,
  source: string
): VertexShader {
  return makeShader<VERTEX_SHADER>(
    gl,
    gl.VERTEX_SHADER as VERTEX_SHADER,
    source
  );
}

export function makeFragmentShader(
  gl: WebGL2RenderingContext,
  source: string
): FragmentShader {
  return makeShader<FRAGMENT_SHADER>(
    gl,
    gl.FRAGMENT_SHADER as FRAGMENT_SHADER,
    source
  );
}
