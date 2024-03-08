import style from "@styles/features/analysis/bmi.module.scss"
import csn from "classnames"
import { FC, useMemo } from "react"
import ArmIcon from "@assets/icons/analysis/composition-ratio-arm.svg"

export const BMI: FC<{
  arm: number
  type?: "normal" | "fine"
}> = ({ arm, type }) => {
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
          {type === "fine" ? (
            <ArmIconFine height={50} width={25} />
          ) : (
            <ArmIcons height={24} width={11} />
          )}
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

const ArmIcons = ({ height = 24, width = 11 }) => {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 11 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M4.52297 3.09094L1.56066 6.05324L0.500003 4.99258L4.74264 0.749944C5.03554 0.45705 5.51041 0.45705 5.8033 0.749944L10.0459 4.99258L8.98528 6.05324L6.02297 3.09093L6.02299 14.0082L6.02298 20.6828L8.98528 17.7205L10.0459 18.7812L5.8033 23.0238C5.51041 23.3167 5.03554 23.3167 4.74264 23.0238L0.5 18.7812L1.56066 17.7205L4.52297 20.6828L4.523 14.0082L4.52297 3.09094Z"
        fill="black"
        fill-opacity="0.9"
      />
    </svg>
  )
}
const ArmIconFine = ({ height = 24, width = 20 }) => {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 6 39"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M3 0L0.113249 5H5.88675L3 0ZM3 39L5.88675 34H0.113249L3 39ZM2.5 4.5V34.5H3.5V4.5H2.5Z"
        fill="black"
        fill-opacity="0.9"
      />
    </svg>
  )
}
