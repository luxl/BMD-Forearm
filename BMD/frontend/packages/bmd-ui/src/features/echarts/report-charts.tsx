import IconImg from "@assets/imgs/echarts/echarts-icon.png"
import {
  CurrentPatientInfoAtom,
  ReportResultAtom,
} from "@atoms/report/report-atom"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import {
  AnalysisResult,
  ForearmBMD_T_Map,
  ForearmPositionTypeMap,
  FullBodyBMD_T_Map,
  FullBodyPositionTypeMap,
  LeftFemurBMD_T_Map,
  LeftFemurPositionTypeMap,
  OrthopedicHipPositionTypeMap,
  OrthostaticSpineBMD_T_Map,
  OrthostaticSpinePositionTypeMap,
} from "@schema/analysis/analysis-result-schema"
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
import { useAtomValue } from "jotai"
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

export const ReportCharts: FC<{
  currentScanId: string
  typeName: string
  width?: string
  height?: string
}> = ({ currentScanId, typeName, width, height }) => {
  const reportResult = useAtomValue(ReportResultAtom)
  const currenPatientStudyInfo = useAtomValue(CurrentPatientInfoAtom)

  const age = useMemo(() => {
    const result = pipe(
      currenPatientStudyInfo,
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
  }, [currenPatientStudyInfo])

  const bmdTChart = pipe(
    reportResult[currentScanId],
    O.fromNullable,
    O.flatMap(D.get("result")),
    O.flatMap(D.get("BmdTChartResult")),
    F.toMutable,
  )
  const type = pipe(
    reportResult[currentScanId],
    O.fromNullable,
    O.flatMap(D.get("result")),
    O.flatMap(D.get("Kind")),
    F.toMutable,
  )

  const bmd = pipe(
    bmdTChart,
    O.fromNullable,
    O.flatMap(D.get("BMD_T")),
    O.flatMap((s) => {
      let num = match(type)
        .with("left-femur-result", () => LeftFemurBMD_T_Map["Neck"])
        .with("right-femur-result", () => LeftFemurBMD_T_Map["Neck"])
        // .with("biFemur-result", () => LeftFemurBMD_T_Map["Neck"])
        .with(
          "orthostatic-spine-result",
          () => OrthostaticSpineBMD_T_Map["L1L4"],
        )
        .with("forearm-result", () => ForearmBMD_T_Map["RadiusAll"])
        .with("full-body-result", () => FullBodyBMD_T_Map["WB"])
        .otherwise(() => () => LeftFemurBMD_T_Map["All"])
      return s.filter((v) => v.Label === num)
    }),
    O.flatMap(A.head),
    F.toMutable,
  )

  const scanBmd = pipe(
    reportResult[currentScanId],
    O.fromNullable,
    O.flatMap(D.get("result")),
    O.flatMap((s) => {
      let b = match(type)
        .with("left-femur-result", () =>
          pipe((s as any).BoneDensity, D.get("Neck")),
        )
        .with("right-femur-result", () =>
          pipe((s as any).BoneDensity, D.get("Neck")),
        )
        .with("orthostatic-spine-result", () =>
          pipe((s as any).BoneDensity, D.get("L1L4")),
        )
        .with("forearm-result", () =>
          pipe((s as any).BoneDensity, D.get("RadiusAll")),
        )
        .with("full-body-result", () =>
          pipe((s as any).BoneDensity, D.get("WB")),
        )
        .otherwise(() => () => pipe((s as any).BoneDensity, D.get("All")))
      return b.BMD
    }),
    O.getWithDefault(0),
    F.toMutable,
  )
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

  const chartRef = useRef<HTMLDivElement>(null)
  let option: EChartsOption
  // @ts-ignore
  option = useMemo(() => {
    return scanBmd
      ? {
          title: {
            text:
              typeName +
              "：" +
              match(type)
                .with(
                  "left-femur-result",
                  () => LeftFemurPositionTypeMap["Neck"],
                )
                .with(
                  "right-femur-result",
                  () => LeftFemurPositionTypeMap["Neck"],
                )
                .with(
                  "orthostatic-spine-result",
                  () => OrthostaticSpinePositionTypeMap["L1L4"],
                )
                .with(
                  "forearm-result",
                  () => ForearmPositionTypeMap["RadiusAll"],
                )
                .with("full-body-result", () => FullBodyPositionTypeMap["WB"])
                .otherwise(() => () => "All") +
              "（骨密度）",
            left: "center",
            textStyle: {
              fontSize: 12,
            },
          },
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
            left: "35px",
            right: "20px",
            bottom: "20px",
            top: "50px",
          },
          yAxis: [
            // @ts-ignore
            {
              name: "BMD(g/cm2)",
              nameTextStyle: {
                color: "#222",
                fontSize: 10,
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
                  return value.toFixed(2)
                },
              },
            },
            {
              name: "YA T值",
              nameTextStyle: {
                fontSize: 10,
                color: "#222",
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
              data: [scanBmd ? [age, scanBmd] : []],
              color: "#2563A5",
              symbol: "image://" + IconImg,
              symbolSize: 8.5,
            },
          ],
        }
      : {}
  }, [currentScanId, reportResult])

  useEffect(() => {
    let chart: echarts.ECharts | undefined
    if (
      chartRef.current &&
      chartRef.current.clientHeight &&
      chartRef.current.clientWidth
    ) {
      chart = echarts.init(chartRef.current, null, { devicePixelRatio: 2.5 })
    }
    function resizeChart() {
      chart?.resize()
    }
    window.addEventListener("resize", resizeChart)
    return () => {
      if (chart) {
        chart.dispose()
        window.removeEventListener("resize", resizeChart)
      }
    }
  }, [reportResult, currentScanId, chartRef.current])

  useEffect(() => {
    if (chartRef.current) {
      const chart = echarts.getInstanceByDom(chartRef.current)
      if (chart) chart.setOption(option)
    }
  }, [option, currentScanId, chartRef.current])

  return (
    <>
      {bmdTChart && scanBmd ? (
        <div
          style={{
            width: width || "200px",
            height: height || "160px",
          }}
          ref={chartRef}
        ></div>
      ) : (
        <div
          style={{
            width: width || "200px",
            height: height || "160px",
            background: "#eee",
            marginTop: "2.1rem",
          }}
          className="flex a-center j-center"
        >
          暂无图像
        </div>
      )}
    </>
  )
}
