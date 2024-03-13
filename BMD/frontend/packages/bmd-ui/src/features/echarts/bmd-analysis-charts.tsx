import IconImg from "@assets/imgs/echarts/echarts-icon.png"
import {
  CurrentAnalysisScanIdAtom,
  CurrentAnalysisScanTypeAtom,
  AnalysisResultAtom,
  currentAnalysisPatientAtom,
  selectedRowDataAtom,
} from "@atoms/analysis/analysis-atom"
import { A, D, F, O, S, pipe } from "@mobily/ts-belt"
import {
  BmdTChartResult,
  BmdTValue,
  ForearmBMD_TType,
  ForearmBMD_T_Map,
  FullBodyBMD_TType,
  FullBodyBMD_T_Map,
  LateralSpineBMD_TType,
  LateralSpineBMD_T_Map,
  LeftFemurBMD_TType,
  LeftFemurBMD_T_Map,
  LeftFemurPositionType,
  OrthostaticSpineBMD_TType,
  OrthostaticSpineBMD_T_Map,
  ScanType,
  ScanTypeMap,
} from "@schema/analysis/analysis-result-schema"
import { useSize } from "ahooks"
import {
  LineChart,
  LineSeriesOption,
  ScatterChart,
  ScatterSeriesOption,
} from "echarts/charts"
import {
  GridComponent,
  MarkAreaComponent,
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
} from "echarts/components"
import * as echarts from "echarts/core"
import { UniversalTransition } from "echarts/features"
import { CanvasRenderer } from "echarts/renderers"
import { useAtom, useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo, useRef } from "react"
import { match } from "ts-pattern"

echarts.use([
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  GridComponent,
  MarkAreaComponent,
  LineChart,
  ScatterChart,
  CanvasRenderer,
  UniversalTransition,
])

type EChartsOption = echarts.ComposeOption<
  ScatterSeriesOption | LineSeriesOption
>

