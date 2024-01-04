import { CaretRightOutlined } from "@ant-design/icons"
import {
  ControlItem,
  ControlStatusAtom,
  CurrentControlItemAtom,
  CurrentControlListAtom,
  CurrentTitle,
  TimerListAtom,
  resetControlAtom,
} from "@atoms/control/control-atom"
import style from "@styles/pages/control/control.module.scss"
import { Progress, Table } from "antd"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { match } from "ts-pattern"

export const ControlInfo: FC<{}> = () => {
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)
  const reset = useSetAtom(resetControlAtom)

  return (
    <>
      {controlStatus === "init" || controlStatus === "finished" ? (
        <InfoComponent />
      ) : (
        <FiringComponent />
      )}
    </>
  )
}
const InfoComponent: FC<{}> = () => {
  return (
    <div className={csn(style.controlInfo, "flex a-center")}>
      <div className={csn(style.group, "flex a-center")}>
        <div className={style.item}>
          <div className={style.img}></div>
          <div className={style.title}>图标名称</div>
        </div>
        <div className={style.item}>
          <div className={style.img}></div>
          <div className={style.title}>图标名称</div>
        </div>
      </div>
      <div className={style.result}>
        <div className={style.desc}>时间：18:19:57</div>
        <div className={style.desc}>日期：2023-12-20</div>
        <div className={style.desc}>QA模块骨密度：0.985g/cm²</div>
        <div className={style.desc}>偏差：-.92%</div>
      </div>
    </div>
  )
}
const FiringComponent: FC<{}> = () => {
  const [controlList, setControlList] = useAtom(CurrentControlListAtom)
  const [currentItem, setCurrentItem] = useAtom(CurrentControlItemAtom)
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)
  const [dataSource, setDataSource] = useState(firingSource)
  const [timerList, setTimerList] = useAtom(TimerListAtom)
  const [projectItemIndex, setProjectItemIndex] = useState(0)

  useEffect(() => {
    if (controlStatus === "fired") return
    match(currentItem)
      .with("start", () => {
        if (controlList[0]) {
          controlItemChange({
            item: controlList[0],
            index: 0,
            status: "mechanical",
          })
        }
      })
      .with("mechanical", () => {
        if (controlList[1]) {
          controlItemChange({
            item: controlList[1],
            index: 1,
            status: "X-ray/detector",
          })
        }
      })
      .with("X-ray/detector", () => {
        if (controlList[2]) {
          controlItemChange({
            item: controlList[2],
            index: 2,
            status: "calibration",
          })
        }
      })
      .with("calibration", () => {
        if (controlList[3]) {
          controlItemChange({
            item: controlList[3],
            index: 3,
            status: "model",
          })
        }
      })
      .with("model", () => {
        if (controlList[4]) {
          controlItemChange({
            item: controlList[4],
            index: 4,
            status: "completed",
          })
        }
      })
      .otherwise(() => {})
  }, [currentItem, controlStatus])

  useEffect(() => {
    let item = dataSource[projectItemIndex]
    match(projectItemIndex)
      .with(0, () => {
        if (item) projectItemChange(item, 0, 50 / dataSource.length)
      })
      .with(1, () => {
        if (item) projectItemChange(item, 1, 50 / dataSource.length)
      })
      .with(2, () => {
        if (item) projectItemChange(item, 2, 50 / dataSource.length)
      })
      .with(3, () => {
        if (item) projectItemChange(item, 3, 50 / dataSource.length)
      })
      .with(4, () => {
        if (item) projectItemChange(item, 4, 50 / dataSource.length)
      })
      .with(5, () => {
        if (item) projectItemChange(item, 5, 50 / dataSource.length)
      })
      .with(6, () => {
        if (item) projectItemChange(item, 6, 50 / dataSource.length)
      })
      .otherwise(() => {})
  }, [currentItem, projectItemIndex])

  const projectItemChange = (
    item: {
      key: string
      name: string
      percent: number
      desc: string
    },
    index: number,
    date: number,
  ) => {
    let num = item.percent
    let timer1 = setInterval(() => {
      num += 1
      dataSource[index]!.percent = num
      if (num >= 100) {
        clearInterval(timer1)
        setProjectItemIndex(index + 1)
        dataSource[index]!.percent = 100
      }
      setDataSource([...dataSource])
    }, date)
    timerList.push(timer1)
    setTimerList(timerList)
  }

  const controlItemChange = ({
    item,
    index,
    status,
  }: {
    item: ControlItem
    index: number
    status: CurrentTitle
  }) => {
    item.status = "active"
    let timer = setInterval(() => {
      item.percent += 1
      if (item.percent >= 100 && timer) {
        clearInterval(timer)
        item.status = "success"
        item.percent = 100
        setCurrentItem(status)
        setProjectItemIndex(0)
        match(status)
          .with("mechanical", () => setDataSource(machinerySource))
          .with("X-ray/detector", () => setDataSource(XRaySource))
          .with("calibration", () => setDataSource(calibrationSource))
          .with("model", () => setDataSource(modalSource))
          .otherwise(() => {})
        if (status === "completed") {
          setControlStatus("fired")
          setTimerList([])
        }
      }
      controlList[index] = item

      setControlList([...controlList])
    }, 50)
    timerList.push(timer)
    setTimerList(timerList)
  }

  return (
    <div className={csn(style.controlFiring, "flex a-center column")}>
      <div className={csn(style.top, "flex a-center")}>
        {controlList.map((v, i) => {
          return (
            <div
              className={csn(
                style.item,
                v.status === "active"
                  ? style.active
                  : v.status === "success"
                    ? style.finished
                    : "",
              )}
              key={i}
            >
              <div className="flex a-center">
                <Progress
                  type="circle"
                  percent={v.percent}
                  size={160}
                  status={v.status}
                />
                <div className={style.icon}>
                  <CaretRightOutlined />
                </div>
              </div>
              <div className={style.title}>{v.title}</div>
            </div>
          )
        })}
      </div>
      <div className={style.bottom}>
        <Table
          size="middle"
          dataSource={dataSource}
          columns={columns}
          pagination={false}
        />
      </div>
    </div>
  )
}

