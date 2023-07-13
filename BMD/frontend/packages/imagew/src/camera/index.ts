import { mat4, vec2 } from "gl-matrix";

export enum CameraType {
  radon = "radon",
  sample = "sample",
  orthgrahic = "orthgraphic",
  perspective = "perspective",
}

export interface Camera {
  readonly type: CameraType;
  readonly projection: mat4;
  readonly camera: mat4;
  readonly view: mat4;
  readonly size: vec2;
  updateCameraMatrix(cameraMatrix: mat4): Camera;
  updateSize(size: vec2): Camera;
}

export { OrthographicCamera } from "./OrthographicCamera";
export { PerspectiveCamera } from "./PerspectiveCamera";
export { RadonCamera } from "./RadonCamera";
export { SampleCamera } from "./SampleCamera";
