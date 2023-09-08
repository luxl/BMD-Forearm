import * as echarts from "echarts/core"
import {
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
} from "echarts/components"
import {
  LineChart,
  LineSeriesOption,
  ScatterChart,
  ScatterSeriesOption,
} from "echarts/charts"
import { UniversalTransition } from "echarts/features"
import { CanvasRenderer } from "echarts/renderers"
import { FC, useEffect, useRef } from "react"
import IconImg from "@assets/imgs/echarts/echarts-icon.png"

echarts.use([
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  LineChart,
  CanvasRenderer,
  UniversalTransition,
])

type EChartsOption = echarts.ComposeOption<
  ScatterSeriesOption | LineSeriesOption
>

export const CompositionCharts: FC<{}> = () => {
  const chartRef = useRef<HTMLDivElement>(null)
  let option: EChartsOption
  option = {
    title: {
      text: "左侧股骨：颈（骨密度）",
    },
    tooltip: {
      show: false,
    },
    emphasis: {
      disabled: true,
    },
    toolbox: {
      feature: {
        saveAsImage: {},
      },
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "3%",
      containLabel: true,
    },
    xAxis: [
      {
        type: "category",
        boundaryGap: false,
        axisLine: {
          show: true,
          onZero: false,
        },
        data: [20, 30, 40, 50, 60, 70, 80],
      },
    ],
    yAxis: [
      {
        type: "value",
        name: "BMD （g/cm2）",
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
      },
      {
        name: "YA T值",
        type: "value",
        position: "right",
      },
    ],
    series: [
      {
        name: "Email",
        type: "line",
        stack: "Total",
        areaStyle: {
          color: "rgb(220,232,246)",
        },
        lineStyle: {
          color: "#333",
          width: 1,
        },
        smooth: 0.6,
        symbol: "none",
        data: [120, 132, 101, 134, 90, 230, 210],
      },
      {
        name: "Union Ads",
        type: "line",
        stack: "Total",
        areaStyle: {
          color: "rgb(193,213,238)",
        },
        lineStyle: {
          color: "#333",
          width: 1,
        },
        symbol: "none",
        data: [220, 182, 191, 234, 290, 330, 310],
      },
      {
        name: "Video Ads",
        type: "line",
        stack: "Total",
        areaStyle: {
          color: "rgb(153,184,227)",
        },
        lineStyle: {
          color: "#333",
          width: 1,
        },
        smooth: 0.6,
        symbol: "none",
        data: [150, 232, 201, 154, 190, 330, 410],
      },
      {
        name: "Direct",
        type: "line",
        stack: "Total",
        areaStyle: {
          color: "rgb(106,155,214)",
        },
        lineStyle: {
          color: "#333",
          width: 1,
        },
        smooth: 0.6,
        symbol: "none",
        data: [320, 332, 301, 334, 390, 330, 320],
      },
      {
        name: "Search Engine",
        type: "line",
        stack: "Total",
        areaStyle: {
          color: "rgb(65,129,203)",
        },
        lineStyle: {
          color: "#333",
          width: 1,
        },
        smooth: 0.6,
        symbol: "none",
        data: [820, 932, 901, 934, 1290, 1330, 1200],
      },
      {
        name: "YA",
        type: "line",
        yAxisIndex: 1,
        data: [
          [0, 0, -5],
          [0, 0, -2.5],
          [0, 0, 2],
        ],
        markArea: {
          silent: true,
          label: {
            color: "#333",
            fontSize: 15,
          },
          data: [
            [
              {
                label: {
                  show: true,
                  position: "insideTopLeft",
                },
                itemStyle: {
                  color: "rgb(52,114,189)",
                },
              },
              {},
            ],
          ],
        },
      },
      {
        name: "own",
        type: "scatter",
        // @ts-ignore
        data: [null, null, 1211, null, null, null, null, null, null, null],
        color: "#333",
        symbol: "image://" + IconImg,
        symbolSize: 8,
        zlevel: 10,
      },
    ],
  }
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
  }, [])
  useEffect(() => {
    if (chartRef.current) {
      const chart = echarts.getInstanceByDom(chartRef.current)
      if (chart) chart.setOption(option)
    }
  }, [option])

  return <div style={{ width: "100%", height: "100%" }} ref={chartRef}></div>
}
