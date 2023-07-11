import { tuple3 } from "@chongming/fp";

export function staticF4Attribute(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  name: string,
  data: Float32Array,
  size: number,
  stride: number = 0,
  offset: number = 0
) {
  const buffer = gl.createBuffer();
  if (!buffer) {
    throw Error(`Failed to create buffer`);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  const location = gl.getAttribLocation(program, name);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  return tuple3(
    () => {
      gl.deleteBuffer(buffer);
    },
    buffer,
    location
  );
}
