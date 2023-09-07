import { FC } from "react"
import style from "@styles/features/analysis/aha.module.scss"
import csn from "classnames"
import { Slider, Timeline } from "antd"

// aha
export const AHA: FC<{}> = () => {
  const arm = {
    value: 6.7,
    label: "左侧",
  }
  return (
    <div className={style.main}>
      <div className={style.compare}>
        <div className={style.title}>髋关节中轴长度比较</div>
        <div className={csn(style.group, "flex a-center j-center")}>
          {[-30, -20, -10, 0, 10, 20, 30].map((v, i) => {
            let min = v
            let max = v + 10
            let isExited = false
            if ((arm.value < max && arm.value > min) || v === arm.value) {
              isExited = true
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
        <div className={style.group}>
          <div className={style.title}>髋关节中轴长</div>
          <div className={csn(style.item, "flex a-center j-between")}>
            <div className={style.label}>比较均值：</div>
            <div className={style.desc}>105.6 mm</div>
          </div>
          <div className={csn(style.item, "flex a-center j-between")}>
            <div className={style.label}>左：</div>
            <div className={style.desc}>107.4 mm</div>
          </div>
        </div>
        <div className={style.group}>
          <div className={style.title}>股骨颈角度（度）</div>
          <div className={csn(style.item, "flex a-center j-between")}>
            <div className={style.label}>左：</div>
            <div className={style.desc}>54</div>
          </div>
        </div>
      </div>
    </div>
  )
}
