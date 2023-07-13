import { mat4, vec2, vec3 } from "gl-matrix";
import { DrawTargetTile } from "../DrawTargetTile";
import { Camera, CameraType } from ".";

export class RadonCamera implements Camera {
  readonly type = CameraType.radon;
  static fromCenterSize({
    center,
    size,
  }: {
    center: vec2;
    size: vec2;
  }): RadonCamera {
    const move = mat4.create();
    mat4.fromTranslation(move, vec3.fromValues(center[0], center[1], 0.0));
    const flipY = mat4.create();
    mat4.fromXRotation(flipY, Math.PI);
    const camera = mat4.create();
    mat4.mul(camera, move, flipY);
    return new RadonCamera(camera, size);
  }

  static fromCenterSizeXZ({
    center,
    size,
  }: {
    center: vec2;
    size: vec2;
  }): RadonCamera {
    const move = mat4.create();
    mat4.fromTranslation(move, vec3.fromValues(center[0], -center[1], 0));
    const toZ = mat4.create();
    mat4.rotateX(toZ, toZ, Math.PI);
    mat4.rotateX(toZ, toZ, Math.PI * 0.5);
    const camera = mat4.create();
    mat4.mul(camera, toZ, move);
    return new RadonCamera(camera, size);
  }

  public readonly view: mat4;
  public readonly projection: mat4;
  private readonly projectionXY: mat4;
  updateCameraMatrix(camera: mat4): Camera {
    return new RadonCamera(camera, this.size);
  }
  updateSize(size: vec2): Camera {
    return new RadonCamera(this.camera, size);
  }
  constructor(public readonly camera: mat4, public readonly size: vec2) {
    this.view = mat4.create();
    mat4.invert(this.view, camera);

    this.projection = mat4.create();
    mat4.fromScaling(
      this.projection,
      vec3.fromValues(2.0 / size[0], 2.0 / size[1], 0.0)
    );

    this.projectionXY = mat4.create();
    mat4.fromScaling(
      this.projectionXY,
      vec3.fromValues(2.0 / size[0], 2.0 / size[1], 1.0)
    );
  }

  // 由于 world到clip中间有project，而projection不一定可逆，因此要定义两个,worldClip和clipWorld
  worldClip(tile: DrawTargetTile): mat4 {
    const result = mat4.create();
    mat4.mul(result, this.projection, this.view);
    mat4.mul(result, tile.windowingMatrix(this.size), result);
    return result;
  }

  clipWorld(tile: DrawTargetTile): mat4 {
    const result = mat4.create();
    mat4.mul(result, this.projectionXY, this.view);
    mat4.mul(result, tile.windowingMatrix(this.size), result);
    mat4.invert(result, result);
    return result;
  }
}
