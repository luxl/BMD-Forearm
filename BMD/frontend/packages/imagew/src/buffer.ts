import {
  ARRAY_BUFFER,
  BUFFER_TARGET,
  BUFFER_USEAGE,
  constant$,
  DATA_TYPE,
  ELEMENT_ARRAY_BUFFER,
  FLOAT,
  UNSIGNED_SHORT,
} from "./constants";
import { Program } from "./program";

// refereces https://www.khronos.org/registry/webgl/specs/latest/1.0/#5.14.5

export interface StaticTypedWebGLBuffer<
  Target extends BUFFER_TARGET,
  Data extends DATA_TYPE
> {
  readonly target: Target;
  readonly dataType: Data;
  size(): GLint; // Buffer size in bytes
  delete(): void;
  using<R>(next: () => R): R;
}

function make<
  Target extends BUFFER_TARGET,
  Data extends DATA_TYPE,
  Value extends BufferSource
>(gl: WebGL2RenderingContext, target: Target, dataType: Data, data: Value) {
  const buffer = gl.createBuffer();
  if (!buffer) {
    throw Error(`Failed to create buffer`);
  }
  const using = <R>(next: () => R): R => {
    gl.bindBuffer(target, buffer);
    const r = next();
    gl.bindBuffer(target, null);
    return r;
  };
  using(() => {
    gl.bufferData(target, data, gl.STATIC_DRAW);
  });
  return {
    target,
    dataType,
    size() {
      return using(() => {
        return gl.getBufferParameter(target, gl.BUFFER_SIZE);
      });
    },
    delete() {
      using(() => {});
    },
    using,
  };
}

export function makeFloat32ArrayBuffer(
  gl: WebGL2RenderingContext,
  data: Float32Array
): StaticTypedWebGLBuffer<ARRAY_BUFFER, FLOAT> {
  const target: ARRAY_BUFFER = gl.ARRAY_BUFFER as ARRAY_BUFFER;
  const dataType: FLOAT = gl.FLOAT as FLOAT;
  const buffer = gl.createBuffer();
  if (!buffer) {
    throw Error(`Failed to create buffer`);
  }
  const using = <R>(next: () => R): R => {
    gl.bindBuffer(target, buffer);
    const r = next();
    gl.bindBuffer(target, null);
    return r;
  };
  using(() => {
    gl.bufferData(target, data, gl.STATIC_DRAW);
  });
  return {
    target,
    dataType,
    size() {
      return using(() => {
        return gl.getBufferParameter(target, gl.BUFFER_SIZE);
      });
    },
    delete() {
      using(() => {});
    },
    using,
  };
}
export function makeUint16ArrayBuffer(
  gl: WebGL2RenderingContext,
  data: Uint16Array
): StaticTypedWebGLBuffer<ELEMENT_ARRAY_BUFFER, UNSIGNED_SHORT> {
  const target: ELEMENT_ARRAY_BUFFER =
    gl.ELEMENT_ARRAY_BUFFER as ELEMENT_ARRAY_BUFFER;
  // const dataType: FLOAT = gl.FLOAT as FLOAT;
  const dataType: UNSIGNED_SHORT = gl.UNSIGNED_SHORT as UNSIGNED_SHORT;
  const buffer = gl.createBuffer();
  if (!buffer) {
    throw Error(`Failed to create buffer`);
  }
  const using = <R>(next: () => R): R => {
    gl.bindBuffer(target, buffer);
    const r = next();
    gl.bindBuffer(target, null);
    return r;
  };
  using(() => {
    gl.bufferData(target, data, gl.STATIC_DRAW);
  });
  return {
    target,
    dataType,
    size() {
      return using(() => {
        return gl.getBufferParameter(target, gl.BUFFER_SIZE);
      });
    },
    delete() {
      using(() => {});
    },
    using,
  };
}

/**
 * buffer builder
 * 目前仅支持`ARRAY_BUFFER`，需要的时候再加入`ELEMENT_ARRAY_BUFFER`的支持。
 *
 * 目前仅支持`STATIC_DRAW`
 * @param gl
 * @returns
 */
export function buffer$(gl: WebGL2RenderingContext) {
  return {
    f32(data: Float32Array) {
      return make(gl, constant$(gl).ARRAY_BUFFER, constant$(gl).FLOAT, data);
    },
  };
}
