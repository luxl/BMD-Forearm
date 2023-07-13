import { DrawTargetTile, texture$ } from "@chongming/imagew";
import { MPRImage } from "./MPRImage";
import { ColorMapType, colorize } from "./colormap";
import {
  DataType,
  ImageMeta,
  ImageOrder,
  Modality,
  makeArray,
  orderNumberToOther,
  parseImageOrder,
} from "./utils";
import { P, match } from "ts-pattern";
import { mat4, vec2, vec3 } from "gl-matrix";
import {
  InitialDirection,
  ViewWindowColorizeAtom,
  ViewWindowRebuildAtom,
  ViewWindowWindowLevenAtom,
} from "@atoms/viewing/view-template-atoms";
import { SampleCamera } from "@chongming/imagew/dist/camera";
import { Cameras } from "./common";
import { Endo, option } from "@chongming/fp";
import { useDrawable } from "@chongming/ui";
import { useAtom, useAtomValue } from "jotai/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { D, O, pipe } from "@mobily/ts-belt";
import { initialSampleCamera } from "./camera-affine";
import { Subject } from "rxjs";
import { ViewingStudyInfoAtom } from "@atoms/viewing/study-info-atom";
import { CornerInfo, initCornerInfoSPECT } from "./corner-info/cornor-info";
import { getInfoCollection } from "./corner-info/utils";
import moment from "moment";
import { infosElement } from "./corner-info/info-position";
import { ScoutImage2DCorrectGetValue } from "./ScoutImage2DCorrectGetValue";

export enum OutsideBodyValue {
  OutSideBodyCtvalue = "1000.0",
  OutSideBodyPetvalue = "0.0",
}

const MPRImageU2DrawableSpect = (gl: WebGL2RenderingContext) =>
  new MPRImage(gl, "<u2", OutsideBodyValue.OutSideBodyPetvalue);
const MPRImageI2DrawableSpect = (gl: WebGL2RenderingContext) =>
  new MPRImage(gl, "<i2", OutsideBodyValue.OutSideBodyPetvalue);
const MPRImageU2DrawableCT = (gl: WebGL2RenderingContext) =>
  new MPRImage(gl, "<u2", OutsideBodyValue.OutSideBodyCtvalue);
const MPRImageI2DrawableCT = (gl: WebGL2RenderingContext) =>
  new MPRImage(gl, "<i2", OutsideBodyValue.OutSideBodyCtvalue);
const MPRImageI2Drawable2D = (gl: WebGL2RenderingContext) =>
  new ScoutImage2DCorrectGetValue(
    gl,
    "<i2",
    OutsideBodyValue.OutSideBodyCtvalue
  );
const colormapUrl = (name: ColorMapType) => {
  const u = colorize.find((c) => c.name === name)!.url;
  return u!;
};

const precisionNumber = 2;

const bufferToArray = (type: DataType) => (buffer: ArrayBuffer) => {
  return match(type)
    .with("<i2", () => new Int16Array(buffer))
    .with("<u2", () => new Uint16Array(buffer))
    .with("<f4", () => new Float32Array(buffer))
    .exhaustive();
};

export function int16ToData2D(
  gl: WebGL2RenderingContext,
  data: Int16Array,
  shape: vec2
) {
  const texture = gl.createTexture();
  if (!texture) {
    throw Error("failed to create texutre");
    // return;
  }
  const buffer = makeArray(
    shape[0],
    shape[1],
    2,
    "linear",
    (n: number) => new Int16Array(n)
  );
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, 0);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R16I,
    // 10,
    // 10,
    shape[0],
    shape[1],
    0,
    gl.RED_INTEGER,
    gl.SHORT,
    buffer
  );
  gl.bindTexture(gl.TEXTURE_2D, null);
  return texture;
}

export function int16ToData3D(
  gl: WebGL2RenderingContext,
  data: Int16Array,
  shape: vec3
) {
  const texture = gl.createTexture();
  if (!texture) {
    throw Error("failed to create texutre");
    // return;
  }
  gl.bindTexture(gl.TEXTURE_3D, texture);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_BASE_LEVEL, 0);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.R16I,
    shape[0],
    shape[1],
    shape[2],
    0,
    gl.RED_INTEGER,
    gl.SHORT,
    data
  );
  gl.bindTexture(gl.TEXTURE_3D, null);
  return texture;
}

