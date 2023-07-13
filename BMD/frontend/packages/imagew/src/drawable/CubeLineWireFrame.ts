import { camera$, DrawTargetTile } from "..";
import { mat4, vec3 } from "gl-matrix";

const vertexSource = `#version 300 es
#extension GL_OES_standard_derivatives : enable
in vec4 vertices;
in vec4 cornerVertices;
uniform mat4 world_clip;
uniform mat4 model;

void main() {
  gl_Position = world_clip * model * cornerVertices;
}
`;

const fragmentSource = `#version 300 es
precision highp float;

out vec4 color;
uniform vec3 lineColor;

void main() {
  color= vec4(lineColor / 255.0,1.0);
}
`;

export function CubeLineWireFrame(gl: WebGL2RenderingContext) {
  // shaders
  const vertex = gl.createShader(gl.VERTEX_SHADER);
  if (!vertex) {
    throw new Error(`Failed to create vertex shader`);
  }
  gl.shaderSource(vertex, vertexSource);
  gl.compileShader(vertex);
  if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(vertex));
    throw new Error(`Failed to compile vertex shader`);
  }
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  if (!fragment) {
    throw new Error(`Failed to create fragment shader`);
  }
  gl.shaderSource(fragment, fragmentSource);
  gl.compileShader(fragment);
  if (!gl.getShaderParameter(fragment, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(fragment));
    throw new Error(`Failed to compile fragment shader`);
  }
  // program
  const program = gl.createProgram();
  if (!program) {
    throw new Error(`Failed to create program`);
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    class WebGL2ProgramLinkError extends Error {
      constructor(msg: string | null) {
        super(msg ?? "");
        this.name = "WebGL2ProgramLinkErrorPlane2D";
      }
    }
    throw new WebGL2ProgramLinkError(gl.getProgramInfoLog(program));
  }

  gl.useProgram(program);

  const cornerVertices = [
    // anticlockwise
    // front face
    -1.0, -1.0, 1.0, -1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, -1.0, 1.0,
    //back face
    -1.0, -1.0, -1.0, -1.0, 1.0, -1.0, 1.0, 1.0, -1.0, 1.0, -1.0, -1.0,
  ].map((x) => x * 0.5);
  const linesIndices = [
    0, // front
    1,
    1,
    2,
    2,
    3,
    3,
    0,

    4, // back
    5,
    5,
    6,
    6,
    7,
    7,
    4,

    1, // left
    5,
    0,
    4,
    2, // right
    6,
    3,
    7,
  ];

  const cornerVerticesBuffer = gl.createBuffer();
  if (!cornerVerticesBuffer) {
    throw Error(`Failed to create buffer`);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, cornerVerticesBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(cornerVertices),
    gl.STATIC_DRAW
  );
  const cornerVerticesIndex = gl.getAttribLocation(program, "cornerVertices");
  gl.enableVertexAttribArray(cornerVerticesIndex);
  gl.vertexAttribPointer(cornerVerticesIndex, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  const linesIndicesBuffer = gl.createBuffer();
  if (!cornerVerticesBuffer) {
    throw Error(`Failed to create buffer`);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, linesIndicesBuffer);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(linesIndices),
    gl.STATIC_DRAW
  );
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);

  const worldClipUniform = gl.getUniformLocation(program, "world_clip");
  if (!worldClipUniform) {
    console.error(gl.getError());
    console.error(gl.getProgramInfoLog(program));
    throw Error(`Failed to get location`);
  }

  const modelUniform = gl.getUniformLocation(program, "model");
  if (!modelUniform) {
    console.error(gl.getError());
    console.error(gl.getProgramInfoLog(program));
    throw Error(`Failed to get location`);
  }

  gl.useProgram(null);

  const lineColorUniform = gl.getUniformLocation(program, "lineColor");
  if (!lineColorUniform) {
    console.error(gl.getError());
    console.error(gl.getProgramInfoLog(program));
    throw Error(`Failed to get location`);
  }
  const draw = (
    tile: DrawTargetTile,
    camera: camera$.RadonCamera,
    model: mat4,
    color: vec3
  ) => {
    tile.asDrawTarget();
    const worldClip = camera.worldClip(tile);

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, cornerVerticesBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, linesIndicesBuffer);
    gl.uniformMatrix4fv(worldClipUniform, false, worldClip);
    gl.uniformMatrix4fv(modelUniform, false, model);
    gl.uniform3fv(lineColorUniform, color);

    // gl.drawArrays(gl.LINES, 0, 24);
    gl.drawElements(gl.LINES, 24, gl.UNSIGNED_SHORT, 0);
    gl.useProgram(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
  };

  const unsubscribe = () => {
    // gl.deleteBuffer(verticesBuffer);
    gl.deleteBuffer(cornerVerticesBuffer);
    gl.deleteBuffer(linesIndicesBuffer);
    gl.deleteProgram(program);
    gl.deleteShader(fragment);
    gl.deleteShader(vertex);
  };
  return {
    draw,
    unsubscribe,
  };
}
