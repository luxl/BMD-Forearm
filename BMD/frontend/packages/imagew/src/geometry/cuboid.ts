// 三维长方体几何，主要representation为mat4

import { force } from "@chongming/fp";
import { get, lens, modify, set } from "@chongming/optics";
import { mat4, quat, vec2, vec3 } from "gl-matrix";

export function fromCenterRadius(center: vec3, radius: vec3) {
  const size = vec3.create();
  vec3.scale(size, radius, 2.0);
  return fromCenterSize(center, size);
}

export function fromCenterSize(center: vec3, size: vec3) {
  const result = mat4.create();
  const s = mat4.create();
  mat4.fromScaling(s, size);
  const t = mat4.create();
  mat4.fromTranslation(t, center);
  return mat4.mul(result, t, s);
}

export const vertices = force(() => {
  const r = 0.5;
  return [
    vec3.fromValues(r, r, -r),
    vec3.fromValues(-r, r, -r),
    vec3.fromValues(-r, -r, -r),
    vec3.fromValues(r, -r, -r),
    vec3.fromValues(r, r, r),
    vec3.fromValues(-r, r, r),
    vec3.fromValues(-r, -r, r),
    vec3.fromValues(r, -r, r),
  ];
});

export const surfaces = [
  [vertices[0]!, vertices[4]!, vertices[7]!, vertices[3]], // Y-Z, x = 1
  [vertices[1]!, vertices[5]!, vertices[4]!, vertices[0]], // X-Z, y = 1
  [vertices[2]!, vertices[6]!, vertices[5]!, vertices[1]], // Y-Z, x = -1
  [vertices[3]!, vertices[7]!, vertices[6]!, vertices[2]], // X-Z, y = -1
  [vertices[7]!, vertices[4]!, vertices[5]!, vertices[6]], // X-Y, z = 1
  [vertices[0]!, vertices[3]!, vertices[2]!, vertices[1]], // X-Y, z = -1
];

export const triangles = force(() => {
  const result: vec3[][] = [];
  for (const s of surfaces) {
    result.push([s[0]!, s[1]!, s[3]!]); // right - bottom
    result.push([s[2]!, s[3]!, s[1]!]); // left - top
  }
  return result;
});

export const triangleUVs = force(() => {
  const result: vec2[][] = [];

  for (let i = 0; i < triangles.length / 2; i++) {
    result.push([
      vec2.fromValues(1.0, 0.0),
      vec2.fromValues(1.0, 1.0),
      vec2.fromValues(0.0, 0.0),
    ]);
    result.push([
      vec2.fromValues(0.0, 1.0),
      vec2.fromValues(0.0, 0.0),
      vec2.fromValues(1.0, 1.0),
    ]);
  }
  return result;
});
