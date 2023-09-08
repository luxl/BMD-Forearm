import BrushIcon from "@assets/icons/analysis/brush.svg"
import CompleteIcon from "@assets/icons/analysis/complete.svg"
import DefaultIcon from "@assets/icons/analysis/default.svg"
import EndIcon from "@assets/icons/analysis/end.svg"
import MoveIcon from "@assets/icons/analysis/move.svg"
import PointerIcon from "@assets/icons/analysis/pointer.svg"
import ReductionIcon from "@assets/icons/analysis/reduction.svg"
import ReportIcon from "@assets/icons/analysis/report.svg"
import RevokeIcon from "@assets/icons/analysis/revoke.svg"
import RoiCrosshairIcon from "@assets/icons/analysis/roi-crosshair.svg"
import RoiMoveIcon from "@assets/icons/analysis/roi-move.svg"
import RoiNotAllowedIcon from "@assets/icons/analysis/roi-not-allowed.svg"
import RoiRelodingIcon from "@assets/icons/analysis/roi-reloding.svg"
import RoiRideIcon from "@assets/icons/analysis/roi-ride.svg"
import RoiTextIcon from "@assets/icons/analysis/roi-text.svg"
import SaveIcon from "@assets/icons/analysis/save.svg"
import SizeIcon from "@assets/icons/analysis/size.svg"
import * as uuid from "uuid"
import {
  BrushSizeAtom,
  CurrentAnalysisScanIdAtom,
  CurrentAnalysisScanTypeAtom,
  CurrentAysStateAtom,
  CurrentMaskAtom,
  CurrentMouseEmpowermentAtom,
  CurrentRoiAtom,
  IsDrawRoiAtom,
  MaskAtom,
  ResultAtom,
  RoiAtom,
  ScanAnalysisResultAtom,
  UndoRedoAtom,
} from "@atoms/analysis/analysis-atom"
import {
  MouseEmpowerment,
  mouseEmpowermentOnBrushMap,
} from "@features/image/empowerment/empowerment"
import style from "@styles/features/analysis/roi-tools.module.scss"
import { Button, message, Radio, Slider } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { FC, useMemo } from "react"
import { useLocation } from "wouter"
import { D, O, pipe } from "@mobily/ts-belt"
import { match } from "ts-pattern"
import { analysisApiClient } from "@api/analysis-api.ts"
import { CurrentScanIdAtom } from "@atoms/study/protocol-scan-atom.ts"

