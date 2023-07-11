// 全局export的工具函数

import { lens } from "@chongming/optics";
import { mat4, vec2, vec3 } from "gl-matrix";

export function resizeCanvas(gl: WebGL2RenderingContext) {
  const cr = (gl.canvas as HTMLCanvasElement).getBoundingClientRect();
  gl.canvas.width = cr.width;
  gl.canvas.height = cr.height;
}

export const vec3x: lens.LensC<vec3, number> = lens.build(
  (v) => v[0],
  (v, x) => vec3.fromValues(x, v[1], v[2])
);
export const vec3y: lens.LensC<vec3, number> = lens.build(
  (v) => v[1],
  (v, y) => vec3.fromValues(v[0], y, v[2])
);
export const vec3z: lens.LensC<vec3, number> = lens.build(
  (v) => v[2],
  (v, z) => vec3.fromValues(v[0], v[1], z)
);

export const translation: lens.LensC<mat4, vec3> = lens.build(
  (m) => {
    const result = vec3.create();
    mat4.getTranslation(result, m);
    return result;
  },
  (m, p) => {
    // current center
    const current = vec3.create();
    mat4.getTranslation(current, m);

    // delta
    const deltaVec3 = vec3.create();
    vec3.sub(deltaVec3, p, current);
    const deltaMat4 = mat4.create();
    mat4.fromTranslation(deltaMat4, deltaVec3);

    // result
    const result = mat4.create();
    mat4.mul(result, deltaMat4, m);

    console.log({
      p,
      current,
      deltaVec3,
      deltaMat4,
      result,
    });
    return result;
  }
);

export const translationX = lens.pipe$(translation).then(vec3x).done;
export const translationY = lens.pipe$(translation).then(vec3x).done;
export const translationZ = lens.pipe$(translation).then(vec3x).done;

/**
 * 注意如果存在scaling为0的分量，则函数的结果是未定义行为。
 * rationale: 当存在scaling为0的分量时，旋转分量的解释将是未定义行为，此时lens的逆向目前没有想到比较合理的实现
 */
export const scaling: lens.LensC<mat4, vec3> = lens.build(
  (m) => {
    const result = vec3.create();
    mat4.getScaling(result, m);
    return result;
  },
  (m, s) => {
    // current center
    const current = vec3.create();
    mat4.getScaling(current, m);

    // delta
    const deltaVec3 = vec3.create();
    vec3.div(deltaVec3, current, s);
    const deltaMat4 = mat4.create();
    mat4.fromScaling(deltaMat4, deltaVec3);

    // result
    const result = mat4.create();
    mat4.mul(result, deltaMat4, m);
    return result;
  }
);

export function trianglesToVertices3(ts: readonly vec3[][]): number[] {
  return ts.flatMap((t) => t.flatMap((v) => [v[0], v[1], v[2]]));
}

export function trianglesToVertices2(ts: readonly vec2[][]): number[] {
  return ts.flatMap((t) => t.flatMap((v) => [v[0], v[1]]));
}

export function getUniformLocation(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  name: string
) {
  const location = gl.getUniformLocation(program, name);
  if (!location) {
    console.error(gl.getError());
    console.error(gl.getProgramInfoLog(program));
  }
  return location;
}

export function mat4FromRowColumnFormat({
  m11,
  m12,
  m13,
  m14,
  m21,
  m22,
  m23,
  m24,
  m31,
  m32,
  m33,
  m34,
  m41,
  m42,
  m43,
  m44,
}: {
  m11: number;
  m12: number;
  m13: number;
  m14: number;
  m21: number;
  m22: number;
  m23: number;
  m24: number;
  m31: number;
  m32: number;
  m33: number;
  m34: number;
  m41: number;
  m42: number;
  m43: number;
  m44: number;
}): mat4 {
  const m = mat4.fromValues(
    m11,
    m12,
    m13,
    m14,
    m21,
    m22,
    m23,
    m24,
    m31,
    m32,
    m33,
    m34,
    m41,
    m42,
    m43,
    m44
  );
  mat4.transpose(m, m);
  return m;
}
