import {
  AnalysisResultAtom,
  CurrentAnalysisScanIdAtom,
  ScanAnalysisResultAtom,
} from "@atoms/analysis/analysis-atom"
import { OperatorAtom, OperatorListAtom } from "@atoms/user-atom"
import { F, O, S, pipe, D } from "@mobily/ts-belt"
import { ScanItem } from "@schema/protocol/scan-schema"
import style from "@styles/features/analysis/params.module.scss"
import { Select } from "antd"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo } from "react"
import { match } from "ts-pattern"

const { Option } = Select

export const Params: FC<{
  scan: ScanItem
  analysisOperatorId: string
  setAnalysisOperatorId: (id: string) => void
}> = ({ scan, analysisOperatorId, setAnalysisOperatorId }) => {
  const operatorList = useAtomValue(OperatorListAtom)
  const operator = useAtomValue(OperatorAtom)
  const result = useAtomValue(ScanAnalysisResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const analysisResult = useAtomValue(AnalysisResultAtom)

  // @ts-ignore
  const thicknessAndFat: { avgTissueThickness: number; tisFat: number } | null =
    pipe(
      analysisResult,
      D.get(currentScanId),
      O.flatMap((v) =>
        match(v)
          .with(
            { Kind: "base-result" },
            { Kind: "atypical-femur-result" },
            { Kind: "water-model-result" },
            () => O.makeNone(),
          )
          .with(
            { Kind: "full-body-result" },
            { Kind: "kid-result" },
            { Kind: "small-animal-result" },
            (s) =>
              O.makeSome({
                avgTissueThickness: s?.Infor.AvgTissueThickness,
                tisFat: s.Infor.TissuePerFat,
              }),
          )
          .otherwise((s) =>
            O.makeSome({
              avgTissueThickness: s?.Infor.AvgTissueThickness,
              tisFat: s?.Infor.TissuePerFat,
            }),
          ),
      ),
      O.toNullable,
    )
  // const getThickness = () => {
  //   return 19.0
  // }
  // const getTissueFat = () => {
  //   return 19.0
  // }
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
        value: pipe(
          O.fromNullable(scan),
          O.flatMap((ss) => O.fromNullable(ss.scanMode?.name)),
          O.map((v) =>
            match(v)
              .with("Fat", () => "厚")
              .with("Thin", () => "薄")
              .with("Normal", () => "标准")
              .with("QuickView", () => "快速预览")
              .otherwise(() => "未知模式"),
          ),
          O.getWithDefault("无"),
        ),
        // value: scan?.scanMode
        //   ? scan.scanMode.name === "Fat"
        //     ? "厚"
        //     : scan.scanMode.name === "Thin"
        //       ? "薄"
        //       : scan.scanMode.name === "QuickView"
        //         ? "快速预览"
        //         : "标准"
        //   : "标准",
      },
      {
        label: "宽度",
        value: !isNaN(scan.scanWidthMm)
          ? (scan?.scanWidthMm / 10).toFixed(3) + "（cm）"
          : "-",
      },
      {
        label: "长度",
        value: !isNaN(scan.scanLengthMm)
          ? (scan?.scanLengthMm / 10).toFixed(3) + "（cm）"
          : "-",
      },
    ]
  }, [scan])

  const analysisParameters: {
    label: string
    value: string
  }[] = useMemo(() => {
    const analysisDate = match(
      pipe(
        result[currentScanId],
        O.fromNullable,
        O.flatMap((s) => O.fromNullable(s?.AnalysisDate?.toString())),
        O.map(S.isNotEmpty),
        O.getWithDefault(false),
      ),
    )
      .with(true, () =>
        DateTime.local(result[currentScanId]?.AnalysisDate as any)
          .toUTC()
          .toFormat("yyyy-LL-dd"),
      )
      .otherwise(() => "-")
    return [
      {
        label: "分析日期",
        value: analysisDate,
      },
      {
        label: "分析医师",
        value: "小王",
      },
      {
        label: "组织厚度（平均）",
        value: thicknessAndFat?.avgTissueThickness
          ? thicknessAndFat?.avgTissueThickness + "（cm）"
          : "-（cm）",
      },
      {
        label: "组织%脂肪",
        value: thicknessAndFat?.tisFat
          ? thicknessAndFat?.tisFat + "（%）"
          : "-（%）",
      },
    ]
  }, [scan, result, currentScanId])

  const operatorListOptions = useMemo(() => {
    return pipe(
      operatorList,
      O.fromNullable,
      O.map((s) =>
        s.map((v) => ({ value: v.id, label: v.name + " - " + v.workId })),
      ),
      O.getWithDefault([] as { value: string; label: string }[]),
      F.toMutable,
    )
  }, [operatorList])

  useEffect(() => {
    if (operatorList[0]) setAnalysisOperatorId(operatorList[0]?.id)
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
                        value={analysisOperatorId}
                        style={{ width: 120 }}
                        onChange={(e) => setAnalysisOperatorId(e)}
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
