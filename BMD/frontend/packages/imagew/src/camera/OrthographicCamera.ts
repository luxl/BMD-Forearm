import { mat4, vec2, vec3 } from "gl-matrix";
import { DrawTargetTile } from "../DrawTargetTile";
import { Camera, CameraType } from ".";

export class OrthographicCamera implements Camera {
  readonly type = CameraType.orthgrahic;
  static fromCenterSizeNearFar({
    center,
    size,
    zNear,
    zFar,
  }: {
    center: vec3;
    size: vec2;
    zNear: number;
    zFar: number;
  }): OrthographicCamera {
    const camera = mat4.create();
    mat4.fromTranslation(camera, center);

    return new OrthographicCamera(camera, size, zNear, zFar);
  }

  public readonly view: mat4;
  public readonly projection: mat4;
  updateCameraMatrix(camera: mat4): Camera {
    return new OrthographicCamera(camera, this.size, this.zNear, this.zFar);
  }
  updateSize(size: vec2): Camera {
    return new OrthographicCamera(this.camera, size, this.zNear, this.zFar);
  }
  constructor(
    public readonly camera: mat4,
    public readonly size: vec2,
    public readonly zNear: number,
    public readonly zFar: number
  ) {
    this.view = mat4.create();
    mat4.invert(this.view, camera);
    this.projection = mat4.create();
    mat4.ortho(
      this.projection,
      -size[0] / 2,
      size[0] / 2,
      -size[1] / 2,
      size[1] / 2,
      zNear,
      zFar
    );
  }

  worldClip(tile: DrawTargetTile): mat4 {
    const result = mat4.create();
    mat4.mul(result, this.projection, this.view);
    mat4.mul(result, tile.windowingMatrix(this.size), result);

    return result;
  }

  clipWorld(tile: DrawTargetTile): mat4 {
    const result = mat4.create();
    mat4.invert(result, this.worldClip(tile));
    return result;
  }
}
