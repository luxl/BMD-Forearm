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

export const ReportModeNotTZ: FC<{}> = () => {
  const newReportTemplate = useAtomValue(AddReportTemplateAtom)
  const neSettingTemplate = useAtomValue(AddSettingTemplateAtom)
  return (
    <div className={style.notTz}>
      <div className={style.theme}>检测结果：</div>
      <div
        className={csn(
          style.list,
          "flex a-center wrap",
          newReportTemplate.images ? "" : "hidden",
        )}
      >
        {neSettingTemplate?.templateScans?.map((v) => {
          return (
            <div className={style.item} key={v.index}>
              影像
            </div>
          )
        })}
      </div>
      <div
        className={csn(
          style.tableList,
          neSettingTemplate?.templateScans &&
            neSettingTemplate?.templateScans.length === 1
            ? style.noneItem
            : "",
        )}
      >
        {neSettingTemplate?.templateScans?.map((v) => {
          return (
            <div className={csn(style.tableItem)} key={v.index}>
              <div className={style.table}>结果表</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
