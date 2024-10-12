import { mat4, vec2, vec3, vec4 } from "gl-matrix"

/**
 * 在DrawableCavas下控制布局，仅在draw时创建获取最新值
 */

export class DrawableTile {
  static fromId(gl: WebGL2RenderingContext, tileId: string) {
    const el = (gl.canvas as HTMLCanvasElement).parentNode?.querySelector(
      `[data-tile-id="${tileId}"]`
    )
    if (!el) {
      return null
    } else {
      return new DrawableTile(tileId, gl, el as HTMLDivElement)
    }
  }
  public readonly rect: DOMRect
  public readonly canvasRect: DOMRect
  public readonly x: number
  public readonly y: number
  public readonly width: number
  public readonly height: number

  constructor(
    private readonly tileId: string,
    private readonly gl: WebGL2RenderingContext,
    private readonly el: HTMLDivElement
  ) {
    this.rect = this.el.getBoundingClientRect()
    this.canvasRect = (
      this.gl.canvas as HTMLCanvasElement
    ).getBoundingClientRect()
    this.x = this.rect.left - this.canvasRect.left
    this.y = this.canvasRect.bottom - this.rect.bottom
    this.width = this.rect.width
    this.height = this.rect.height
  }

  asDrawTarget() {
    this.gl.viewport(this.x, this.y, this.width, this.height)
    this.gl.scissor(this.x, this.y, this.width, this.height)
  }
  /**
   * windowing matrix - 用于处理实际显示tile和目标FOV的aspect ratio不等的问题
   * @param aspect cameraSize
   */
  windowingMatrix(cameraSize: vec2): mat4 {
    const tileAspect = this.height / this.width
    const cameraAspect = Math.abs(cameraSize[1] / cameraSize[0])
    const result = mat4.create()
    if (cameraAspect >= tileAspect) {
      // camera 的高宽比大于显示用tile，从而tile的高显示完整的camera的高，tile的宽显示要比camera的宽更多
      mat4.fromScaling(
        result,
        vec3.fromValues(tileAspect / cameraAspect, 1.0, 1.0)
      )
    } else {
      mat4.fromScaling(
        result,
        vec3.fromValues(1.0, cameraAspect / tileAspect, 1.0)
      )
    }
    return result
  }

  clipClientMatrix(): mat4 {
    const result = mat4.create()
    mat4.translate(
      result,
      result,
      vec3.fromValues(this.rect.x, this.rect.y, 0.0)
    )
    mat4.scale(
      result,
      result,
      vec3.fromValues(this.width / 2, this.height / 2, 1.0)
    )
    mat4.translate(result, result, vec3.fromValues(1, 1, 0))
    mat4.rotateX(result, result, -Math.PI)
    return result
  }

  fill(color: vec4) {
    // TODO: 添加记录历史clear color和恢复的逻辑
    this.asDrawTarget()
    this.gl.clearColor(color[0], color[1], color[2], color[3])
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT)
  }
  // clear() {
  //   this.gl.clearColor(this.x, this.y, this.width, this.height);
  //   // this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  // }

  clear() {
    this.fill(vec4.fromValues(0, 0.0, 0, 0.0))
  }
}
