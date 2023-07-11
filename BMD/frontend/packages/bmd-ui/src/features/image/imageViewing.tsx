import { FC, useCallback, useEffect, useMemo } from "react";
import csn from "classnames";
import { LayeredCanvas, useWebGL2RenderingContext } from "@chongming/ui";
import style from "@styles/features/image-viewer/image-viewer.module.scss";
import { useElementSize } from "usehooks-ts";
import { useAtom, useAtomValue } from "jotai/react";
import { ImageDataAtom } from "@atoms/viewing/image-data-atoms";
import {
  CurrentTemplateInfoAtom,
  InitialDirection,
  ViewTemplateImageDataAtom,
  ViewWindowRebuildAtom,
} from "@atoms/viewing/view-template-atoms";
import { ReplaySubject } from "rxjs";
import { TileCamerasAtom } from "@atoms/viewing/image-tile-atoms";
import { Cameras } from "./common";
import { ImageState, TileClass } from "./tile";
import { useRealtimeImage } from "src/signalr/realtime-image-hook";
import { DoubleEnergyImage } from "@schema/protocol/scan-schema";
import { mat4, vec3 } from "gl-matrix";
import { DataType, ImageMeta, dataTypeToArray, tempImage } from "./utils";
import { css } from "emotion";

const GLInit = (gl: WebGL2RenderingContext) => {
  gl.enable(gl.SCISSOR_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
};

const parseToImageMeta = (d: DoubleEnergyImage): ImageMeta => {
  const response = d.HighEnergyImage.ImageMeta;
  const shape = vec3.fromValues(
    response.Shape.X,
    response.Shape.Y,
    response.Shape.Z
  );

  const affine = mat4.fromValues(
    response.Affine.M11,
    response.Affine.M21,
    response.Affine.M31,
    response.Affine.M41,
    response.Affine.M12,
    response.Affine.M22,
    response.Affine.M32,
    response.Affine.M42,
    response.Affine.M13,
    response.Affine.M23,
    response.Affine.M33,
    // 320,
    response.Affine.M43,
    response.Affine.M14,
    response.Affine.M24,
    response.Affine.M34,
    response.Affine.M44
  );
  const sizeMin = vec3.fromValues(0.5, 0.5, 0.5);
  vec3.transformMat4(sizeMin, sizeMin, affine);
  const sizeMax = vec3.fromValues(-0.5, -0.5, -0.5);
  vec3.transformMat4(sizeMax, sizeMax, affine);
  const size = vec3.create();
  vec3.sub(size, sizeMax, sizeMin);
  const pixelSize = vec3.create();
  vec3.divide(pixelSize, size, shape);

  const dataType = response.Image.DataType as DataType;
  return { shape, affine, pixelSize, dataType };
};

export function Layout(
  xCounts: number,
  divWidth: number,
  divHeight: number,
  heightRadio: number
) {
  const border = 2 * xCounts * 2;
  const xborderRadio = border / divWidth;

  const singleGapRadio = 0.01;
  const imagesRadio = 1 - xborderRadio - xCounts * singleGapRadio;
  const singleImageRadio = imagesRadio / xCounts;

  const yborderRadio = border / divHeight;

  const TileClassName = css`
    height: 100%;
    width: 100%;
    position: relative;
    top: 0;
    left: 0;
    display: flex;
    background: transparent;
    margin-left: ${singleGapRadio * 100}%;
    padding-top: ${singleGapRadio * 100}%;
    padding-bottom: ${singleGapRadio * 100}%;
    flex-wrap: wrap;
    overflow-y: scroll;
    overflow-x: hidden;
    align-content: flex-start;
    flex: auto;
    row-gap: 16px;
    column-gap: 16px;
    box-sizing: border-box;
    & > div {
      width: ${singleImageRadio * 100}%;
      height: ${heightRadio * 100}%;
      padding: 0.8rem;
      box-sizing: border-box;
      position: relative;
    }
  `;
  return TileClassName;
}
export interface Tile {
  key: string;
  defaultDirection: InitialDirection;
}

const ViewerKey = "viewer";

const tileKey = "scanning";
export const ViewingArea: FC<{}> = ({}) => {
  const [gl, setCanvas] = useWebGL2RenderingContext(GLInit);

  const [cameras, setCameras] = useAtom(TileCamerasAtom);
  const [windowRebuild, setWindowRebuild] = useAtom(ViewWindowRebuildAtom);

  const [tileAreaRef, { width, height }] = useElementSize();
  const images = useAtomValue(ImageDataAtom);
  const selectedTemplate = useAtomValue(CurrentTemplateInfoAtom);
  const templateImageData = useAtomValue(ViewTemplateImageDataAtom);
  const image = useRealtimeImage();

  useEffect(() => {
    console.log("image", image);
  }, [image]);

  const tileImage: { state: ImageState; tile: TileClass } | undefined =
    useMemo(() => {
      const tile = new TileClass(tileKey, "Y");
      const type = "ct";
      if (!image) {
        const i = tempImage("<i2");
        // return undefined;
        return { state: { img: [i.imageMeta, i.data], type }, tile };
      }
      const buffer = new (dataTypeToArray(
        image.HighEnergyImage.ImageMeta.Image.DataType as DataType
      ))(image.HighEnergyImage.ImageData).buffer;
      const meta = parseToImageMeta(image);
      // console.log(meta, buffer);
      return { state: { img: [meta, buffer], type }, tile };
    }, [image]);

  useEffect(() => {
    console.log("tileImage: ", tileImage);
  }, [tileImage]);

  const cameras$ = useMemo(() => {
    return new ReplaySubject<Cameras>();
  }, []);

  useEffect(() => {
    setCameras((cs) => {
      cs = cs.mapWithKey((v, k) => {
        return !windowRebuild[k] || windowRebuild[k]?.thickness === v.thickness
          ? v
          : v.updateThickness(windowRebuild[k]!.thickness);
      });

      return cs;
    });
  }, [windowRebuild]);
  useEffect(() => {
    cameras$.next(cameras);
  }, [cameras]);

  useEffect(() => {
    return () => cameras$.unsubscribe();
  }, []);

  const clear = useCallback(() => {
    if (!gl) return;
    const t = (gl.canvas as HTMLCanvasElement).getBoundingClientRect();
    if (!t) return;
    gl.viewport(0, 0, t.width, t.height);
    gl.scissor(0, 0, t.width, t.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }, [gl]);
  useEffect(() => {
    let f: number | null = null;
    const loop = () => {
      clear();
      if (gl) {
        tileImage?.tile.draw(gl);
        // for (const t of tilesWithImage) {
        //   t.tileClass.draw(gl);
        //   t.tileClass.drawLine(gl);
        // }
      }
      // $.mprImageI2()
      f = requestAnimationFrame(loop);
    };
    f = requestAnimationFrame(loop);
    return () => {
      if (f) {
        cancelAnimationFrame(f);
      }
    };
  }, [gl, tileImage]);

  return (
    <>
      <div
        className={csn(style.mageWorkspace, "layer")}
        data-tile-id={ViewerKey}
        style={{ height: "859px" }}
      >
        <LayeredCanvas setCanvas={setCanvas}>
          <div
            ref={tileAreaRef}
            className={csn("item", Layout(1, width, height, 1))}
          >
            {tileImage ? (
              <div
                key={tileImage.tile.tileKey.concat("_wrapper")}
                className={"overflow-hidden"}
              >
                <tileImage.tile.Tile
                  key={tileImage.tile.tileKey}
                  gl={gl}
                  cameras={cameras}
                  setCameras={setCameras}
                  image={tileImage.state}
                ></tileImage.tile.Tile>
              </div>
            ) : (
              <></>
            )}
          </div>
        </LayeredCanvas>
      </div>
    </>
  );
};
