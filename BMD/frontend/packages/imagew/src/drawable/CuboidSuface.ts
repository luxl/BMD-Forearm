import { camera$, DrawTargetTile } from "..";
import { mat4, vec2, vec3 } from "gl-matrix";
import { createProgram } from "../program";
import { staticF4Attribute } from "../attributes";
import {
  getUniformLocation,
  trianglesToVertices2,
  trianglesToVertices3,
} from "../utils";
import { triangles, triangleUVs, vertices } from "../geometry/cuboid";

const vertexSource = `#version 300 es
in vec4 a_position;
in vec2 a_uv;

uniform mat4 u_world_clip; 
uniform mat4 u_model;

out vec2 v_uv;

void main() {
  gl_Position = u_world_clip * u_model * a_position;
  v_uv = a_uv;
}
`;

const fragmentSource = `#version 300 es
precision highp float;

in vec2 v_uv;
 
uniform sampler2D u_texture;
 
out vec4 o_color;

void main() {
  o_color = texture(u_texture, v_uv);
}
`;

export function CuboidSurface(gl: WebGL2RenderingContext) {
  const [program, cleanProgram] = createProgram(
    gl,
    vertexSource,
    fragmentSource
  );

  gl.useProgram(program);

  // VAO
  const vao = gl.createVertexArray();
  if (!vao) {
    throw Error(`Failed to create Vertex Array Object`);
  }
  gl.bindVertexArray(vao);

  const [cleanPosition] = staticF4Attribute(
    gl,
    program,
    "a_position",
    new Float32Array(trianglesToVertices3(triangles)),
    3
  );

  const [cleanUVs] = staticF4Attribute(
    gl,
    program,
    "a_uv",
    new Float32Array(trianglesToVertices2(triangleUVs)),
    2
  );

  const u_world_clip = getUniformLocation(gl, program, "u_world_clip");
  const u_model = getUniformLocation(gl, program, "u_model");
  const u_texture = getUniformLocation(gl, program, "u_texture");

  gl.useProgram(null);
  gl.bindVertexArray(null);

  const draw = (
    tile: DrawTargetTile,
    camera: camera$.Camera,
    model: mat4,
    texture: WebGLTexture
  ) => {
    tile.asDrawTarget();
    const worldClip = mat4.create();
    mat4.mul(worldClip, camera.projection, camera.view);
    mat4.mul(worldClip, tile.windowingMatrix(camera.size), worldClip);

    gl.enable(gl.CULL_FACE);
    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(u_texture, gl.TEXTURE0);
    gl.uniformMatrix4fv(u_world_clip, false, worldClip);
    gl.uniformMatrix4fv(u_model, false, model);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindVertexArray(null);
    gl.useProgram(null);
    gl.disable(gl.CULL_FACE);
  };

  const unsubscribe = () => {
    cleanProgram();
    cleanPosition();
    cleanUVs();
  };
  return {
    draw,
    unsubscribe,
  };
}
