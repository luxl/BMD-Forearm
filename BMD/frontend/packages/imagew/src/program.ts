import { FragmentShader, VertexShader } from "./shader";
import { StaticTypedWebGLBuffer } from "./buffer";
import { ARRAY_BUFFER, DATA_TYPE } from "./constants";
import { TypedUniform, UniformBuilder } from "./uniform";
import { tuple2 } from "@chongming/fp";

interface VertexAttributeBuffer {
  readonly size: number;
  readonly location: number;
}

export class Program {
  public readonly program: WebGLProgram;
  constructor(
    public readonly gl: WebGL2RenderingContext,
    vertexShader: VertexShader,
    fragmentShader: FragmentShader
  ) {
    const p = gl.createProgram();
    if (!p) {
      throw Error(`Failed to create program`);
    }
    this.program = p;
    gl.attachShader(this.program, vertexShader.shader);
    gl.attachShader(this.program, fragmentShader.shader);
    gl.linkProgram(this.program);

    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(this.program));
      throw Error(`Failed to link program`);
    }
  }
  vertexAttribute<Data extends DATA_TYPE>(
    name: string,
    size: 1 | 2 | 3 | 4,
    buffer: StaticTypedWebGLBuffer<ARRAY_BUFFER, Data>
  ): VertexAttributeBuffer {
    const location = this.using(() => {
      return this.gl.getAttribLocation(this.program, name);
    });
    buffer.using(() => {
      this.gl.enableVertexAttribArray(location);
      this.gl.vertexAttribPointer(location, size, buffer.dataType, false, 0, 0);
    });
    return {
      size,
      location,
    };
  }

  uniform: UniformBuilder = {
    m4x4: (name) => {
      const location = this.gl.getUniformLocation(this.program, name);
      if (!location) {
        console.error(this.gl.getError());
        console.error(this.gl.getProgramInfoLog(this.program));
        throw Error(`Failed to get location`);
      }

      return {
        location,
        data: (value) => {
          this.gl.uniformMatrix4fv(location, false, value);
        },
      };
    },
  };
  using<R>(next: (p: Program) => R): R {
    this.gl.useProgram(this.program);
    try {
      return next(this);
    } finally {
      this.gl.useProgram(null);
    }
  }

  drawPoints(count: number) {
    this.gl.drawArrays(this.gl.POINTS, 0, count);
  }

  drawTriangleStrip(count: number) {
    this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, count);
  }

  //   staticVertexAttribute(name: string): StaticAttributeBuiler {
  //     return {
  //       float32: (size, data) => {
  //         const location = this.gl.getAttribLocation(this.program, name);
  //         const buffer = this.gl.createBuffer();

  //         return {
  //           name,
  //           location,
  //           using: (next) => {
  //             this.gl.bindBuffer();
  //           },
  //         };
  //       },
  //     };
  //   }
}

export function createProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string
) {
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
  return tuple2(program, () => {
    gl.deleteProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
  });
}