export const RoiTools: FC<{ studyId: string; patientId: string }> = ({
  studyId,
  patientId,
}) => {
  const [location, setLocation] = useLocation()
  const [mouseEmpowerment, setMouseEmpowerment] = useAtom(
    CurrentMouseEmpowermentAtom,
  )
  const [brushSize, setBrushSize] = useAtom(BrushSizeAtom)
  const [undoRedoState, setUndoRedoState] = useAtom(UndoRedoAtom)

  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const currentRoi = useAtomValue(CurrentRoiAtom)
  const currentMask = useAtomValue(CurrentMaskAtom)

  const currentAysState = useAtomValue(CurrentAysStateAtom)
  const [currentScanType, setCurrentScanType] = useAtom(
    CurrentAnalysisScanTypeAtom,
  )

  const submitRoi = () => {
    const setRoi = async () => {
      return await analysisApiClient.calcImageRoiAndMask(
        {
          ImageRoi: pipe(
            currentRoi,
            O.flatMap((s) => O.fromNullable(s.ImageRoi)),
            O.toNullable,
          ),
        },
        {
          params: {
            patientId: patientId,
            studyId: studyId,
            analysisId: pipe(
              currentAysState,
              O.map((s) => s.AnalysisId),
              O.getWithDefault(uuid.NIL),
            ),
            scanId: currentScanId,
            scanType: currentScanType,
          },
        },
      )
    }
    setRoi().catch((err) => console.log(err.message))
  }
  const submitParam = () => {
    const setParam = async () => {
      return await analysisApiClient.calcBmdParams(
        {
          ImageRoi: pipe(
            currentRoi,
            O.flatMap((s) => O.fromNullable(s.ImageRoi)),
            O.toNullable,
          ),
          ImageMask: pipe(
            currentMask,
            O.flatMap((s) => O.fromNullable(s.ImageMask)),
            O.toNullable,
          ),
        },
        {
          params: {
            patientId,
            studyId,
            analysisId: pipe(
              currentAysState,
              O.map((s) => s.AnalysisId),
              O.getWithDefault(uuid.NIL),
            ),
            scanId: currentScanId,
            scanType: currentScanType,
          },
        },
      )
    }
    setParam()
      .then(() => {
        message.destroy("renal-analyzing")
        message.success("提交分析成功")
      })
      .catch((err) => {
        message.destroy("renal-analyzing")
        message.error("提交分析失败")
        console.log(err)
      })
  }

  const finishedDisabled = pipe(
    currentAysState,
    O.map((s) =>
      match<string, boolean>(s.Kind)
        .with(
          "full-ays-ok",
          "full-ays-fail",
          "roi-ays-ok",
          "roi-ays-fail",
          "params-ays-ok",
          "params-ays-fail",
          () => false,
        )
        .otherwise(() => true),
    ),
    O.map((s) => s),
    O.getWithDefault(true),
  )

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={style.left}>
        <div className={csn(style.top, "flex a-center")}>
          <ImageSetting
            mouseEmpowerment={mouseEmpowerment}
            setMouseEmpowerment={setMouseEmpowerment}
          />
          <BonesSetting
            setMouseEmpowerment={setMouseEmpowerment}
            brushSize={brushSize}
            setBrushSize={setBrushSize}
          />
          <InterestSetting setMouseEmpowerment={setMouseEmpowerment} />
        </div>
        <div className={csn(style.bottom, "flex a-center j-center")}>
          <Button
            className={style.btn}
            disabled={mouseEmpowerment === "default"}
            onClick={(e) => {
              console.log("undo")
              setUndoRedoState((x) => ({
                state: "undo",
                version: x.version + 1,
              }))
            }}
          >
            <RevokeIcon />
            撤销
          </Button>
          <Button
            disabled={mouseEmpowerment === "default"}
            className={style.btn}
            onClick={(e) => {
              setUndoRedoState((x) => ({
                state: "redo",
                version: x.version + 1,
              }))
            }}
          >
            <ReductionIcon />
            还原
          </Button>
          <Button
            className={style.btn}
            disabled={finishedDisabled}
            onClick={() => {
              //todo: when roi or mask is changed, submit roi; or submit param only
              submitParam()
              // setClickFinished(true)
            }}
          >
            <CompleteIcon />
            完成
          </Button>
        </div>
      </div>
      <div className={csn(style.right, "flex a-center column j-center")}>
        <Button
          className={style.btn}
          onClick={() => {
            // message.success("保存成功")
          }}
        >
          <SaveIcon />
          保存结果
        </Button>
        <Button
          className={style.btn}
          onClick={() => {
            setLocation("/report/" + studyId)
          }}
        >
          <ReportIcon />
          打印报告
        </Button>
        <Button
          className={style.btn}
          onClick={() => {
            setLocation("/patient-list")
          }}
        >
          <EndIcon />
          结束分析
        </Button>
      </div>
    </div>
  )
}
const ImageSetting = ({
  mouseEmpowerment,
  setMouseEmpowerment,
}: {
  mouseEmpowerment: MouseEmpowerment
  setMouseEmpowerment: (u: (a: MouseEmpowerment) => MouseEmpowerment) => void
}) => {
  const [isDrawRoi, setDrawRoi] = useAtom(IsDrawRoiAtom)
  return (
    <div
      className={csn(
        style.image,
        style.topItem,
        "flex column a-center j-between",
      )}
    >
      <div className={style.theme}>图像查看调整</div>
      <div className={csn(style.btns, "flex a-center")}>
        <Button
          className={csn(
            style.btn,
            mouseEmpowerment === "pointer" ? style.active : "",
          )}
          onClick={(e) => setMouseEmpowerment((_) => "pointer")}
        >
          <DefaultIcon />
        </Button>
        <Button
          className={csn(
            style.btn,
            style.outline,
            mouseEmpowerment === "move" ? style.active : "",
          )}
          onClick={(e) => setMouseEmpowerment((_) => "move")}
        >
          <PointerIcon />
        </Button>
        <Button
          className={csn(
            style.btn,
            mouseEmpowerment === "scale" ? style.active : "",
          )}
          onClick={(e) => setMouseEmpowerment((_) => "scale")}
        >
          <MoveIcon />
        </Button>
      </div>
      <Button className={style.settings} onClick={() => setDrawRoi(!isDrawRoi)}>
        高级设置
      </Button>
    </div>
  )
}

