import { FC, useMemo, useState, useEffect } from "react"
import style from "@styles/features/analysis/params.module.scss"
import csn from "classnames"
import { ScanItem } from "@schema/protocol/scan-schema"
import { DateTime } from "luxon"
import { Select } from "antd"
import { F, O, pipe } from "@mobily/ts-belt"
import { operatorApiClient } from "@api/operator-api"
import { OperatorItem } from "@schema/operator/operator-schema"
import { useAtomValue } from "jotai"
import { OperatorAtom } from "@atoms/user-atom"

export const Params: FC<{ scan: ScanItem }> = ({ scan }) => {
  const [dateTime, setDateTime] = useState(DateTime.now())
  const [operatorList, setOperatorList] = useState<OperatorItem[]>([])
  const [operatorId, setOperatorId] = useState("")
  const operator = useAtomValue(OperatorAtom)

  useEffect(() => {
    operator?.id && setOperatorId(operator.id)
  }, [operator])

  useEffect(() => {
    const timer = setInterval(() => {
      setDateTime(DateTime.now())
    }, 1000)
    return () => {
      clearInterval(timer)
    }
  }, [dateTime])

  const getThickness = () => {
    return 19.0
  }
  const getTissueFat = () => {
    return 19.0
  }

  const measurementParameters: {
    label: string
    value: string | null
  }[] = useMemo(() => {
    return [
      {
        label: "测量时间",
        value:
          scan && scan.process && scan.process.endTime
            ? DateTime.fromISO(scan.process.endTime.toString()).toFormat(
                "yyyy-LL-dd",
              )
            : "-",
      },
      {
        label: "部位",
        value: scan?.name || "",
      },
      {
        label: "模式",
        value: scan?.scanMode
          ? scan.scanMode.name === "Fat"
            ? "厚"
            : scan.scanMode.name === "Thin"
            ? "薄"
            : "标准"
          : "标准",
      },
      {
        label: "宽度",
        value: scan?.scanWidthMm / 10 + "（cm）",
      },
      {
        label: "长度",
        value: scan?.scanLengthMm / 10 + "（cm）",
      },
    ]
  }, [scan])

  const analysisParameters: {
    label: string
    value: string
  }[] = useMemo(() => {
    return [
      {
        label: "分析日期",
        value: dateTime.toFormat("yyyy-LL-dd HH:mm:ss "),
      },
      {
        label: "分析医师",
        value: "小王",
      },
      {
        label: "组织厚度（平均）",
        value: getThickness() + "（cm）",
      },
      {
        label: "组织%脂肪",
        value: getTissueFat() + "（cm）",
      },
    ]
  }, [scan, dateTime])

  useEffect(() => {
    const getOperatorList = async () => {
      return await operatorApiClient.getOperatorList()
    }
    getOperatorList()
      .then(setOperatorList)
      .catch((err) => {
        console.log(err)
      })
  }, [])
  const operatorListOptions = useMemo(() => {
    return pipe(
      operatorList,
      O.fromNullable,
      O.map((s) => s.map((v) => ({ value: v.id, label: v.name + "" }))),
      O.getWithDefault([] as { value: string; label: string }[]),
      F.toMutable,
    )
  }, [operatorList])

  return (
    <div className={style.main}>
      <div className={style.theme}>参数详情</div>
      <div className={style.params}>
        <div className={style.group}>
          <div className={style.title}>测量参数</div>
          <div className={style.list}>
            {measurementParameters.map((v, i) => {
              return (
                <div className={csn(style.item, "flex a-center")} key={i}>
                  <div className={style.name}>{v.label}</div>
                  <div className={style.desc}>{v.value}</div>
                </div>
              )
            })}
          </div>
        </div>
        <div className={style.group}>
          <div className={style.title}>分析参数</div>
          <div className={style.list}>
            {analysisParameters.map((v, i) => {
              if (v.label === "分析医师") {
                return (
                  <div className={csn(style.item, "flex a-center")} key={i}>
                    <div className={style.name}>分析医师</div>
                    <div className={style.desc}>
                      <Select
                        placeholder="请选择医生"
                        value={operatorId}
                        style={{ width: 120 }}
                        onChange={(e) => setOperatorId(e)}
                        options={operatorListOptions}
                      />
                    </div>
                  </div>
                )
              }
              return (
                <div className={csn(style.item, "flex a-center")} key={i}>
                  <div className={style.name}>{v.label}</div>
                  <div className={style.desc}>{v.value}</div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
