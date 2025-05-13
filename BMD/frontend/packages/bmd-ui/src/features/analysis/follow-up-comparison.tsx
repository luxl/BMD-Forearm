import React, { FC, useEffect, useMemo, useState } from "react"
import style from "@styles/features/analysis/bone-density-analysis.module.scss"
import csn from "classnames"
import { Select, Table } from "antd"
import { ColumnsType } from "antd/es/table"
import { DateTime } from "luxon"
import { useAtomValue } from "jotai"
import {
  CurrentAnalysisScanIdAtom,
  CurrentAnalysisScanTypeAtom,
  CurrentProtocolDetailAtom,
  FollowUpComparisonDataAtom,
  AnalysisResultAtom,
  ScanAnalysisResultAtom,
  Numerical,
} from "@atoms/analysis/analysis-atom"
import { D, O, pipe, A } from "@mobily/ts-belt"
import {
  AllPositionType,
  AnalysisResultSchema,
  ForearmPositionType,
  ForearmPositionTypeMap,
  FullBodyPositionType,
  FullBodyPositionTypeMap,
  LateralSpinePositionType,
  LateralSpinePositionTypeMap,
  LeftFemurPositionType,
  LeftFemurPositionTypeMap,
  OrthopedicHipPositionType,
  OrthopedicHipPositionTypeMap,
  OrthopedicKneePositionType,
  OrthopedicKneePositionTypeMap,
  OrthostaticSpinePositionType,
  OrthostaticSpinePositionTypeMap,
} from "@schema/analysis/analysis-result-schema"
import { CompositionCharts } from "@features/echarts/composition-charts.tsx"
import { analysisApiClient } from "@api/analysis-api.ts"
import IconImg from "@assets/imgs/echarts/echarts-icon.png"
import { useAtom } from "jotai/react"

interface DataType {
  scanTime: string | null | DateTime
  age: number
  bmd: number
  relative: number
  relativePercentage: number
  key: React.Key
  analysisId: string
}

interface ChartsDataTypeItem {
  value: number
  symbol?: string
  symbolSize?: number
}

export type ChartsDataType = {
  xData?: number[]
  yData?: ChartsDataTypeItem[]
}

