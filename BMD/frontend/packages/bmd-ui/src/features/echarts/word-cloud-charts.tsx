import * as echarts from "echarts"
import "echarts-wordcloud"
import { UniversalTransition } from "echarts/features"
import { CanvasRenderer } from "echarts/renderers"
import { FC, useEffect, useRef } from "react"
import IconImg from "@assets/imgs/echarts/wordCloud.png"

// 词云图
export const WordCloudCharts: FC<{}> = () => {
  const chartRef = useRef<HTMLDivElement>(null)
  let keyWords = [
    { name: "股骨干和颈之间角度:20", value: 1 },
    { name: "颈皮质比率：33%", value: 1 },
    { name: "距骨皮质比率：33%", value: 3 },
    { name: "颈皮质宽度：22mm", value: 4 },
    { name: "距骨皮质宽度：22mm", value: 3.4 },
    { name: "股骨干皮质比率", value: 3 },
    { name: "股骨干皮质宽度", value: 2 },
    { name: "股骨颈最小宽度", value: 1 },
  ]
  let maskImage = new Image()
  maskImage.src = IconImg
  let option = {
    series: [
      {
        type: "wordCloud",
        shape: "pentagon",
        sizeRange: [14, 14],
        rotationRange: [0, 0],
        rotationStep: 45,
        gridSize: 8,
        maskImage: maskImage,
        keepAspect: true,
        drawOutOfBound: false,
        textStyle: {
          fontFamily: "sans-serif",
          fontWeight: "bold",
          color: function () {
            return (
              "rgb(" +
              [
                Math.floor(Math.random() * 160),
                Math.floor(Math.random() * 160),
                Math.floor(Math.random() * 160),
              ].join(",") +
              ")"
            )
          },
        },
        emphasis: {
          focus: "self",

          textStyle: {
            textShadowBlur: 10,
            textShadowColor: "#333",
          },
        },
        data: keyWords,
      },
    ],
  }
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
      chart?.dispose()
      window.removeEventListener("resize", resizeChart)
    }
  }, [])
  useEffect(() => {
    if (chartRef.current) {
      const chart = echarts.getInstanceByDom(chartRef.current)
      if (chart) {
        maskImage.onload = function () {
          // @ts-ignore
          option.series[0].maskImage
          chart.setOption(option)
        }
      }
    }
  }, [option])

  return <div style={{ width: "100%", height: "100%" }} ref={chartRef}></div>
}