const BonesSetting = ({
  setMouseEmpowerment,
  setBrushSize,
  brushSize,
}: {
  setMouseEmpowerment: (u: (a: MouseEmpowerment) => MouseEmpowerment) => void
  setBrushSize: (u: (a: number) => number) => void
  brushSize: number
}) => {
  return (
    <div
      className={csn(
        style.bones,
        style.topItem,
        "flex column a-center j-between",
      )}
    >
      <div className={style.theme}>骨骼区域调整</div>
      <div className={csn(style.btns, "flex a-center")}>
        <Button className={csn(style.btn, style.outline, style.active)}>
          <BrushIcon />
        </Button>
        <Button className={style.btn}>
          <SizeIcon />
        </Button>
      </div>
      <div className={csn(style.brush, "flex a-center")}>
        <div className={style.brushItem}>
          <div className={style.title}>笔刷类型</div>
          <Radio.Group
            className={style.radio}
            onChange={(e) => {
              console.log(e.target.value)
              setMouseEmpowerment((x) => e.target.value)
            }}
            options={Object.keys(mouseEmpowermentOnBrushMap).map((k) => ({
              label: k,
              value: mouseEmpowermentOnBrushMap[k]!.type,
            }))}
            // options={[
            //   { label: "骨骼", value: "1" },
            //   { label: "组织", value: "2" },
            //   { label: "异物", value: "3" },
            //   { label: "异物", value: "4" },
            //   { label: "空气", value: "5" },
            //   { label: "中性样本", value: "6" },
            // ]}
          />
        </div>
        <div className={style.brushItem}>
          <div className={style.title}>笔刷大小</div>
          <Slider
            className={style.slider}
            marks={{ 1: "小", 50: "中", 100: "大" }}
            min={1}
            max={100}
            step={1}
            defaultValue={37}
            value={brushSize * 2 - 1}
            onChange={(x) => {
              setBrushSize((b) => (x + 1) * 0.5)
            }}
          />
          <Button className={style.btn}>默认值</Button>
        </div>
      </div>
    </div>
  )
}

const InterestSetting = ({
  setMouseEmpowerment,
}: {
  setMouseEmpowerment: (u: (a: MouseEmpowerment) => MouseEmpowerment) => void
}) => {
  return (
    <div
      className={csn(
        style.interest,
        style.topItem,
        "flex a-center column j-between",
      )}
    >
      <div className={style.theme}>感兴趣区调整</div>
      <div className={csn(style.btns, "flex a-center wrap j-between")}>
        <Button className={csn(style.btn, style.active)}>
          <RoiCrosshairIcon />
        </Button>
        <Button className={style.btn}>
          <RoiRideIcon />
        </Button>
        <Button className={style.btn}>
          <RoiMoveIcon />
        </Button>
        <Button className={csn(style.btn, style.btnHiddenBottom)}>
          <RoiRelodingIcon />
        </Button>
        <Button className={csn(style.btn, style.btnHiddenBottom)}>
          <RoiNotAllowedIcon />
        </Button>
        <Button className={csn(style.btn, style.btnHiddenBottom)}>
          <RoiTextIcon />
        </Button>
      </div>
      <Button
        className={style.roi}
        onClick={(e) => {
          setMouseEmpowerment((x) => "copy")
        }}
      >
        复制随访ROI
      </Button>
    </div>
  )
}
