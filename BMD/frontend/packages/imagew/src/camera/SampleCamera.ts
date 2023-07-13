import { mat4, vec2, vec3 } from "gl-matrix";
import { DrawTargetTile } from "../DrawTargetTile";
import { Camera, CameraType } from ".";

export class SampleCamera implements Camera {
  readonly type = CameraType.sample;
  static fromCenterSizeRotateMIPThickness({
    center,
    size,
    rotateMatrix,
    MIPThickness,
  }: {
    center: vec3;
    size: vec2;
    rotateMatrix: mat4;
    MIPThickness: number;
  }): SampleCamera {
    const translateMatrix = mat4.create();
    mat4.fromTranslation(translateMatrix, center);
    const camera = mat4.create();
    mat4.mul(camera, translateMatrix, rotateMatrix);

    return new SampleCamera(camera, size, MIPThickness);
  }

  public readonly view: mat4;
  public readonly projection: mat4;

  updateCameraMatrix(camera: mat4): Camera {
    return new SampleCamera(camera, this.size, this.thickness);
  }
  updateSize(size: vec2): Camera {
    return new SampleCamera(this.camera, size, this.thickness);
  }

  updateThickness(t: number) {
    return new SampleCamera(this.camera, this.size, t);
  }
  constructor(
    public readonly camera: mat4,
    public readonly size: vec2,
    public readonly thickness: number
  ) {

    this.view = mat4.create();
    mat4.invert(this.view, camera);

    this.projection = mat4.create();
    mat4.fromScaling(
      this.projection,
      vec3.fromValues(2.0 / size[0], 2.0 / size[1], 2.0 / thickness)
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