const firingSource = () => {
  return [
    {
      key: "1",
      name: "数据库确认",
      percent: 0,
      desc: "",
    },
    {
      key: "2",
      name: "扫描仪自检",
      percent: 0,
      desc: "",
    },
    {
      key: "3",
      name: "QA模块搜寻",
      percent: 0,
      desc: "",
    },
  ]
}
const machinerySource = () => {
  return [
    {
      key: "1",
      name: "X线束停止",
      percent: 0,
      desc: "",
    },
    {
      key: "2",
      name: "横向距离",
      percent: 0,
      desc: "",
    },
    {
      key: "3",
      name: "纵向距离",
      percent: 0,
      desc: "",
    },
  ]
}

const XRaySource = () => {
  return [
    {
      key: "1",
      name: "球管状态",
      percent: 0,
      desc: "",
    },
    {
      key: "2",
      name: "探测器状态",
      percent: 0,
      desc: "",
    },
  ]
}
const calibrationSource = () => {
  return [
    {
      key: "1",
      name: "骨密度高",
      percent: 0,
      desc: "",
    },
    {
      key: "2",
      name: "骨密度中",
      percent: 0,
      desc: "",
    },
    {
      key: "3",
      name: "骨密度低",
      percent: 0,
      desc: "",
    },
    {
      key: "4",
      name: "组织肌肉比",
      percent: 0,
      desc: "",
    },
    {
      key: "5",
      name: "组织",
      percent: 0,
      desc: "",
    },
    {
      key: "6",
      name: "组织脂肪比",
      percent: 0,
      desc: "",
    },
    {
      key: "7",
      name: "趋势分析",
      percent: 0,
      desc: "",
    },
  ]
}
const modalSource = () => {
  return [
    {
      key: "1",
      name: "骨密度",
      percent: 0,
      desc: "",
    },
    {
      key: "2",
      name: "骨矿含量",
      percent: 0,
      desc: "",
    },
    {
      key: "3",
      name: "面积",
      percent: 0,
      desc: "",
    },
    {
      key: "4",
      name: "边缘检测",
      percent: 0,
      desc: "",
    },
  ]
}
const columns = [
  {
    title: "项目",
    dataIndex: "name",
    key: "name",
  },
  {
    title: "状态",
    dataIndex: "percent",
    key: "percent",
    render: (percent: number) => {
      return <Progress type="circle" percent={percent} size={32} />
    },
  },
  {
    title: "详细信息",
    dataIndex: "desc",
    key: "desc",
  },
]
