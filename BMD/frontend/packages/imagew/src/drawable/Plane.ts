import { camera$, DrawTargetTile } from "..";
import { mat4, vec2, vec3, vec4 } from "gl-matrix";
import { createProgram } from "../program";
import { staticF4Attribute } from "../attributes";
import { triangles, triangleUVs, vertices } from "../geometry/plane";
import { getUniformLocation, trianglesToVertices2 } from "../utils";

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

export function Plane(gl: WebGL2RenderingContext) {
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
  const [cleanUVs] = staticF4Attribute(
    gl,
    program,
    "a_uv",
    new Float32Array(trianglesToVertices2(triangleUVs)),
    2
  );
  // uniforms
  const u_world_clip = getUniformLocation(gl, program, "u_world_clip");
  const u_model = getUniformLocation(gl, program, "u_model");
  const u_texture = getUniformLocation(gl, program, "u_texture");

  gl.useProgram(null);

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

    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniformMatrix4fv(u_world_clip, false, worldClip);
    gl.uniformMatrix4fv(u_model, false, model);
    gl.uniform1i(u_texture, gl.TEXTURE0);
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
