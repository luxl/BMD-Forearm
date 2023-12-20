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
    <>{controlStatus === "init" ? <InfoComponent /> : <FiringComponent />}</>
  )
}
const InfoComponent: FC<{}> = () => {
  return (
    <div className={csn(style.controlInfo, "flex a-center")}>
      <div className={style.item}>
        <div className={style.img}></div>
        <div className={style.title}>图标名称</div>
      </div>
      <div className={style.item}>
        <div className={style.img}></div>
        <div className={style.title}>图标名称</div>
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
    if (controlStatus === "finished") return
    match(currentItem)
      .with("启动", () => {
        if (controlList[0]) {
          controlItemChange({ item: controlList[0], index: 0, title: "机械" })
        }
      })
      .with("机械", () => {
        if (controlList[1]) {
          controlItemChange({
            item: controlList[1],
            index: 1,
            title: "X射线/探测器",
          })
        }
      })
      .with("X射线/探测器", () => {
        if (controlList[2]) {
          controlItemChange({ item: controlList[2], index: 2, title: "校准" })
        }
      })
      .with("校准", () => {
        if (controlList[3]) {
          controlItemChange({ item: controlList[3], index: 3, title: "模型" })
        }
      })
      .with("模型", () => {
        if (controlList[4]) {
          controlItemChange({ item: controlList[4], index: 4, title: "完成" })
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
    title,
  }: {
    item: ControlItem
    index: number
    title: CurrentTitle
  }) => {
    item.status = "active"
    let timer = setInterval(() => {
      item.percent += 1
      if (item.percent >= 100 && timer) {
        clearInterval(timer)
        item.status = "success"
        item.percent = 100
        setCurrentItem(title)
        setProjectItemIndex(0)
        match(title)
          .with("机械", () => setDataSource(machinerySource))
          .with("X射线/探测器", () => setDataSource(XRaySource))
          .with("校准", () => setDataSource(calibrationSource))
          .with("模型", () => setDataSource(modalSource))
          .otherwise(() => {})
        if (title === "完成") {
          setControlStatus("finished")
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
      name: "X线束停止",
      percent: 0,
      desc: "用于表示详细信息的说明提示，通常信息较长",
    },
    {
      key: "2",
      name: "横向距离",
      percent: 0,
      desc: "用于表示详细信息的说明提示，通常信息较长",
    },
    {
      key: "3",
      name: "纵向距离",
      percent: 0,
      desc: "用于表示详细信息的说明提示，通常信息较长",
    },
    {
      key: "4",
      name: "内容填充",
      percent: 0,
      desc: "用于表示详细信息的说明提示，通常信息较长",
    },
  ]
}
const machinerySource = () => {
  return [
    {
      key: "1",
      name: "机械调整位置",
      percent: 0,
      desc: "用于表示详细信息的说明提示，通常信息较长",
    },
    {
      key: "2",
      name: "机械摆动",
      percent: 0,
      desc: "用于表示详细信息的说明提示，通常信息较长",
    },
  ]
}

const XRaySource = () => {
  return [
    {
      key: "1",
      name: "X线束开始",
      percent: 0,
      desc: "用于表示详细信息的说明提示，通常信息较长",
    },
    {
      key: "2",
      name: "X线束结束",
      percent: 0,
      desc: "用于表示详细信息的说明提示，通常信息较长",
    },
  ]
}
const calibrationSource = () => {
  return [
    {
      key: "1",
      name: "校准开始",
      percent: 0,
      desc: "用于表示详细信息的说明提示，通常信息较长",
    },
    {
      key: "2",
      name: "校准停止",
      percent: 0,
      desc: "用于表示详细信息的说明提示，通常信息较长",
    },
  ]
}
const modalSource = () => {
  return [
    {
      key: "1",
      name: "发送命令",
      percent: 0,
      desc: "命令回复/主动消息",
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
