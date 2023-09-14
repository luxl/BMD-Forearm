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

// 随访对比
export const FollowCharts: FC<{}> = () => {
  const chartRef = useRef<HTMLDivElement>(null)
  let option: EChartsOption
  option = {
    title: {
      text: "肌肉脂肪成分参考：全身评估",
      left: "center",
      textStyle: {
        fontSize: 14,
      },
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
      bottom: "8%",
      containLabel: true,
    },
    xAxis: [
      {
        name: "Age（years）",
        type: "category",
        boundaryGap: false,
        nameLocation: "middle",
        position: "bottom",
        nameTextStyle: {
          padding: [6, 0, 0, 0],
        },
        data: [20, 30, 40, 50, 60, 70, 80],
      },
    ],
    yAxis: [
      {
        type: "value",
        name: "组织（%脂肪）",
        axisLabel: {
          formatter: "{value} %",
        },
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
        name: "百分位数",
        type: "value",
        position: "right",
        min: 0,
        max: 90,
      },
    ],
    series: [
      {
        name: "Email",
        type: "line",
        stack: "Total",
        areaStyle: {
          color: "#f7b200",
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
          color: "#e7a200",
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
          color: "#d69200",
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
          color: "#c68200",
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
        name: "百分位数",
        type: "line",
        yAxisIndex: 1,
        data: [],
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
                  color: "#b57100",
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
        data: [null, null, 480, null, null, null, null, null, null, null],
        color: "#333",
        symbol: "image://" + IconImg,
        symbolSize: 10,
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
