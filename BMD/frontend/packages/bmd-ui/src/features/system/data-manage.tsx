import { studyApiClient } from "@api/study-api"
import { IsMobileDevice } from "@features/report/preview"
import style from "@styles/features/system/data-manage.module.scss"
import { Button, DatePicker, message } from "antd"
import { RangePickerProps } from "antd/es/date-picker"
import csn from "classnames"
import dayjs from "dayjs"
import { DateTime } from "luxon"
import { FC, useState } from "react"

const { RangePicker } = DatePicker

export const DataManage: FC<{}> = () => {
  const [data, setData] = useState<string[]>([])
  const [exportLoading, setExportLoading] = useState(false)

  const onExport = async () => {
    if (IsMobileDevice())
      return message.warning({
        key: "print",
        content: "移动端不支持导出功能",
      })
    if (data[0] && data[1]) {
      setExportLoading(true)
      let start = data[0].toString() + " 00:00:00"
      let end = data[1].toString() + " 23:59:59"
      const startDate = DateTime.fromFormat(start, "yyyy-MM-dd HH:mm:ss")
      const endDate = DateTime.fromFormat(end, "yyyy-MM-dd HH:mm:ss")
      message.loading({ key: "export", content: "导出中", duration: 0 })
      // 因为导出过程比较耗时，先弹出对话框
      await window
        .showSaveFilePicker({
          suggestedName:
            "patient-export " +
            data[0].toString() +
            "-" +
            data[1].toString() +
            ".xlsx",
          startIn: "downloads",
          types: [
            {
              description: "study dicom file",
              accept: {
                "application/file": [".xlsx"],
              },
            },
          ],
          excludeAcceptAllOption: true,
        })
        .then((fileHandles: any) => {
          studyApiClient
            .exportExcel(
              {
                start: startDate,
                end: endDate,
              },
              { responseType: "arraybuffer" },
            )
            .then(async (b) => {
              if (b.byteLength == 0) {
                setExportLoading(false)
                return message.error({
                  key: "export",
                  content: "文件大小为空，请重试",
                })
              }
              const writable = await fileHandles.createWritable()
              await writable.write(b)
              await writable.close()
              setExportLoading(false)
              message.success({ key: "export", content: "文件导出成功" })
              setData([])
            })
            .catch((err) => {
              setExportLoading(false)
              message.error({
                key: "export",
                content: "文件导出失败，请重新尝试",
              })
            })
          setExportLoading(false)
        })
        .catch(() => {
          setExportLoading(false)
          message.warning({ key: "export", content: "文件导出已取消" })
        })
    }
  }

  const disabledDate: RangePickerProps["disabledDate"] = (current) => {
    return current && current > dayjs().endOf("day")
  }

  return (
    <div className={csn(style.main, "flex column")}>
      <div className={style.group}>
        <div className={style.theme}>数据导出</div>
        <div className={style.list}>
          <div className={style.title}>选择时间：</div>
          <RangePicker
            format={["YYYY-MM-DD", "YYYY/MM/DD", "YYYYMMDD"]}
            value={data[0] && data[1] ? [dayjs(data[0]), dayjs(data[1])] : null}
            onChange={(_: any, dateStrings: string[]) => {
              setData(dateStrings)
            }}
            disabledDate={disabledDate}
            maxDate={dayjs()}
          />
          <Button
            type="primary"
            onClick={onExport}
            loading={exportLoading}
            disabled={data[0] && data[1] ? false : true}
          >
            导出
          </Button>
        </div>
      </div>
    </div>
  )
}
