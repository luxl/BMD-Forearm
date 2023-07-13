import { camera$, DrawTargetTile } from "..";
import { mat4, vec2, vec3, vec4 } from "gl-matrix";
import { createProgram } from "../program";
import { staticF4Attribute } from "../attributes";
import { triangles, triangleUVs, vertices } from "../geometry/plane";
import { getUniformLocation, trianglesToVertices2 } from "../utils";

const vertexSource = `#version 300 es
in vec4 a_position;

uniform mat4 u_world_clip; 
uniform mat4 u_model;

void main() {
  gl_Position = u_world_clip * u_model * a_position;
}
`;
const fragmentSource = `#version 300 es
precision highp float;
 
uniform vec4 u_color;

out vec4 o_color;

void main() {
  o_color = u_color;
}
`;

export function PlaneMono(gl: WebGL2RenderingContext) {
  const [program, cleanProgram] = createProgram(
    gl,
    vertexSource,
    fragmentSource
  );

  gl.useProgram(program);

  // VAO;
  const vao = gl.createVertexArray();
  if (!vao) {
    throw Error(`Failed to create Vertex Array Object`);
  }
  gl.bindVertexArray(vao);

  // vertices buffer

  const [cleanPosition] = staticF4Attribute(
    gl,
    program,
    "a_position",
    new Float32Array(trianglesToVertices2(triangles)),
    2
  );

  // uniforms
  const u_world_clip = getUniformLocation(gl, program, "u_world_clip");
  const u_model = getUniformLocation(gl, program, "u_model");
  const u_color = getUniformLocation(gl, program, "u_color");

  gl.useProgram(null);

  const draw = (
    tile: DrawTargetTile,
    camera: camera$.Camera,
    model: mat4,
    color: vec4
  ) => {
    tile.asDrawTarget();
    const worldClip = mat4.create();
    mat4.mul(worldClip, camera.projection, camera.view);
    mat4.mul(worldClip, tile.windowingMatrix(camera.size), worldClip);

    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.uniformMatrix4fv(u_world_clip, false, worldClip);
    gl.uniformMatrix4fv(u_model, false, model);
    gl.uniform4f(u_color, color[0], color[1], color[2], color[3]);
    gl.drawArrays(gl.TRIANGLES, 0, triangles.length * 3);
    gl.bindVertexArray(null);
    gl.useProgram(null);
  };

  const unsubscribe = () => {
    cleanProgram();
    cleanPosition();
  };
  return {
    draw,
    unsubscribe,
  };
}
