import { mat4, vec2, vec3 } from "gl-matrix";
import { DrawTargetTile } from "../DrawTargetTile";
import { Camera, CameraType } from ".";

function degToRad(d: number) {
  return (d * Math.PI) / 180;
}
export class PerspectiveCamera implements Camera {
  readonly type = CameraType.perspective;
  static fromCenterSizeFovdegreeNearFar({
    center,
    size,
    degree,
    zNear,
    zFar,
  }: {
    center: vec3;
    size: vec2;
    degree: number;
    zNear: number;
    zFar: number;
  }): PerspectiveCamera {
    const camera = mat4.create();
    mat4.fromTranslation(camera, center);

    return new PerspectiveCamera(camera, size, degree, zNear, zFar);
  }

  public readonly view: mat4;
  public readonly projection: mat4;
  updateCameraMatrix(camera: mat4): Camera {
    return new PerspectiveCamera(
      camera,
      this.size,
      this.degree,
      this.zNear,
      this.zFar
    );
  }
  updateSize(size: vec2): Camera {
    return new PerspectiveCamera(
      this.camera,
      size,
      this.degree,
      this.zNear,
      this.zFar
    );
  }
  constructor(
    public readonly camera: mat4,
    public readonly size: vec2,
    public readonly degree: number,
    public readonly zNear: number,
    public readonly zFar: number
  ) {
    this.view = mat4.create();
    mat4.invert(this.view, camera);

    const aspect = size[0] / size[1];
    this.projection = mat4.create();
    mat4.perspective(this.projection, degToRad(degree), aspect, zNear, zFar);
  }

  worldClip(tile: DrawTargetTile): mat4 {
    const result = mat4.create();
    mat4.mul(result, this.projection, this.view);
    mat4.mul(result, tile.windowingMatrix(this.size), result);
    return result;
  }
}