const texture = (
  gl: WebGL2RenderingContext,
  meta: ImageMeta,
  buffer: ArrayBuffer,
  order: ImageOrder
) => {
  const o = orderNumberToOther(order.orderNumber);
  return match([meta.dataType, order.orderType])
    .with(["<i2", P.union("multi", "tomo")], () =>
      int16ToData3D(
        gl,
        new Int16Array(buffer),
        vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2])
      )
    )
    .with(["<u2", P.union("multi", "tomo")], () =>
      texture$.uint16ToData3D(
        gl,
        new Uint16Array(buffer),
        vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2])
      )
    )
    .with(["<f4", P.union("multi", "tomo")], () =>
      texture$.float32ToData3D(
        gl,
        new Float32Array(buffer),
        vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2])
      )
    )
    .with(["<i2", "single"], () =>
      // int16ToData2D(
      //   gl,
      //   new Int16Array(image[1]),
      //   vec2.fromValues(image[0].shape[o[0]!], image[0].shape[o[1]!])
      // )
      int16ToData3D(
        gl,
        new Int16Array(buffer),
        vec3.fromValues(meta.shape[0], meta.shape[1], meta.shape[2])
      )
    )
    .with(["<u2", "single"], () =>
      texture$.uint16ToData2D(
        gl,
        new Uint16Array(buffer),
        vec2.fromValues(meta.shape[o[0]!], meta.shape[o[1]!])
      )
    )
    .with(["<f4", "single"], () =>
      texture$.float32ToData2D(
        gl,
        new Float32Array(buffer),
        vec2.fromValues(meta.shape[o[0]!], meta.shape[o[1]!])
      )
    )
    .exhaustive();
};
export interface ImageState {
  meta: ImageMeta;
  buffer: ArrayBuffer;
  modality: Modality;
}
const cameraToTransform = () => {};

export class TileClass {
  tileId: string;
  defaultDirection: InitialDirection;
  constructor(tileId: string, defaultDirection: InitialDirection) {
    this.tileId = tileId;
    this.defaultDirection = defaultDirection;
  }

