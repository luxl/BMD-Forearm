import style from "@styles/features/analysis/bmi.module.scss"
import csn from "classnames"
import { FC, useMemo } from "react"
import ArmIcon from "@assets/icons/analysis/composition-ratio-arm.svg"

export const BMI: FC<{ arm: number }> = ({ arm }) => {
  const left = useMemo(() => {
    let list = [13, 18.5, 25, 30, 35]
    let num = -1
    let min = Math.min(...list)
    let max = Math.max(...list)
    for (let i = 0; i < list.length; i++) {
      let curr = list[i]
      let next = list[i + 1]
      if (curr && curr === arm) {
        num = 25 * i
      }
      if (curr && next && arm > curr && arm < next) {
        num = 25 * i + ((arm - curr) / (next - curr)) * 25
      }
      if (min && max && arm < min && arm > max) {
        num = -1
      }
    }
    return num
  }, [arm])
  return (
    <div className={csn(style.bmi, "bmi")}>
      <div className={style.title}>世界卫生组织BMI分类</div>
      <div className={style.desc}> BMI={arm}（kg/m²）</div>
      <div className={style.group}>
        <div
          className={csn(style.arm, "arm")}
          style={
            left >= 0
              ? { left: "calc(" + left + "% - 5.5px)" }
              : { display: "none" }
          }
        >
          <ArmIcon />
        </div>
        <div className={style.list}>
          {[13, 18.5, 25, 30, 35].map((v, i) => {
            return (
              <div className={style.item} key={i}>
                {v}
              </div>
            )
          })}
        </div>
        <div className={csn(style.colors, "flex a-center colors")}>
          {["#B4EEB4", "#64CD65", "#FFEE8C", "#F36F6E"].map((v, i) => {
            return (
              <div
                className={csn(style.item, "item")}
                key={i}
                style={{ background: v }}
              ></div>
            )
          })}
        </div>
        <div className={style.list}>
          {[33, 47, 64, 77, 90].map((v, i) => {
            return (
              <div className={style.item} key={i}>
                {v}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