export const BMDAnalysisCharts: FC<{
  width: string
  height: string
  bmdTChart: BmdTChartResult | undefined
  bmd: BmdTValue | undefined
}> = ({ width, height, bmdTChart, bmd }) => {
  const chartRef = useRef<HTMLDivElement>(null)
  const result = useAtomValue(AnalysisResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const [row, setRow] = useAtom(selectedRowDataAtom)
  const patient = useAtomValue(currentAnalysisPatientAtom)

  const age = useMemo(() => {
    const result = pipe(
      patient,
      O.fromNullable,
      O.map((s) =>
        pipe(s.birthday, (s) =>
          Math.abs(DateTime.fromISO(s as any).diffNow("year").years),
        ),
      ),
      O.getWithDefault(0),
      F.toMutable,
    )
    return match(result >= 1)
      .with(true, () => Math.floor(result))
      .otherwise(() => 0)
  }, [patient])

  let difference = useMemo(() => {
    return bmd && bmd.BMD[1] && bmd.BMD[0] ? bmd.BMD[1] - bmd.BMD[0] : 0
  }, [bmd])

  let middlePoint = pipe(
    bmd?.MiddlePoint,
    O.fromNullable,
    O.flatMap(D.values),
    O.map((s) => s.map((v) => [v.X, v.Y])),
  )
  let heighPoint = pipe(
    bmd?.MiddlePoint,
    O.fromNullable,
    O.flatMap(D.values),
    O.map((s) => s.map((v) => [v.X, v.Y + difference])),
  )
  let lowPoint = pipe(
    bmd?.MiddlePoint,
    O.fromNullable,
    O.flatMap(D.values),
    O.map((s) => s.map((v) => [v.X, v.Y - difference])),
  )
  let colors = ["#F36F6E", "#F1B580", "#FFEE8C", "#B4EEB4", "#64CD65"]

  let tValueData = useMemo(() => {
    let list = []
    let tValue = bmdTChart?.Tvalue || []
    for (let i = 0; i < tValue.length; i++) {
      let next = i + 1
      // @ts-ignore
      if (tValue.includes(tValue[next]))
        list.push([
          {
            yAxis: tValue[i],
            label: {
              show: true,
              position: i == 0 ? "insideBottomLeft" : "insideLeft",
            },
            itemStyle: {
              color: colors[i] || "#64CD65",
              opacity: 1,
            },
          },
          {
            yAxis: tValue[next],
          },
        ])
    }
    return list
  }, [bmdTChart])

  let option: EChartsOption
  // @ts-ignore
  option = useMemo(() => {
    return {
      title: [
        {
          text: "骨密度仪参考：" + row.name,
          left: "center",
          textStyle: {
            fontSize: 14,
          },
        },
        {
          text: "年龄（岁）",
          left: "center",
          bottom: -2,
          textStyle: {
            fontSize: 12,
            fontWeight: "400",
          },
        },
      ],
      tooltip: {
        show: false,
        trigger: "axis",
        axisPointer: {
          type: "line",
        },
      },
      xAxis: {
        min: bmd?.Xrange[0] || 20,
        max: bmd?.Xrange[1] || 100,
        type: "value",
        nameLocation: "middle",
        position: "bottom",
        interval: 10,
        splitLine: {
          show: false,
        },
        axisLine: {
          show: true,
          onZero: false,
        },
        minorTick: {
          show: true,
          splitNumber: 2,
        },
      },
      grid: {
        left: "50px",
        right: "30px",
        bottom: "40px",
        top: "45px",
      },
      yAxis: [
        // @ts-ignore
        {
          name: "BMD(g/cm2)",
          nameTextStyle: {
            fontSize: 12,
          },
          min: bmd ? Math.min(...bmd.BMD) : 0,
          max: bmd ? Math.max(...bmd.BMD) : 0,
          splitNumber: bmd?.BMD.length,
          interval: bmd ? difference : 1,
          type: "value",
          splitLine: {
            show: false,
          },
          axisLine: {
            show: true,
          },
          axisPointer: {
            snap: true,
          },
          axisTick: {
            show: true,
          },
          boundaryGap: false,
          data: bmd?.BMD,
          axisLabel: {
            formatter: (value: number) => {
              return value.toFixed(3)
            },
          },
        },
        {
          name: "YA T值",
          nameTextStyle: {
            fontSize: 12,
          },
          data: bmdTChart?.Tvalue,
          min: bmdTChart ? Math.min(...bmdTChart.Tvalue) : -5,
          max: bmdTChart ? Math.max(...bmdTChart.Tvalue) : 2,
          splitNumber: bmd?.BMD.length,
          type: "value",
          position: "right",
          splitLine: {
            show: false,
          },
        },
      ],
      series: [
        {
          name: "HIGH",
          type: "line",
          symbol: "none",
          lineStyle: {
            color: "rgba(0,0,0,.5)",
            width: 1,
          },
          data: heighPoint || [],
        },
        {
          name: "MIDDLE",
          type: "line",
          symbol: "none",
          lineStyle: {
            color: "rgba(0,0,0,.5)",
            width: 1,
          },
          data: middlePoint || [],
        },
        {
          name: "LOW",
          type: "line",
          symbol: "none",
          lineStyle: {
            color: "rgba(0,0,0,.5)",
            width: 1,
          },
          data: lowPoint || [],
        },
        {
          name: "YA",
          type: "line",
          yAxisIndex: 1,
          markArea: {
            silent: true,
            label: {
              color: "#333",
              fontSize: 10,
            },
            data: tValueData,
          },
        },
        {
          name: "own",
          type: "scatter",
          data: [[age, row.BMD]],
          color: "#2563A5",
          symbol: "image://" + IconImg,
          symbolSize: 10,
        },
      ],
    }
  }, [row, age])

  useEffect(() => {
    let chart: echarts.ECharts | undefined
    if (
      chartRef.current &&
      chartRef.current.clientWidth &&
      chartRef.current.clientHeight
    ) {
      chart = echarts.init(chartRef.current, null, { devicePixelRatio: 2.5 })
    }
    function resizeChart() {
      chart?.resize()
    }
    window.addEventListener("resize", resizeChart)
    return () => {
      chart?.dispose()
      window.removeEventListener("resize", resizeChart)
    }
  }, [currentScanId, height, width])

  useEffect(() => {
    if (chartRef.current) {
      const chart = echarts.getInstanceByDom(chartRef.current)
      if (chart) chart.setOption(option)
    }
  }, [option, height, width, row])

  return (
    <div
      style={{
        width: width ? width : "100%",
        height: height ? height : "100%",
      }}
      ref={chartRef}
    ></div>
  )
}
export const BMDAnalysisChartsBox: FC<{}> = ({}) => {
  const chartBoxRef = useRef<HTMLDivElement>(null)
  const size = useSize(chartBoxRef)
  const result = useAtomValue(AnalysisResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const [row, setRow] = useAtom(selectedRowDataAtom)
  const currentScanType = useAtomValue(CurrentAnalysisScanTypeAtom)

  const bmdTChart = pipe(
    result[currentScanId],
    O.fromNullable,
    O.flatMap(D.get("BmdTChartResult")),
    F.toMutable,
  )
  const type = pipe(
    result[currentScanId],
    O.fromNullable,
    O.flatMap(D.get("Kind")),
    F.toMutable,
  )
  let bmd = pipe(
    bmdTChart,
    O.fromNullable,
    O.flatMap(D.get("BMD_T")),
    O.flatMap((s) => {
      // todo 未完成
      let num = match(type)
        .with(
          "left-femur-result",
          () => LeftFemurBMD_T_Map[row.key as LeftFemurBMD_TType],
        )
        .with(
          "right-femur-result",
          () => LeftFemurBMD_T_Map[row.key as LeftFemurBMD_TType],
        )
        // .with(
        //   "biFemur-result",
        //   () => LeftFemurBMD_T_Map[row.key as LeftFemurBMD_TType],
        // )
        .with(
          "orthostatic-spine-result",
          () => OrthostaticSpineBMD_T_Map[row.key as OrthostaticSpineBMD_TType],
        )
        .with(
          "forearm-result",
          () => ForearmBMD_T_Map[row.key as ForearmBMD_TType],
        )
        .with(
          "full-body-result",
          () => FullBodyBMD_T_Map[row.key as FullBodyBMD_TType],
        )
        .with(
          "lateral-spine-result",
          () => LateralSpineBMD_T_Map[row.key as LateralSpineBMD_TType],
        )
        .otherwise(
          () => () => LeftFemurBMD_T_Map[row.key as LeftFemurBMD_TType],
        )
      return s.filter((v) => v.Label === num)
    }),
    O.flatMap(A.head),
    F.toMutable,
  )

  let isShowTips = useMemo(() => {
    return match(!bmdTChart || !bmd)
      .with(true, () => true)
      .otherwise(() => false)
  }, [bmdTChart, bmd])

  return (
    <div>
      <div
        className="flex a-center j-center"
        style={
          isShowTips
            ? {
                height: "20vh",
                background: "#F3F3F3",
                color: "rgba(0, 0, 0, 0.26)",
              }
            : { overflow: "hidden", height: 0 }
        }
      >
        这里是提示：
        {!bmdTChart
          ? ScanTypeMap[currentScanType as ScanType]
          : !bmd
            ? row.name
            : ""}
        无参考数据中国参考人群不支持
        {!bmdTChart
          ? ScanTypeMap[currentScanType as ScanType]
          : !bmd
            ? row.name
            : ""}
      </div>
      <div
        ref={chartBoxRef}
        style={bmd ? { height: "20vh" } : { height: "0", overflow: "hidden" }}
      >
        <BMDAnalysisCharts
          bmd={bmd || undefined}
          bmdTChart={bmdTChart || undefined}
          width={size ? size.width + "px" : "100%"}
          height={size ? size.height + "px" : "100%"}
        />
      </div>
    </div>
  )
}