  Tile = ({
    gl,
    cameras,
    setCameras,
    image,
    tileAffine,
  }: {
    gl: WebGL2RenderingContext | null;
    cameras: Cameras;
    setCameras: (u: Endo<Cameras>) => void;
    image: ImageState;
    tileAffine: mat4;
  }) => {
    const MPRU2SPECT = useDrawable(gl, MPRImageU2DrawableSpect);
    const MPRI2SPECT = useDrawable(gl, MPRImageI2DrawableSpect);
    const MPRU2CT = useDrawable(gl, MPRImageU2DrawableCT);
    const MPRI2CT = useDrawable(gl, MPRImageI2DrawableCT);

    const [viewWindowColorize, setViewWindowColorize] = useAtom(
      ViewWindowColorizeAtom
    );
    const [windowRebuild, setWindowRebuild] = useAtom(ViewWindowRebuildAtom);
    const studyInfo = useAtomValue(ViewingStudyInfoAtom);
    const windowColorize = useMemo(() => {
      return pipe(
        this.tileId,
        O.fromNullable,
        O.match(
          (id) => viewWindowColorize[id],
          () => null
        )
      );
    }, [viewWindowColorize, this.tileId]);

    const [colorMap, setColormap] = useState<WebGLTexture>();

    useEffect(() => {
      if (windowColorize?.color && gl) {
        const url = colormapUrl(windowColorize.color);
        const image = new Image();
        image.src = new URL(url, import.meta.url).href;
        image.addEventListener("load", function (x) {
          if (!gl) {
            return;
          }
          const texture = texture$.uint8RGBAImageToTexture2D(gl, image);
          setColormap(texture);
        });
      }
    }, [windowColorize?.color, gl]);

    useEffect(() => {
      setViewWindowColorize((s) => ({
        ...s,
        [this.tileId]: {
          color: s[this.tileId]?.color
            ? s[this.tileId]!.color
            : this.tileId.includes("_volume")
            ? "jet"
            : "gray",
          opacity: 1,
        },
      }));
    }, [this.tileId]);

    const imageTexture = useMemo(() => {
      if (gl && image) {
        return {
          meta: image.meta,
          texture: texture(
            gl,
            image.meta,
            image.buffer,
            parseImageOrder(image.meta, image.modality, image.buffer.byteLength)
          ),
          type: image.modality,
          order: parseImageOrder(
            image.meta,
            image.modality,
            image.buffer.byteLength
          ),
        };
      }
      return undefined;
    }, [gl, image]);

    useEffect(() => {
      if (imageTexture) {
        const pixelsize = imageTexture.meta.pixelSize;
        const p = match(this.defaultDirection)
          .with("X", () => pixelsize[0])
          .with("Y", () => pixelsize[1])
          .with("Z", () => pixelsize[2])
          .with("volume", () => 1000)
          .exhaustive();
        const camera = initialSampleCamera(
          1.0,
          this.defaultDirection,
          p,
          imageTexture.order,
          tileAffine,
          imageTexture.meta.pixelSize
        );
        console.log("camera", camera);

        setCameras((cs) => {
          return cs.upsert(this.tileId, camera);
        });

        setWindowRebuild((s) => ({
          ...s,
          [this.tileId]: {
            count: s[this.tileId]?.count || 1,
            thickness: camera.thickness,
            type: s[this.tileId]?.type || "MPR",
          },
        }));
      }
    }, [imageTexture, tileAffine]);

    const camera = useMemo(() => cameras.lookup(this.tileId), [cameras]);

    const cameraSubject = useMemo(() => new Subject<SampleCamera>(), []);

    useEffect(() => {
      const sampleCamera = option.toUndefined(camera);
      if (!sampleCamera) {
        // cameraSubject.next(undefined);
      } else {
        cameraSubject.next(sampleCamera);
      }
    }, [camera]);

    const tileWindowLevel = useAtomValue(ViewWindowWindowLevenAtom);

    const Imagewindow = useMemo(() => {
      const currentTileWindow = pipe(
        tileWindowLevel,
        D.get(this.tileId),
        O.getWithDefault({ min: 0, max: 1000 })
      );
      return currentTileWindow;
    }, [tileWindowLevel]);

    const [infoState, setInfoState] = useState<Partial<CornerInfo>>(
      initCornerInfoSPECT()
    );
    const infoCollection = useMemo(
      () => getInfoCollection(infoState),
      [infoState]
    );
    useEffect(() => {
      setInfoState((s) => ({ ...s, instance: "影像不用于诊断" }));
    }, []);
    useEffect(() => {
      const w = Imagewindow.max - Imagewindow.min;
      const l = (Imagewindow.max + Imagewindow.min) * 0.5;
      const windowWidth = `width:${w}`;
      const windowLevel = `level:${l}`;
      const newInfos = { windowWidth, windowLevel };
      setInfoState((s) => ({ ...s, ...newInfos }));
    }, [Imagewindow]);

    useEffect(() => {
      const modality = image.modality;
      const o = parseImageOrder(image.meta, modality, image.buffer.byteLength);
      const s = image.meta.shape;
      const shape =
        o.orderNumber === 2
          ? `Size: ${s[0]} * ${s[1]}`
          : o.orderNumber === 1
          ? `Size: ${s[0]} * ${s[2]}`
          : `Size: ${s[1]} * ${s[2]}`;
      setInfoState((s) => ({ ...s, modality, shape }));
    }, [image]);

    useEffect(() => {
      if (studyInfo) {
        function calculateAge(birthday: Date | string): string {
          return (
            Math.ceil(
              moment.duration(moment().diff(birthday)).asYears()
            ).toString() + "Y"
          );
        }
        function toUndefiend<T>(x: T | null) {
          return x ? x : undefined;
        }
        const patientName = toUndefiend(studyInfo.patient_info.name);
        const patientId = toUndefiend(studyInfo.patient_info.patient_id);
        const patientBirthday = toUndefiend(
          studyInfo.patient_info.birthday?.toString()
        );
        const patientAge = studyInfo.patient_info.birthday
          ? calculateAge(studyInfo.patient_info.birthday.toString())
          : "";
        const patientSex = toUndefiend(studyInfo.study_info.patient_sex);

        setInfoState((s) => ({
          ...s,
          patientName,
          patientId,
          patientBirthday,
          patientAge,
          patientSex,
        }));
      }
    }, [studyInfo]);

    useEffect(() => {
      if (!gl) {
        return;
      }
      this.draw = (gl) => {
        const t = DrawTargetTile.fromId(gl, this.tileId);
        if (!t) {
          return;
        }

        if (!MPRU2SPECT || !MPRI2SPECT || !MPRI2CT || !MPRU2CT) {
          return;
        }

        if (!imageTexture) {
          return;
        }
        // t.clear();

        const sampleCamera = option.toUndefined(camera);
        if (!sampleCamera) {
          return;
        }

        if (imageTexture.meta.dataType === "<i2") {
          if (imageTexture.type === "spect" || imageTexture.type === "pet") {
            if (colorMap) {
              MPRI2SPECT.draw(
                t,
                sampleCamera,
                imageTexture.meta,
                Imagewindow,
                imageTexture.texture,
                colorMap
              );
            }
          } else {
            if (colorMap) {
              MPRI2CT.draw(
                t,
                sampleCamera,
                imageTexture.meta,
                Imagewindow,
                imageTexture.texture,
                colorMap
              );
            }
          }
        } else if (imageTexture.meta.dataType === "<u2") {
          if (imageTexture.type === "spect" || imageTexture.type === "pet") {
            if (colorMap) {
              MPRU2SPECT.draw(
                t,
                sampleCamera,
                imageTexture.meta,
                Imagewindow,
                imageTexture.texture,
                colorMap
              );
            }
          } else {
            if (colorMap) {
              MPRU2CT.draw(
                t,
                sampleCamera,
                imageTexture.meta,
                Imagewindow,
                imageTexture.texture,
                colorMap
              );
            }
          }
        }
      };
    }, [
      gl,
      camera,
      imageTexture,
      MPRI2SPECT,
      MPRI2CT,
      MPRU2SPECT,
      MPRU2CT,
      Imagewindow,
      colorMap,
    ]);

    const worldLayer = useCallback(
      (p: vec3) => {
        if (!gl) {
          return vec2.fromValues(0, 0);
        }
        const t = DrawTargetTile.fromId(gl, this.tileId);
        if (!t) {
          return vec2.fromValues(0, 0);
        }
        const sampleCamera = option.toUndefined(camera);
        if (!sampleCamera) {
          return vec2.fromValues(0, 0);
        }
        const clipClient = t.clipClientMatrix();
        const clipWorld = sampleCamera.clipWorld(t);
        const worldClip = mat4.invert(mat4.create(), clipWorld);
        const worldClient = mat4.mul(mat4.create(), clipClient, worldClip);

        const c = vec3.transformMat4(vec3.create(), p, worldClient);

        return vec2.sub(
          vec2.create(),
          vec2.fromValues(c[0], c[1]),
          vec2.fromValues(t.rect.left, t.rect.top)
        );
      },
      [gl, camera]
    );

    return (
      <div
        data-tile-id={this.tileId}
        style={{ position: "relative", height: "100%" }}
        onClick={() => {
          // setSelectedTile(this.tileId);
        }}
      >
        {infosElement(infoCollection.bottomLeft)}
        {infosElement(infoCollection.bottomRight)}
        {/* {infosElement(infoCollection.topLeft)}
        {infosElement(infoCollection.topRight)}
        {infosElement(infoCollection.top)}
        {infosElement(infoCollection.left)}
        {infosElement(infoCollection.right)}
        {infosElement(infoCollection.bottom)} */}
      </div>
    );
  };
  draw(gl: WebGL2RenderingContext) {}
  drawLine(gl: WebGL2RenderingContext) {}
}
