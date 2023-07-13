import {
  camera$,
  createProgram,
  DrawTargetTile,
  getUniformLocation,
  staticF4Attribute,
  trianglesToVertices2,
  trianglesToVertices3,
} from "..";
import { mat4, vec3, vec4 } from "gl-matrix";
import { geometry$ } from "..";

export function CuboidLineWireFrame(gl: WebGL2RenderingContext) {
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
uniform float u_line_width;
uniform vec4 u_color;

out vec4 color;
 
void main() {
  vec2 distance_per_pixel = fwidth(v_uv);
  vec2 distance_to_boundary  = 0.5 - abs(v_uv - 0.5);
  vec2 is_boundary = step(distance_to_boundary, u_line_width * distance_per_pixel);
  // 逻辑或，即任意一边接近边缘就算是在线上
  if(max(is_boundary.x, is_boundary.y) > 0.5){
    color = u_color;
  }
}
`;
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
    new Float32Array(trianglesToVertices3(geometry$.cuboid.triangles)),
    3
  );
  const [cleanUV] = staticF4Attribute(
    gl,
    program,
    "a_uv",
    new Float32Array(trianglesToVertices2(geometry$.cuboid.triangleUVs)),
    2
  );

  // uniforms
  const u_world_clip = getUniformLocation(gl, program, "u_world_clip");
  const u_model = getUniformLocation(gl, program, "u_model");
  const u_line_width = getUniformLocation(gl, program, "u_line_width");
  const u_color = getUniformLocation(gl, program, "u_color");

  gl.useProgram(null);
  gl.bindVertexArray(null);

  return {
    draw(
      tile: DrawTargetTile,
      camera: camera$.Camera,
      model: mat4,
      color: vec4,
      lineWidth: number
    ) {
      tile.asDrawTarget();
      const worldClip = mat4.create();
      mat4.mul(worldClip, camera.projection, camera.view);
      mat4.mul(worldClip, tile.windowingMatrix(camera.size), worldClip);

      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniformMatrix4fv(u_world_clip, false, worldClip);
      gl.uniformMatrix4fv(u_model, false, model);
      gl.uniform4f(u_color, color[0], color[1], color[2], color[3]);
      gl.uniform1f(u_line_width, lineWidth);
      gl.drawArrays(gl.TRIANGLES, 0, geometry$.cuboid.triangles.length * 3);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindVertexArray(null);
      gl.useProgram(null);
    },
    unsubscribe() {
      cleanProgram();
      cleanPosition();
      cleanUV();
    },
  };
}

export function CuboidLineWireFrameRelativeLineWidth(
  gl: WebGL2RenderingContext
) {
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
uniform float u_line_width;

out vec4 color;
 
void main() {
  vec2 distance_to_boundary  = 0.5 - abs(v_uv - 0.5);
  vec2 line_width = vec2(u_line_width, u_line_width);
  vec2 is_boundary = step(distance_to_boundary, line_width);
  // 逻辑或，即任意一边接近边缘就算是在线上
  if(max(is_boundary.x, is_boundary.y) > 0.5){
    color = vec4(0.0, 1.0, 0.0, 1.0);
  }
}
`;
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
    new Float32Array(trianglesToVertices3(geometry$.cuboid.triangles)),
    3
  );
  const [cleanUV] = staticF4Attribute(
    gl,
    program,
    "a_uv",
    new Float32Array(trianglesToVertices2(geometry$.cuboid.triangleUVs)),
    2
  );

  // uniforms
  const u_world_clip = getUniformLocation(gl, program, "u_world_clip");
  const u_model = getUniformLocation(gl, program, "u_model");
  const u_line_width = getUniformLocation(gl, program, "u_line_width");

  gl.useProgram(null);
  gl.bindVertexArray(null);

  return {
    draw(
      tile: DrawTargetTile,
      camera: camera$.Camera,
      model: mat4,
      lineWidth: number
    ) {
      tile.asDrawTarget();
      const worldClip = mat4.create();
      mat4.mul(worldClip, camera.projection, camera.view);
      mat4.mul(worldClip, tile.windowingMatrix(camera.size), worldClip);

      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniformMatrix4fv(u_world_clip, false, worldClip);
      gl.uniformMatrix4fv(u_model, false, model);
      gl.uniform1f(u_line_width, lineWidth);
      gl.drawArrays(gl.TRIANGLES, 0, geometry$.cuboid.triangles.length * 3);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindVertexArray(null);
      gl.useProgram(null);
    },
    unsubscribe() {
      cleanProgram();
      cleanPosition();
      cleanUV();
    },
  };
}
