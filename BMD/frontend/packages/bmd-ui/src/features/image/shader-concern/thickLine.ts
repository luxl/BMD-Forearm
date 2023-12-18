import { vec4 } from "gl-matrix"

import { camera$, DrawTargetTile } from "@chongming/imagew"

const vertexSource = `#version 300 es
precision highp float;
in vec4 position;
uniform mat4 world_clip;
out vec4 local_coord;

void main() {
  vec4 p = world_clip* position;
  gl_Position = p;
  gl_PointSize = 3.0;
  local_coord = position;
}
`

export const fragmentSource = `#version 300 es
precision highp float;
in vec4 local_coord;
out vec4 color;
uniform vec4 roiColor;

  void main() {
    
    if(gl_FrontFacing) {
      color = roiColor;
    } else {
      color = vec4(0.0, 1.0, 0.0,1.0);
    }
    color = roiColor;
    // color = vec4(local_coord.x,local_coord.y,0.5,1.0);
    // color= vec4(1.0,0.0,0.0,1.0);
  }
`

export class ThickLines {
  draw: (
    tile: DrawTargetTile,
    camera: camera$.RadonCamera | camera$.SampleCamera,
    vertexs: Float32Array,
    indices: number[],
    roiColor: vec4,
  ) => void
  unsubscribe: () => void

  constructor(gl: WebGL2RenderingContext) {
    // shaders

    const vertex = gl.createShader(gl.VERTEX_SHADER)
    if (!vertex) {
      throw new Error(`Failed to create vertex shader`)
    }
    gl.shaderSource(vertex, vertexSource)
    gl.compileShader(vertex)
    if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(vertex))
      throw new Error(`Failed to compile vertex shader`)
    }

    const fragment = gl.createShader(gl.FRAGMENT_SHADER)

    if (!fragment) {
      throw new Error(`Failed to create fragment shader`)
    }
    gl.shaderSource(
      fragment,
      fragmentSource,
      // fragmentSource2,
    )
    gl.compileShader(fragment)
    if (!gl.getShaderParameter(fragment, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(fragment))
      throw new Error(`Failed to compile fragment shader`)
    }

    // program
    const program = gl.createProgram()
    if (!program) {
      throw new Error(`Failed to create program`)
    }
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      class WebGL2ProgramLinkError extends Error {
        constructor(msg: string | null) {
          super(msg ?? "")
          this.name = "WebGL2ProgramLinkErrorPlane2D"
        }
      }
      throw new WebGL2ProgramLinkError(gl.getProgramInfoLog(program))
    }

    gl.useProgram(program)

    // vertices buffer

    const positionIndex = gl.getAttribLocation(program, "position")

    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    // uniforms

    const worldClipUniform = gl.getUniformLocation(program, "world_clip")
    const colorUniform = gl.getUniformLocation(program, "roiColor")
    gl.useProgram(null)

    this.draw = (
      tile: DrawTargetTile,
      camera: camera$.RadonCamera | camera$.SampleCamera,
      vertexs: Float32Array,
      indices: number[],
      roiColor: vec4,
    ) => {
      tile.asDrawTarget()

      const vao = gl.createVertexArray()
      if (!vao) {
        throw Error(`Failed to create Vertex Array Object`)
      }
      gl.bindVertexArray(vao)

      // vertices buffer
      const positionBuffer = gl.createBuffer()
      if (!positionBuffer) {
        throw Error(`Failed to create buffer`)
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, vertexs, gl.STATIC_DRAW)
      // gl.bufferData(
      //   gl.ARRAY_BUFFER,
      //   new Float32Array([-0.35, 0.21, 1.0, -0.3, -0.56, 1.0, -0.47, -0.57, 1.0]),
      //   gl.STATIC_DRAW,
      // )

      // const indices = vertexs.map((x, l) => l)

      // indices buffer
      const indexBuffer = gl.createBuffer()
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer)
      gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        new Uint16Array(indices),
        gl.STATIC_DRAW,
      )

      gl.vertexAttribPointer(positionIndex, 3, gl.FLOAT, false, 0, 0)
      gl.enableVertexAttribArray(positionIndex)
      gl.bindVertexArray(null)

      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      const world2Clip = camera.worldClip(tile)

      gl.useProgram(program)
      gl.uniformMatrix4fv(worldClipUniform, false, world2Clip)
      gl.uniform4f(
        colorUniform,
        roiColor[0] / 255,
        roiColor[1] / 255,
        roiColor[2] / 255,
        roiColor[3],
      )
      gl.bindVertexArray(vao)
      // gl.lineWidth(5)
      // gl.drawArrays(gl.TRIANGLES, 0, vertexs.length / 3)
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0)

      // gl.drawElements(gl.POINTS, indices.length, gl.UNSIGNED_SHORT, 0)
      gl.bindVertexArray(null)
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      gl.useProgram(null)
    }

    this.unsubscribe = () => {
      // gl.deleteBuffer(positionBuffer);
      gl.deleteProgram(program)
      gl.deleteShader(fragment)
      gl.deleteShader(vertex)
      // gl.deleteTexture(texture);
    }
  }
}
