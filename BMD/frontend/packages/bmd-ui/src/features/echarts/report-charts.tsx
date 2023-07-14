import * as echarts from "echarts";
import React, { useEffect, useRef } from 'react';
import type { ECharts } from "echarts"
import { init, getInstanceByDom } from "echarts";

type EChartsOption = echarts.EChartsOption;

export default function ReportCharts() {
  const chartRef = useRef<HTMLDivElement>(null);
  let option: EChartsOption;
  option = {
    title: {
      text: "骨密度仪参考：腰椎1",
      left: 'center',
      textStyle: {
        fontSize: 9,
      },
    },
    tooltip: {
      show: true,
      trigger: 'axis',
      axisPointer: {
        type: 'line'
      },
    },
    xAxis: {
      min: 20,
      type: 'value',
      nameLocation: "middle",
      position: "bottom",
      interval: 10,
      splitLine: {
        show: false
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
      left: '25px',
      right: '20px',
      bottom: '20px',
      top: '20px',
    },
    yAxis: [
      // @ts-ignore
      {
        type: "value",
        min: 0.433,
        splitLine: {
          show: false,
        },
        axisLine: {
          show: true,
        },
        axisPointer: {
          snap: true
        },
        axisTick: {
          show: true,
        },
        boundaryGap: false,
      },
      {
        min: -5,
        max: 2,
        type: 'value',
        position: 'right',
        splitLine: {
          show: false
        },
        minorTick: {
          show: true,
          splitNumber: 2,
        },
      }
    ],
    series: [
      {
        name: 'HIGH',
        type: 'line',
        symbol: "none",
        data: [
          [20, 1.156], [25, 1.156], [30, 1.156], [35, 1.156], [40, 1.156], [45, 1.156],
          [50, 1.033], [55, 0.973], [60, 0.898], [65, 0.853], [70, 0.785], [75, 0.778],
          [80, 0.771], [85, 0.765], [90, 0.760], [95, 0.71], [100, 0.680]],
      },
      {
        name: 'MIDDLE',
        type: 'line',
        symbol: "none",
        data: [
          [20, 0.992], [25, 0.992], [30, 0.992], [35, 0.992], [40, 0.992], [45, 0.992],
          [50, 0.900], [55, 0.850], [60, 0.850], [65, 0.800], [70, 0.750], [75, 0.700],
          [80, 0.650], [85, 0.600], [90, 0.580], [95, 0.500], [100, 0.480]],
      },
      {
        name: 'LOW',
        type: 'line',
        symbol: "none",
        data: [
          [20, 0.852], [25, 0.852], [30, 0.852], [35, 0.852], [40, 0.852], [45, 0.852],
          [50, 0.810], [55, 0.790], [60, 0.750], [65, 0.700], [70, 0.680], [75, 0.620],
          [80, 0.560], [85, 0.500], [90, 0.480], [95, 0.470], [100, 0.460]],

      },
      {
        name: "YA",
        type: "line",
        yAxisIndex: 1,
        data: [[0, 0, -5], [0, 0, -4], [0, 0, -3], [0, 0, -2], [0, 0, -1]],
        markArea: {
          silent: true,
          label: {
            color: '#333',
            fontSize: 10
          },
          data: [
            [{
              yAxis: -5,
              label: {
                show: true,
                position: "insideBottomLeft",
              },
              itemStyle: {
                color: 'rgb(255,0,0)',
                opacity: 0.8,
              },
            }, {
              yAxis: -4
            }],
            [{
              yAxis: -4,
              label: {
                show: true,
                position: "insideLeft",

              },
              itemStyle: {
                color: 'rgb(255,129,0)',
                opacity: 0.8,
              },
            }, {
              yAxis: -3,
            }],
            [{
              yAxis: -3,
              label: {
                show: true,
                position: "insideLeft",

              },
              itemStyle: {
                color: 'rgb(255,255,0)',
                opacity: 0.8,
              },
            }, {
              yAxis: -2,
            }],
            [{
              yAxis: -2,
              label: {
                show: true,
                position: "insideLeft",

              },
              itemStyle: {
                color: 'rgb(0,255,0)',
                opacity: 0.8,
              },
            }, {
              yAxis: -1,
            }],
            [{
              yAxis: -1,
              label: {
                show: true,
                position: "insideTopLeft",
              },
              itemStyle: {
                color: 'rgb(0,129,0)',
                opacity: 0.8,
              }
            }, {
              yAxis: 2,
            }],
          ]
        },
      },
      {
        name: 'own',
        type: 'scatter',
        data: [[60, 0.660]],
        color: "#2563A5",
        symbol: "roundRect",
        symbolSize: 8,
      }
    ],
  };
  useEffect(() => {
    // Initialize chart
    let chart: ECharts | undefined;
    if (chartRef.current !== null) {
      chart = init(chartRef.current);
    }
    function resizeChart() {
      chart?.resize();
    }
    window.addEventListener("resize", resizeChart);

    // Return cleanup function
    return () => {
      chart?.dispose();
      window.removeEventListener("resize", resizeChart);
    };
  }, []);
  useEffect(() => {
    if (chartRef.current !== null) {
      const chart = getInstanceByDom(chartRef.current);
      if (chart)
        chart.setOption(option);
    }
  }, [option]);

  return <div style={{ width: "160px", height: "120px" }} ref={chartRef}></div>
}

