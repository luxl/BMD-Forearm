import { FC, useEffect, useRef } from "react"
import { DateTime } from "luxon"
import * as echarts from "echarts/core"
import {
  MarkAreaComponent,
  MarkLineComponent,
  MarkLineComponentOption,
  MarkAreaComponentOption,
} from "echarts/components"
import { ScatterChart, ScatterSeriesOption } from "echarts/charts"

import { A, pipe, O, F } from "@mobily/ts-belt"
import { CanvasRenderer } from "echarts/renderers"
import { UniversalTransition } from "echarts/features"

export type TrendItemBase = {
  name: string
  base: number
  maxDelta: number
  idealDelta: number
  scaleDelta: number
}

export type TrendItemData = {
  date: DateTime
  value: number
}

echarts.use([
  MarkAreaComponent,
  ScatterChart,
  CanvasRenderer,
  UniversalTransition,
  MarkLineComponent,
])

type EChartsOption = echarts.ComposeOption<
  ScatterSeriesOption | MarkLineComponentOption | MarkAreaComponentOption
>

export const TrendChart: FC<{
  low: TrendItemBase
  middle: TrendItemBase
  high: TrendItemBase
  trendData: TrendItemData[]
}> = ({ low, middle, high, trendData }) => {
  console.log(trendData)
  console.log(
    pipe(
      trendData,
      A.head,
      O.map((v) => v.date.toString()),
      O.toNullable,
    ),
  )
  console.log(
    pipe(
      trendData,
      A.last,
      O.map((v) => v.date.toString()),
      O.toNullable,
    ),
  )
  const chartRef = useRef<HTMLDivElement>(null)
  const option: EChartsOption = {
    xAxis: {
      axisTick: {
        show: true,
        formatter: "{yyyy}/{MM}/{dd}",
      },
      type: "time",
      splitLine: { show: false },
      interval: 3600 * 1000 * 24,
      minInterval: 3600 * 1000 * 24,
      axisLabel: {
        show: true,
        formatter: "{yyyy}/{MM}/{dd}",
      },
      min: pipe(
        trendData,
        A.head,
        O.map((v) => v.date.toString()),
        O.toNullable,
      ),
      max: pipe(
        trendData,
        A.last,
        O.map((v) => v.date.endOf("day").toString()),
        O.toNullable,
      ),
    },
    yAxis: {
      name: "g/cm²",
      axisTick: { show: false },
      axisLabel: { show: false },
      splitLine: { show: false },
      min: low.base - low.maxDelta,
      max: high.base - high.scaleDelta * 2 + high.maxDelta,
    },
    series: [
      // data
      {
        type: "scatter",
        animation: false,
        symbolSize: 8,
        itemStyle: {
          borderWidth: 1,
          borderColor: "#000",
          color: "white",
        },
        data: pipe(
          trendData,
          A.map((v) => [v.date.toString(), v.value]),
          F.toMutable,
        ),
      },
      // markLine
      {
        animation: false,
        type: "scatter",
        markLine: {
          silent: true,
          symbol: ["none", "none"], //去掉箭头
          lineStyle: { type: "solid", color: "black" },
          label: {
            formatter: "{b}",
            position: "start",
          },
          precision: 5,

          data: [
            {
              name: (low.base - low.maxDelta).toString(),
              yAxis: low.base - low.maxDelta,
            },
            {
              name: low.base.toString(),
              yAxis: low.base,
            },
            {
              name: (low.base + low.maxDelta).toString(),
              yAxis: low.base + low.maxDelta,
            },

            {
              name: (middle.base - middle.maxDelta).toString(),
              yAxis: middle.base - middle.maxDelta - middle.scaleDelta,
            },
            {
              name: middle.base.toString(),
              yAxis: middle.base - middle.scaleDelta,
            },
            {
              name: (middle.base + middle.maxDelta).toString(),
              yAxis: middle.base + middle.maxDelta - middle.scaleDelta,
            },

            {
              name: (high.base - high.maxDelta).toString(),
              yAxis: high.base - high.maxDelta - high.scaleDelta * 2,
            },
            {
              name: high.base.toString(),
              yAxis: high.base - high.scaleDelta * 2,
            },
            {
              name: (high.base + high.maxDelta).toString(),
              yAxis: high.base + high.maxDelta - high.scaleDelta * 2,
            },
          ],
        },
      },
      // markArea
      {
        type: "scatter",
        markArea: {
          silent: true,
          // from bottom to top
          data: [
            [
              {
                yAxis: 0,
                itemStyle: {
                  color: "#83A58D",
                  opacity: 0.8,
                },
              },
              {
                yAxis: low.base - low.idealDelta,
              },
            ],
            [
              {
                yAxis: low.base - low.idealDelta,
                itemStyle: {
                  color: "#C5D8C8",
                  opacity: 0.8,
                },
              },
              {
                yAxis: low.base + low.idealDelta,
              },
            ],
            [
              {
                name: low.name,
                label: {
                  show: true,
                  position: "insideLeft",
                  fontSize: 8,
                  padding: 5,
                },
                yAxis: low.base + low.idealDelta,
                itemStyle: {
                  color: "#83A58D",
                  opacity: 0.8,
                },
              },
              {
                yAxis: low.base + low.maxDelta,
              },
            ],

            [
              {
                yAxis: middle.base - middle.scaleDelta - middle.maxDelta,
                itemStyle: {
                  color: "#83A58D",
                  opacity: 0.8,
                },
              },
              {
                yAxis: middle.base - middle.scaleDelta - middle.idealDelta,
              },
            ],
            [
              {
                yAxis: middle.base - middle.scaleDelta - middle.idealDelta,
                itemStyle: {
                  color: "#C5D8C8",
                  opacity: 0.8,
                },
              },
              {
                yAxis: middle.base - middle.scaleDelta + middle.idealDelta,
              },
            ],
            [
              {
                name: middle.name,
                label: {
                  show: true,
                  position: "insideLeft",
                  fontSize: 8,
                  padding: 5,
                },
                yAxis: middle.base - middle.scaleDelta + middle.idealDelta,
                itemStyle: {
                  color: "#83A58D",
                  opacity: 0.8,
                },
              },
              {
                yAxis: middle.base - middle.scaleDelta + middle.maxDelta,
              },
            ],

            [
              {
                yAxis: high.base - high.scaleDelta * 2 - high.maxDelta,
                itemStyle: {
                  color: "#83A58D",
                  opacity: 0.8,
                },
              },
              {
                yAxis: high.base - high.scaleDelta * 2 - high.idealDelta,
              },
            ],
            [
              {
                yAxis: high.base - high.scaleDelta * 2 - high.idealDelta,
                itemStyle: {
                  color: "#C5D8C8",
                  opacity: 0.8,
                },
              },
              {
                yAxis: high.base - high.scaleDelta * 2 + high.idealDelta,
              },
            ],
            [
              {
                yAxis: high.base - high.scaleDelta * 2 + high.idealDelta,
                itemStyle: {
                  color: "#83A58D",
                  opacity: 0.8,
                },
              },
              {
                name: high.name,
                label: {
                  show: true,
                  position: "insideLeft",
                  fontSize: 8,
                  padding: 5,
                },
                yAxis: high.base - high.scaleDelta * 2 + high.maxDelta,
              },
            ],
          ],
        },
      },
    ],
  }

  useEffect(() => {
    const chart = echarts.init(chartRef.current)
    function resizeChart() {
      chart?.resize()
    }
    window.addEventListener("resize", resizeChart)
    return () => {
      chart?.dispose()
      window.removeEventListener("resize", resizeChart)
    }
  }, [chartRef.current, option])

  useEffect(() => {
    if (chartRef.current) {
      const chart = echarts.getInstanceByDom(chartRef.current)
      if (chart) chart.setOption(option)
    }
  }, [option, chartRef.current])

  return <div style={{ width: "100%", height: "100%" }} ref={chartRef}></div>
}
