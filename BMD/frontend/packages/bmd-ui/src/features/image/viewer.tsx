import { FC, useCallback, useEffect, useMemo } from "react";
import csn from "classnames";
import style from "@styles/features/image-viewer/image-viewer.module.scss";
import { useElementSize } from "usehooks-ts";
import { useAtom } from "jotai/react";
import {
  InitialDirection,
  ViewWindowRebuildAtom,
} from "@atoms/viewing/view-template-atoms";
import { ReplaySubject } from "rxjs";
import { ImageState, TileClass } from "./tile";
import { mat4 } from "gl-matrix";
import { tempImage } from "./utils";
import { css } from "emotion";
import {
  CameraRecord,
  CameraRecordAtom,
} from "@atoms/study/protocol-scan-atom";
import { useWebGL2RenderingContext } from "./rxhook";
import { LayeredCanvas } from "./LayeredCanvas";

const GLInit = (gl: WebGL2RenderingContext) => {
  gl.enable(gl.SCISSOR_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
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
  // const singleImageRadio = imagesRadio / xCounts;
  const singleImageRadio = 1 / xCounts;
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
const tileId = "scanning";

export const Viewer: FC<{
  tileId: string;
  image: ImageState | undefined;
  tileAffine: mat4;
}> = ({ tileId = "scanning", image, tileAffine }) => {
  const [gl, setCanvas] = useWebGL2RenderingContext(GLInit);

  // const [cameras, setCameras] = useAtom(TileCamerasAtom);

  const [cameras, setCameras] = useAtom(CameraRecordAtom);
  const [windowRebuild, setWindowRebuild] = useAtom(ViewWindowRebuildAtom);

  const [tileAreaRef, { width, height }] = useElementSize();

  const tileImage: { state: ImageState; tile: TileClass } | undefined =
    useMemo(() => {
      const tile = new TileClass(tileId, "Y");
      const modality = "ct";
      if (!image) {
        const i = tempImage("<i2");
        return {
          state: { meta: i.imageMeta, buffer: i.data.buffer, modality },
          tile,
        };
      }
      return { state: image, tile };
    }, [image]);

  useEffect(() => {
    console.log("tileImage: ", tileImage);
  }, [tileImage]);

  const cameras$ = useMemo(() => {
    return new ReplaySubject<CameraRecord>();
  }, []);

  useEffect(() => {
    setCameras((cs) => {
      let x = cs;
      Object.keys(cs).forEach((k) => {
        const c = cs[k]!;

        const n =
          !windowRebuild[k] || windowRebuild[k]?.thickness === c.thickness
            ? c
            : c?.updateThickness(windowRebuild[k]!.thickness);
        x = { ...cs, [k]: n };
      });
      return x;
    });
    // setCameras((cs) => {
    //   cs = cs.mapWithKey((v, k) => {
    //     return !windowRebuild[k] || windowRebuild[k]?.thickness === v.thickness
    //       ? v
    //       : v.updateThickness(windowRebuild[k]!.thickness);
    //   });

    //   return cs;
    // });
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
        style={{ height: "859px", width: "942px" }}
      >
        <LayeredCanvas setCanvas={setCanvas}>
          <div
            ref={tileAreaRef}
            className={csn("item", Layout(1, width, height, 1))}
          >
            {tileImage ? (
              <div
                key={tileImage.tile.tileId.concat("_wrapper")}
                className={"overflow-hidden"}
              >
                <tileImage.tile.Tile
                  key={tileImage.tile.tileId}
                  gl={gl}
                  image={tileImage.state}
                  tileAffine={tileAffine}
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
