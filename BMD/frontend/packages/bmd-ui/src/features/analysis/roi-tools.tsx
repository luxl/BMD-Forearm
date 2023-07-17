import { FC } from "react"
import style from "@styles/features/analysis/roi-tools.module.scss"
import csn from "classnames"
import { Button, Radio, Slider, message } from "antd"
import DefaultIcon from "@assets/icons/analysis/default.svg"
import MoveIcon from "@assets/icons/analysis/move.svg"
import PointerIcon from "@assets/icons/analysis/pointer.svg"
import BrushIcon from "@assets/icons/analysis/brush.svg"
import SizeIcon from "@assets/icons/analysis/size.svg"
import RoiCrosshairIcon from "@assets/icons/analysis/roi-crosshair.svg"
import RoiRideIcon from "@assets/icons/analysis/roi-ride.svg"
import RoiMoveIcon from "@assets/icons/analysis/roi-move.svg"
import RoiNotAllowedIcon from "@assets/icons/analysis/roi-not-allowed.svg"
import RoiRelodingIcon from "@assets/icons/analysis/roi-reloding.svg"
import RoiTextIcon from "@assets/icons/analysis/roi-text.svg"
import SaveIcon from "@assets/icons/analysis/save.svg"
import ReportIcon from "@assets/icons/analysis/report.svg"
import EndIcon from "@assets/icons/analysis/end.svg"
import RevokeIcon from "@assets/icons/analysis/revoke.svg"
import ReductionIcon from "@assets/icons/analysis/reduction.svg"
import CompleteIcon from "@assets/icons/analysis/complete.svg"
import { useLocation } from "wouter"
import { useAtom } from "jotai"
import { IsDrawRoiAtom } from "@atoms/analysis/analysis-atom"

export const RoiTools: FC<{ studyId: string }> = ({ studyId }) => {
  const [location, setLocation] = useLocation()
  const [isDrawRoi, setDrawRoiStatus] = useAtom(IsDrawRoiAtom)

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={style.left}>
        <div className={csn(style.top, "flex a-center")}>
          <ImageSetting />
          <BonesSetting />
          <InterestSetting />
        </div>
        <div className={csn(style.bottom, "flex a-center j-center")}>
          <Button className={style.btn}>
            <RevokeIcon />
            撤销
          </Button>
          <Button className={style.btn}>
            <ReductionIcon />
            还原
          </Button>
          <Button
            className={style.btn}
            // todo test
            onClick={() => setDrawRoiStatus(!isDrawRoi)}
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
          onClick={() => setLocation("/report/" + studyId)}
        >
          <ReportIcon />
          打印报告
        </Button>
        <Button
          className={style.btn}
          onClick={() => setLocation("/patient-list")}
        >
          <EndIcon />
          结束分析
        </Button>
      </div>
    </div>
  )
}
const ImageSetting = () => {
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
        <Button className={csn(style.btn, style.active)}>
          <DefaultIcon />
        </Button>
        <Button className={style.btn}>
          <MoveIcon />
        </Button>
        <Button className={csn(style.btn, style.outline)}>
          <PointerIcon />
        </Button>
      </div>
      <Button className={style.settings}>高级设置</Button>
    </div>
  )
}

const BonesSetting = () => {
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
            options={[
              { label: "骨骼", value: "1" },
              { label: "组织", value: "2" },
              { label: "异物", value: "3" },
              { label: "异物", value: "4" },
              { label: "空气", value: "5" },
              { label: "中性样本", value: "6" },
            ]}
          />
        </div>
        <div className={style.brushItem}>
          <div className={style.title}>笔刷大小</div>
          <Slider
            className={style.slider}
            marks={{ 0: "小", 50: "中", 100: "大" }}
            step={null}
            defaultValue={37}
          />
          <Button className={style.btn}>默认值</Button>
        </div>
      </div>
    </div>
  )
}

const InterestSetting = () => {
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
      <Button className={style.roi}>复制随访ROI</Button>
    </div>
  )
}
