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
import { FC, useEffect, useMemo, useRef } from "react"
import IconImg from "@assets/imgs/echarts/echarts-icon.png"
import {
  CurrentAnalysisScanIdAtom,
  ResultAtom,
  currentAnalysisPatientAtom,
  selectedRowDataAtom,
} from "@atoms/analysis/analysis-atom"
import { useAtom, useAtomValue } from "jotai"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import {
  BmdTChartResult,
  FullBodyBMD_T_Map,
  LateralSpineBMD_T_Map,
  LeftFemurBMD_T_Map,
  LeftFemurPositionType,
  OrthostaticSpineBMD_T_Map,
} from "@schema/analysis/analysis-result-schema"
import { DateTime } from "luxon"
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

export const BMDAnalysisCharts: FC<{ width: string; height: string }> = ({
  width,
  height,
}) => {
  const chartRef = useRef<HTMLDivElement>(null)
  const result = useAtomValue(ResultAtom)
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
        .with("left-femur-result", () => LeftFemurBMD_T_Map[row.key])
        .with(
          "orthostatic-spine-result",
          () => OrthostaticSpineBMD_T_Map[row.key],
        )
        .with("forearm-result", () => ForearmBMD_T_Map[row.key])
        .with("full-body-result", () => FullBodyBMD_T_Map[row.key])
        .with("lateral-spine-result", () => LateralSpineBMD_T_Map[row.key])
        .otherwise(() => {})
      return s.filter((v) => v.Label === num)
    }),
    O.flatMap(A.head),
    F.toMutable,
  )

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
    O.map((s) => s.map((v) => [v.X, v.Y + 1])),
  )
  let lowPoint = pipe(
    bmd?.MiddlePoint,
    O.fromNullable,
    O.flatMap(D.values),
    O.map((s) => s.map((v) => [v.X, v.Y - 1])),
  )

  let option: EChartsOption
  option = useMemo(() => {
    return {
      title: {
        text: "骨密度仪参考：" + row.name,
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
        min: bmd?.Xrange[0],
        max: bmd?.Xrange[1],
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
        left: "40px",
        right: "20px",
        bottom: "20px",
        top: "45px",
      },
      yAxis: [
        // @ts-ignore
        {
          name: "BMD(g/cm2)",
          nameTextStyle: {
            fontSize: 8,
          },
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
        },
        {
          name: "YA T值",
          nameTextStyle: {
            fontSize: 8,
          },
          data: bmdTChart?.Tvalue,
          min: -5,
          max: 2,
          type: "value",
          position: "right",
          splitLine: {
            show: false,
          },
          minorTick: {
            show: true,
            splitNumber: 2,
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
            data: [
              [
                {
                  yAxis: -5,
                  label: {
                    show: true,
                    position: "insideBottomLeft",
                  },
                  itemStyle: {
                    color: "#F36F6E",
                    opacity: 1,
                  },
                },
                {
                  yAxis: -4,
                },
              ],
              [
                {
                  yAxis: -4,
                  label: {
                    show: true,
                    position: "insideLeft",
                  },
                  itemStyle: {
                    color: "#F1B580",
                    opacity: 1,
                  },
                },
                {
                  yAxis: -3,
                },
              ],
              [
                {
                  yAxis: -3,
                  label: {
                    show: true,
                    position: "insideLeft",
                  },
                  itemStyle: {
                    color: "#FFEE8C",
                    opacity: 1,
                  },
                },
                {
                  yAxis: -2,
                },
              ],
              [
                {
                  yAxis: -2,
                  label: {
                    show: true,
                    position: "insideLeft",
                  },
                  itemStyle: {
                    color: "#B4EEB4",
                    opacity: 1,
                  },
                },
                {
                  yAxis: -1,
                },
              ],
              [
                {
                  yAxis: -1,
                  label: {
                    show: true,
                    position: "insideTopLeft",
                  },
                  itemStyle: {
                    color: "#64CD65",
                    opacity: 1,
                  },
                },
                {
                  yAxis: 2,
                },
              ],
            ],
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
  }, [row])
  useEffect(() => {
    let chart: echarts.ECharts | undefined
    if (chartRef.current) {
      chart = echarts.init(chartRef.current)
    }
    function resizeChart() {
      chart?.resize()
    }
    window.addEventListener("resize", resizeChart)
    return () => {
      chart?.dispose()
      window.removeEventListener("resize", resizeChart)
    }
  }, [currentScanId, width])
  useEffect(() => {
    if (chartRef.current) {
      const chart = echarts.getInstanceByDom(chartRef.current)
      if (chart) chart.setOption(option)
    }
  }, [option, width])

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
