import {
  AddReportTemplateAtom,
  AddSettingTemplateAtom,
} from "@atoms/system/system-atom"
import style from "@styles/features/system/report-mode.module.scss"
import { Table } from "antd"
import { ColumnsType } from "antd/es/table"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { FC } from "react"
import { match } from "ts-pattern"

export const ReportModeHasTZ: FC<{}> = () => {
  const newReportTemplate = useAtomValue(AddReportTemplateAtom)
  const neSettingTemplate = useAtomValue(AddSettingTemplateAtom)

  return (
    <div className={style.hasTz}>
      <div className={style.theme}>检测结果：</div>
      <div className={csn(style.list, "flex a-center wrap")}>
        {neSettingTemplate?.templateScans?.map((v) => {
          return (
            <div className={csn(style.item, "flex")} key={v.index}>
              <div className={newReportTemplate?.images ? style.img : "hidden"}>
                影像
              </div>
              <div
                className={csn(
                  match(v.scan)
                    .with(
                      "LeftHand",
                      "RightHand",
                      "LeftOrthopedicKnee",
                      "RightOrthopedicKnee",
                      "LeftOrthopedicHip",
                      "RightOrthopedicHip",
                      "LateralSpine",
                      () => true,
                    )
                    .otherwise(() => false)
                    ? "hidden"
                    : style.echarts,
                  newReportTemplate.echarts ? "" : "hidden",
                )}
              >
                图表
              </div>
              <div className={style.table}>结果表</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
