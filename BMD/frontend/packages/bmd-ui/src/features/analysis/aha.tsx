import { FC } from "react"
import style from "@styles/features/analysis/aha.module.scss"
import csn from "classnames"
import { Slider, Timeline } from "antd"

// aha
export const AHA: FC<{}> = () => {
  const arm = {
    value: 0,
    label: "左侧",
  }
  const hipJoint = [
    { label: "比较均值", value: 33 },
    { label: "左", value: 33 },
    { label: "右", value: 33 },
  ]
  const femoralNeck = [
    { label: "左", value: 33 },
    { label: "右", value: 33 },
  ]
  const intensity = [
    { label: "横截面惯性距", value: 33 },
    { label: "股骨颈横截面面积", value: 33 },
    { label: "d1", value: "2mm" },
    { label: "d2", value: "2mm" },
    { label: "d3", value: "2mm" },
    { label: "y", value: "20mm" },
    { label: "α", value: "30deg" },
    { label: "θ", value: "30deg" },
  ]
  const HipGeometry = [
    { label: "颈皮质宽度", value: 0.2 },
    { label: "颈皮质比率", value: 0.2 },
    { label: "距骨皮质宽度", value: "2mm" },
    { label: "距骨皮质比率", value: "30%" },
    { label: "股骨干皮质宽度", value: "2mm" },
    { label: "股骨干皮质比率", value: "20%" },
    { label: "股骨干与颈之间角度", value: "30deg" },
    { label: "股骨颈最小宽度", value: "30mm" },
  ]
  return (
    <div className={style.main}>
      <div className={style.compare}>
        <div className={csn(style.group, "flex a-center j-center")}>
          {[-30, -20, -10, 0, 10, 20, 30].map((v, i) => {
            let min = v
            let max = v + 10
            let isExited = false
            if ((arm.value < max && arm.value > min) || v === arm.value) {
              // isExited = true
            } else {
              isExited = false
            }
            let position = (arm.value > v ? arm.value - v : arm.value) * 10
            if (arm.value === v) position = 0
            return (
              <div className={style.item} key={i}>
                <div className={style.desc}>{v !== 0 ? v : "均值"}</div>
                {isExited ? (
                  <div
                    className={style.arm}
                    style={{
                      left: position + "%",
                    }}
                  >
                    <div className={style.label}>
                      {arm.label + " = " + arm.value}
                    </div>
                  </div>
                ) : (
                  ""
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div className={style.shaftLength}>
        <div className={csn(style.group, "flex a-center")}>
          <div className={style.itemBox}>
            <div className={style.title}>髋关节中轴长（mm）</div>
            <div className={csn(style.subItem, "flex a-center")}>
              {hipJoint.map((v, i) => {
                return (
                  <div className={style.item} key={i}>
                    <div className={style.label}>{v.label}</div>
                    <div className={style.desc}>{v.value}</div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className={style.itemBox}>
            <div className={style.title}>股骨颈角度（°）</div>
            <div className={csn(style.subItem, "flex a-center")}>
              {femoralNeck.map((v, i) => {
                return (
                  <div className={style.item} key={i}>
                    <div className={style.label}>{v.label}</div>
                    <div className={style.desc}>{v.value}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        <div className={csn(style.group, "flex a-center")}>
          <div className={style.itemBox}>
            <div className={style.title}>强度指数：20</div>
            <div className={csn(style.subItem)}>
              {intensity.map((v, i) => {
                return (
                  <div
                    className={csn(
                      style.item,
                      style.lineItem,
                      "flex a-center j-center",
                    )}
                    key={i}
                  >
                    <div className={style.label}>{v.label}</div>
                    <div className={style.desc}>{v.value}</div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className={csn(style.itemBox, style.marginLeft)}>
            <div className={style.title}>髋几何</div>
            <div className={csn(style.subItem)}>
              {HipGeometry.map((v, i) => {
                return (
                  <div
                    className={csn(
                      style.item,
                      style.lineItem,
                      "flex a-center j-center",
                    )}
                    key={i}
                  >
                    <div className={style.label}>{v.label}</div>
                    <div className={style.desc}>{v.value}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
