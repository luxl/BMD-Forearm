// references https://www.khronos.org/registry/webgl/specs/latest/2.0/#3.7.8

import { Program } from "./program";

export interface TypedUniform {
  readonly location: WebGLUniformLocation;
  /** 更新uniform的数据
   * 需要注意更新依赖于location，而location是更新**当前激活中**的program的状态，
   * 因此需要保证目前use了所需的program。
   *
   * 参考 https://www.khronos.org/registry/OpenGL-Refpages/es2.0/xhtml/glUniform.xml
   */
  data(value: Iterable<GLfloat>): void;
}

export interface UniformBuilder {
  m4x4(name: string): TypedUniform;
}
