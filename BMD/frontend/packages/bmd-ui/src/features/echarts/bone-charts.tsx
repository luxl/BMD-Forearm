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
  MarkAreaComponent,
  LineChart,
  ScatterChart,
  CanvasRenderer,
  UniversalTransition,
])

type EChartsOption = echarts.ComposeOption<
  ScatterSeriesOption | LineSeriesOption
>

// 骨密度分析
export const BoneCharts: FC<{}> = () => {
  const chartRef = useRef<HTMLDivElement>(null)
  let option: EChartsOption
  option = {
    title: {
      text: "左侧股骨：颈（骨密度）",
      left: "center",
      textStyle: {
        fontSize: 14,
      },
    },
    tooltip: {
      show: false,
    },

    toolbox: {
      feature: {
        saveAsImage: {},
      },
    },
    emphasis: {
      disabled: true,
    },
    grid: {
      left: "5%",
      right: "2%",
      bottom: "8%",
      containLabel: true,
    },
    xAxis: [
      {
        type: "category",
        boundaryGap: false,
        data: [
          20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100,
        ],
      },
    ],
    yAxis: [
      {
        type: "value",
        name: "BMD （g/cm2）",
        min: 0,
        max: 5,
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
        min: -5,
        max: 2,
        name: "YA T值",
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
        name: "own",
        type: "scatter",
        // @ts-ignore
        data: [null, null, 2.111, null, null, null, null, null, null, null],
        color: "#333",
        symbol: "image://" + IconImg,
        symbolSize: 8,
        zlevel: 10,
      },
      {
        name: "Email",
        type: "line",
        stack: "Total",
        showSymbol: false,
        lineStyle: {
          color: "#333",
          width: 1,
        },
        emphasis: {
          focus: "series",
        },
        data: [
          1.156, 1.156, 1.156, 1.156, 1.156, 1.156, 1.033, 0.973, 0.898, 0.853,
          0.785, 0.778, 0.771, 0.765, 0.76, 0.71, 0.68,
        ],
      },
      {
        name: "Union Ads",
        type: "line",
        showSymbol: false,
        stack: "Total",
        lineStyle: {
          color: "#333",
          width: 1,
        },
        areaStyle: {
          color: "RGB(0,255,255)",
          opacity: 1,
        },

        emphasis: {
          focus: "series",
        },
        data: [
          0.992, 0.992, 0.992, 0.992, 0.992, 0.992, 0.9, 0.85, 0.85, 0.8, 0.75,
          0.7, 0.65, 0.6, 0.58, 0.5, 0.48,
        ],
      },
      {
        name: "Union Ads",
        type: "line",
        showSymbol: false,
        stack: "Total",
        lineStyle: {
          color: "#333",
          width: 1,
        },
        areaStyle: {
          opacity: 1,
          color: "RGB(0,255,255)",
        },
        emphasis: {
          focus: "series",
        },
        data: [
          0.852, 0.852, 0.852, 0.852, 0.852, 0.852, 0.81, 0.79, 0.75, 0.7, 0.68,
          0.62, 0.56, 0.5, 0.48, 0.47, 0.46,
        ],
      },

      {
        name: "YA",
        type: "line",
        yAxisIndex: 1,
        data: [],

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
                  color: "rgb(255,0,0)",
                  opacity: 0.8,
                  borderWidth: 1,
                  borderColor: "balck",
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
                  color: "rgb(255,129,0)",
                  opacity: 0.8,
                  borderWidth: 1,
                  borderColor: "balck",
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
                  color: "rgb(255,255,0)",
                  opacity: 0.8,
                  borderWidth: 1,
                  borderColor: "balck",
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
                  color: "rgb(0,255,0)",
                  opacity: 0.8,
                  borderWidth: 1,
                  borderColor: "balck",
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
                  color: "rgb(0,129,0)",
                  opacity: 0.8,
                  borderWidth: 1,
                  borderColor: "black",
                },
              },
              {
                yAxis: 2,
              },
            ],
          ],
        },
      },
    ],
  }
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
  }, [])
  useEffect(() => {
    if (chartRef.current) {
      const chart = echarts.getInstanceByDom(chartRef.current)
      if (chart) chart.setOption(option)
    }
  }, [option])

  return <div style={{ width: "100%", height: "100%" }} ref={chartRef}></div>
}