// 随访对比
export const FollowUpComparison: FC<{
  patientId: string
}> = ({ patientId }) => {
  const result = useAtomValue(AnalysisResultAtom)
  const [scanAnalysisResult, setScanAnalysisResult] = useAtom(
    ScanAnalysisResultAtom,
  )
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const currAnalysisId = useMemo(
    () => result?.[currentScanId]?.AnalysisId,
    [result, currentScanId],
  )
  const [currentScanType, setCurrentScanType] = useAtom(
    CurrentAnalysisScanTypeAtom,
  )
  const [followUpComparisonData, setFollowUpComparisonData] = useAtom(
    FollowUpComparisonDataAtom,
  )
  const [protocolDetails, setProtocolDetails] = useAtom(
    CurrentProtocolDetailAtom,
  )
  const [tableData, setTableData] = useState<DataType[]>()
  // const [areaList, setAreaList] = useState<
  //   { label: string; value: AllPositionType }[]
  // >([])
  // const [currArea, setCurrArea] = useState<AllPositionType>()
  const [currVariable, setCurrVariable] = useState<
    "bmd" | "relativePercentage"
  >("bmd")

  const chartsData: ChartsDataType | null = useMemo(() => {
    if (!tableData?.length) return null

    // 图按照scantime 升序来排序
    const tableDataSortByScanTime = tableData.toSorted((a, b) => {
      if (a.scanTime && b.scanTime) {
        return DateTime.fromISO(a.scanTime as string)
          .diff(DateTime.fromISO(b.scanTime as string))
          .toMillis()
      }
      return 0
    })

    return {
      xData: tableDataSortByScanTime.map(({ age }) => age),
      yData: tableDataSortByScanTime.map((item, index) => {
        if (item.analysisId === currAnalysisId) {
          return {
            value: item[currVariable],
            symbol: "image://" + IconImg,
            symbolSize: 10,
          }
        }
        return {
          value: item[currVariable],
        }
      }),
    }
  }, [tableData, currVariable, currAnalysisId])

  // getFollowUpComparisonData
  useEffect(() => {
    const getData = async () => {
      return await analysisApiClient.getFollowUpComparison({
        params: {
          patientId,
        },
      })
    }
    getData()
      .then((res) => {
        if (!res.analyzeResults) return
        const handleRes = {
          ...res,
          analyzeResults: res.analyzeResults?.map((item) => ({
            ...item,
            result: JSON.parse(item.result),
          })),
        }

        setFollowUpComparisonData(handleRes)
      })
      .catch((e) => console.error(e.message))
  }, [currentScanType])

  // getFollowUpComparisonData
  useEffect(() => {
    if (!followUpComparisonData) return

    // 只有一个区域 桡骨33%
    const currArea = "Radius33"
    // 分析结果
    const analyzeResultsData =
      followUpComparisonData.analyzeResults?.filter(
        (x) => x.type === currentScanType,
      ) ?? []
    // 患者出生日期
    const patientBirthday = followUpComparisonData.patientBirthday

    const currAnalyzeResultsData = [
      {
        result: (scanAnalysisResult[currentScanId] as any)?.AnalysisResult,
        scanTime: pipe(
          protocolDetails,
          O.fromNullable,
          O.map((s) => s.scans),
          O.flatMap(A.find((s) => s.scan.scanType === currentScanType)),
          O.flatMap((x) => O.fromNullable(x.scan.process?.startTime)),
          O.toNullable,
        ),
        type: currentScanType,
      },
    ]

    // 去重当前的分析结果和保存之后的分析结果
    const analyzeData = pipe(
      [...analyzeResultsData],
      A.uniqBy((x) => x.scanTime),
    )

    const historyData =
      analyzeData.map((curr, index, arr) => {
        const {
          scanTime,
          result: { BoneDensity, AnalysisId },
        } = curr

        // bmd
        const currValue = handleCalcAccuracy(BoneDensity?.[currArea]?.BMD)
        // 上条记录的BMD值
        const previousValue = handleCalcAccuracy(
          arr[index + 1]?.result.BoneDensity?.[currArea]?.BMD,
        )
        // 相对变化（previousValue可能为undefined 需要特殊处理）
        const relative = !previousValue
          ? 0
          : handleCalcAccuracy(currValue - previousValue)
        // 相对变化率
        const relativePercentage = !previousValue
          ? 0
          : handleCalcAccuracy((relative / previousValue) * 100)

        return {
          scanTime,
          age: calculateAge(patientBirthday, scanTime as string),
          bmd: currValue,
          relative,
          relativePercentage,
          key: index,
          analysisId: AnalysisId,
        }
      }) ?? []

    setTableData(historyData)
  }, [followUpComparisonData])

  // useEffect(() => {
  //   const r = pipe(
  //     result,
  //     O.fromNullable,
  //     O.flatMap(D.get(currentScanId)),
  //   ) as any
  //   if (r && r.BoneDensity) {
  //     let list = pipe(r.BoneDensity, D.keys) as AllPositionType[]
  //     let area: { label: string; value: AllPositionType }[] = list.map(
  //       (s, i) => ({
  //         value: s,
  //         label:
  //           LeftFemurPositionTypeMap[s as LeftFemurPositionType] ||
  //           OrthostaticSpinePositionTypeMap[
  //             s as OrthostaticSpinePositionType
  //           ] ||
  //           ForearmPositionTypeMap[s as ForearmPositionType] ||
  //           FullBodyPositionTypeMap[s as FullBodyPositionType] ||
  //           LateralSpinePositionTypeMap[s as LateralSpinePositionType] ||
  //           OrthopedicHipPositionTypeMap[s as OrthopedicHipPositionType] ||
  //           OrthopedicKneePositionTypeMap[s as OrthopedicKneePositionType],
  //       }),
  //     )
  //     setAreaList(area)
  //     // 区域 默认选中第一个
  //     if (area?.length) setCurrArea(area?.[0]?.value)
  //   }
  // }, [result, currentScanId])

  const calculateAge = (birthday: string, scanTime: string | null) => {
    if (!birthday || !scanTime) return 0
    const ageDifMs = new Date(scanTime).getTime() - new Date(birthday).getTime()
    const ageDate = new Date(ageDifMs)
    const year = Math.abs(ageDate.getFullYear() - 1970)
    let monthDiff =
      new Date(scanTime).getUTCMonth() - new Date(birthday).getUTCMonth()
    const dayDiff =
      new Date(scanTime).getUTCDate() - new Date(birthday).getUTCDate()
    if (monthDiff < 0) {
      monthDiff = (dayDiff > 0 ? monthDiff : monthDiff - 1) + 12
    } else {
      monthDiff = dayDiff > 0 ? monthDiff : monthDiff - 1
    }
    const transformMonth = Math.floor((monthDiff / 12) * 10) / 10
    return year + transformMonth
  }

  const handleCalcAccuracy = (value: number) =>
    isNaN(value) ? value : Math.floor(value * 1000) / 1000

  return (
    <div className={style.main}>
      <div className={style.chart}>
        {chartsData ? (
          <CompositionCharts chartsData={chartsData} />
        ) : (
          <div className={style.empty}>暂无</div>
        )}
      </div>
      <div className={style.followTable}>
        <div className={csn(style.filter, "flex a-center")}>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.title}>区域</div>
            {/* <Select
              placeholder="请选择"
              value={currArea}
              className={style.select}
              onChange={(e) => setCurrArea(e)}
              options={areaList}
            /> */}
            <div className={style.area}>桡骨33%</div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.title}>变量</div>
            <Select
              className={style.select}
              placeholder="请选择"
              value={currVariable}
              onChange={(e) => setCurrVariable(e)}
              options={[
                { value: "bmd", label: "骨密度" },
                { value: "relativePercentage", label: "相对变化（%）" },
              ]}
            />
          </div>
        </div>
        <Table
          scroll={{ y: "calc(100vh - 91rem)" }}
          dataSource={tableData}
          columns={columns}
          pagination={false}
        />
      </div>
    </div>
  )
}
const columns: ColumnsType<DataType> = [
  {
    title: "扫描时间",
    dataIndex: "scanTime",
    key: "scanTime",
    align: "left",
    render: (time) => {
      return <div>{DateTime.fromISO(time).toFormat("yyyy-LL-dd")}</div>
    },
  },
  {
    title: "年龄（岁）",
    dataIndex: "age",
    key: "age",
    align: "left",
    render: (text) => {
      return <div>{text || "-"}</div>
    },
  },
  {
    title: "骨密度值（g/cm²）",
    dataIndex: "bmd",
    key: "bmd",
    align: "left",
    render: (bmd) => {
      return <div>{Numerical(bmd)}</div>
    },
  },
  {
    title: "相对变化（g/cm²）",
    dataIndex: "relative",
    key: "relative",
    align: "left",
    render: (text) => Numerical(text),
  },
  {
    title: "相对变化（%）",
    dataIndex: "relativePercentage",
    key: "relativePercentage",
    align: "left",
    render: (text) => Numerical(text),
  },
]
