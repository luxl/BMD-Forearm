import { FC, useEffect, useMemo, useState } from "react"
import csn from "classnames"
import style from "@styles/features/analysis/water-model.module.scss"
import {
  CurrentAnalysisScanIdAtom,
  RoiAtom,
} from "@atoms/analysis/analysis-atom"
import { useAtom, useAtomValue } from "jotai"
import { D, O, pipe } from "@mobily/ts-belt"
import { match } from "ts-pattern"
import { ImageRoi, WaterModelRoi } from "@schema/analysis/analysis-roi-schema"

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
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const [allRoi] = useAtom(RoiAtom)

  const spineHeight = useMemo(
    () =>
      pipe(
        allRoi,
        D.get(currentScanId),
        O.fromNullable,
        O.flatMap((s) => {
          return match<ImageRoi>(s.ImageRoi)
            .with({ Kind: "water-model-roi" }, (vv) => {
              return vv.SpineHeight
            })
            .otherwise(() => null)
        }),
        O.toNullable,
      ),
    [allRoi, currentScanId],
  )

  useEffect(() => {
    const lists = [...defaultList]
    if (lists[1]) lists[1].label = spineHeight?.L1 ? spineHeight.L1 : 0
    if (lists[2]) lists[2].label = spineHeight?.L2 ? spineHeight.L2 : 0
    if (lists[3]) lists[3].label = spineHeight?.L3 ? spineHeight.L3 : 0
    if (lists[4]) lists[4].label = spineHeight?.L4 ? spineHeight.L4 : 0
    setList([...lists])
  }, [spineHeight])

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
                {"L" + i + "：" + Math.floor(v.label * 1000) / 1000 + "cm"}
              </div>
              <div className={style.bottom}></div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
