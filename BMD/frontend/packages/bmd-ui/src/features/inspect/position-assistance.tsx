import LeftFemurImg from "@assets/imgs/inspect/sketch-map/LeftFemur.jpg";
import OrthostaticSpineImg from "@assets/imgs/inspect/sketch-map/OrthostaticSpine.jpg";
import {
  CurrentScanIdAtom,
  ProtocolDetailsAtom,
  ScanStatusAtom,
  SelectedScanIdAtom,
} from "@atoms/study/protocol-scan-atom";
import { ViewingArea } from "@features/image/imageViewing";
import { A, ADR } from "@mobily/ts-belt";
import style from "@styles/features/inspect/position-assistance.module.scss";
import { Empty, message } from "antd";
import csn from "classnames";
import { useAtomValue } from "jotai";
import { FC, useEffect, useMemo, useState } from "react";
import { useRealtimeImage } from "src/signalr/realtime-image-hook";
import { P, match } from "ts-pattern";

type ScanQueueItem = {
  scanId: string;
  type: string;
};

export const PositionAssistance: FC<{}> = () => {
  const scanStatus = useAtomValue(ScanStatusAtom);
  const currentScanId = useAtomValue(CurrentScanIdAtom);
  const protocolDetails = useAtomValue(ProtocolDetailsAtom);
  const selectedScanId = useAtomValue(SelectedScanIdAtom);

  const scanItems = useMemo(() => {
    return match(protocolDetails)
      .with(ADR.CompleteOk(P.select()), (p) => {
        return p.scans.map((s) => ({
          scanId: s.scan.id,
          type: s.scan.scanType,
        }));
      })
      .with(ADR.CompleteError(P.select()), (e) => {
        message.error("获取扫描信息失败");
        return A.makeEmpty<ScanQueueItem>();
      })
      .otherwise(() => A.makeEmpty<ScanQueueItem>());
  }, [protocolDetails]);

  return (
    <>
      {scanItems.map((v, i) => {
        if (!scanItems) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />;
        const isLocating = match([scanStatus[v.scanId]])
          .with(["locating"], () => {
            return true;
          })
          .otherwise(() => false);
        return (
          <div key={i} className={v.scanId === selectedScanId ? "" : "hidden"}>
            <PositionAssistanceItem isLocating={isLocating} type={v.type} />
          </div>
        );
      })}
    </>
  );
};
const PositionAssistanceItem: FC<{
  isLocating: boolean;
  type: string | null;
}> = ({ isLocating, type }) => {
  const [tabKey, setTabKey] = useState<"image" | "sketchMap">("sketchMap");

  const image = useRealtimeImage();

  useEffect(() => {
    console.log("image", image);
  }, [image]);

  useEffect(() => {
    match(isLocating)
      .with(false, () => setTabKey("image"))
      .otherwise(() => setTabKey("sketchMap"));
  }, [isLocating]);

  const view = useMemo(() => {
    return <ViewingArea />;
  }, []);
  return (
    <div className={style.main}>
      <div className={style.theme}>{isLocating ? "定位辅助" : "当前影像"}</div>
      <div className={csn(style.tabs)}>
        <div className={csn(style.title, "flex a-center")}>
          <div
            className={csn(
              style.tab,
              tabKey === "sketchMap" ? style.active : ""
            )}
            onClick={() => setTabKey("sketchMap")}
          >
            示意图
          </div>
          <div
            className={csn(style.tab, tabKey === "image" ? style.active : "")}
            onClick={() => setTabKey("image")}
          >
            图像
          </div>
        </div>
        <div className={style.img}>
          {/* {tabKey === "sketchMap" ? <SketchMap type={type} /> : <Image />} */}
          {tabKey === "sketchMap" ? <SketchMap type={type} /> : view }
        </div>
      </div>
    </div>
  );
};

const SketchMap: FC<{ type: string | null }> = ({ type }) => {
  return (
    <div className={style.sketchMap}>
      {match(type)
        .with("OrthostaticSpine", () => <img src={OrthostaticSpineImg} />)
        .with("LeftFemur", () => <img src={LeftFemurImg} />)
        .otherwise(() => (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ))}
    </div>
  );
};
const Image: FC<{}> = () => {
  return <div className={style.image}>图像</div>;
};
