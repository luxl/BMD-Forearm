import { FC, useState } from "react"
import csn from "classnames"
import style from "@styles/features/analysis/water-model.module.scss"

interface Date {
  label: number
  color: string
}
const defaultList: Date[] = [
  {
    label: 0,
    color: "transparent",
  },
  {
    label: 2.47,
    color: "#D9E1FF",
  },
  {
    label: 2.99,
    color: "#B5C7FF",
  },
  {
    label: 3.52,
    color: "#366EF4",
  },
  {
    label: 3.99,
    color: "#003CAB",
  },
  {
    label: 0,
    color: "transparent",
  },
]
export const WaterModel: FC<{}> = () => {
  const [list, setList] = useState<Date[]>(defaultList)

  return (
    <div className={style.main}>
      <div className={style.spin}>
        {list.map((v, i) => {
          return (
            <div
              className={style.item}
              key={i}
              style={{
                height: (6.5 * v.label) / 2.47 + "rem",
              }}
            >
              <div className={style.bone}></div>
              <div
                className={style.desc}
                style={{
                  background: v.color,
                  width: (12.7 * v.label) / 2.47 + "rem",
                }}
              >
                {"L" + i + "：" + v.label + "cm"}
              </div>
              <div className={style.bottom}></div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
