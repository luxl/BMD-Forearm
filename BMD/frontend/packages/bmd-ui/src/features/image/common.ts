import { kmap } from "@chongming/builtins";
import { SampleCamera } from "@chongming/imagew/dist/camera";
import { string$ } from "@chongming/schemable";
import { vec3 } from "gl-matrix";


export type CameraState = SampleCamera;
export type Cameras = kmap.KMap<string, CameraState>;

export function getCameraDirection(camera: SampleCamera) {
  const cameraMatrix = camera.camera;
  const o1 = vec3.transformMat4(
    vec3.create(),
    vec3.fromValues(0, 0, 1),
    cameraMatrix
  );
  const o = vec3.transformMat4(
    vec3.create(),
    vec3.fromValues(0, 0, 0),
    cameraMatrix
  );
  const nolmal = vec3.sub(vec3.create(), o1, o);

  const XDriction = vec3.fromValues(1, 0, 0);
  const YDriction = vec3.fromValues(0, 1, 0);
  const ZDriction = vec3.fromValues(0, 0, 1);

  const cosX = Math.abs(
    vec3.dot(nolmal, XDriction) / vec3.length(nolmal) / vec3.length(XDriction)
  );
  const cosY = Math.abs(
    vec3.dot(nolmal, YDriction) / vec3.length(nolmal) / vec3.length(YDriction)
  );
  const cosZ = Math.abs(
    vec3.dot(nolmal, ZDriction) / vec3.length(nolmal) / vec3.length(ZDriction)
  );

  if (Math.abs(cosX - 1) < 0.01) {
    return 'X';
  } else if (Math.abs(cosY - 1) < 0.01) {
    return 'Y';
  } else if (Math.abs(cosZ - 1) < 0.01) {
    return 'Z';
  } else {
    return "other";
  }
}
