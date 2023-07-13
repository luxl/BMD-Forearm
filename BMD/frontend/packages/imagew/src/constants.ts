// reference: https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/Constants
export type FRAGMENT_SHADER = 0x8b30;
export type VERTEX_SHADER = 0x8b31;

export type ARRAY_BUFFER = 0x8892;

export type ELEMENT_ARRAY_BUFFER = 0x8893;

export type BUFFER_TARGET = ARRAY_BUFFER | ELEMENT_ARRAY_BUFFER;

export type STREAM_DRAW = 0x88e0;
export type STATIC_DRAW = 0x88e4;
export type DYNAMIC_DRAW = 0x88e8;

export type BUFFER_USEAGE = STATIC_DRAW | DYNAMIC_DRAW | STREAM_DRAW;

export type BYTE = 0x1400;
export type FLOAT = 0x1406;
export type UNSIGNED_SHORT = 0x1403;

export type DATA_TYPE = BYTE | FLOAT | UNSIGNED_SHORT;

export function constant$(gl: WebGL2RenderingContext) {
  return {
    ARRAY_BUFFER: gl.ARRAY_BUFFER as ARRAY_BUFFER,
    FLOAT: gl.FLOAT as FLOAT,
  };
}
