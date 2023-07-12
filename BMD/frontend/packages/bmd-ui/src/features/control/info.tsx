import { CaretRightOutlined } from "@ant-design/icons"
import { ControlItem, ControlStatusAtom, CurrentControlItemAtom, CurrentControlListAtom, CurrentTitle, TimerListAtom, resetControlAtom } from "@atoms/control/control-atom"
import style from "@styles/pages/control/control.module.scss"
import { Progress, Table } from "antd"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { match } from "ts-pattern"


export const ControlInfo: FC<{}> = () => {
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)
  const reset = useSetAtom(resetControlAtom)

  return <>
    {controlStatus === "init" ? <InfoComponent /> : <FiringComponent />}
  </>
}
const InfoComponent: FC<{}> = () => {
  return <div className={csn(style.controlInfo, "flex a-center")}>
    <div className={style.item}>
      <div className={style.img}></div>
      <div className={style.title}>图标名称</div>
    </div>
    <div className={style.item}>
      <div className={style.img}></div>
      <div className={style.title}>图标名称</div>
    </div>
  </div>
}
const FiringComponent: FC<{}> = () => {
  const [list, setList] = useAtom(CurrentControlListAtom)
  const [currentItem, setCurrentItem] = useAtom(CurrentControlItemAtom)
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)
  const [dataSource, setDataSource] = useState(machinerySource)
  const [timerList, setTimerList] = useAtom(TimerListAtom)

  useEffect(() => {
    if (controlStatus === "finished") return
    match(currentItem)
      .with("启动", () => {
        if (list[0]) {
          changeList({ item: list[0], index: 0, title: "机械" })
          setDataSource(machinerySource)
        }
      })
      .with("机械", () => {
        if (list[1]) {
          changeList({ item: list[1], index: 1, title: "X射线/探测器" })
          setDataSource(XRaySource)
        }
      })
      .with("X射线/探测器", () => {
        if (list[2]) {
          changeList({ item: list[2], index: 2, title: "校准" })
          setDataSource(calibrationSource)
        }
      })
      .with("校准", () => {
        if (list[3]) {
          changeList({ item: list[3], index: 3, title: "模型" })
          setDataSource(modalSource)
        }
      })
      .with("模型", () => {
        if (list[4]) {
          changeList({ item: list[4], index: 4, title: "完成" })
        }
      })
      .otherwise(() => { })
  }, [currentItem, controlStatus])

  const changeList = (
    { item, index, title }:
      { item: ControlItem, index: number, title: CurrentTitle }
  ) => {
    item.status = "active"
    let timer = setInterval(() => {
      item.percent += 1
      if (item.percent >= 100 && timer) {
        clearInterval(timer)
        item.status = "success"
        item.percent = 100
        setCurrentItem(title)
        if (title === "完成") {
          setControlStatus("finished")
          setTimerList([])
        }
      }
      list[index] = item
      setList([...list])
    }, 50)
    timerList.push(timer)
    setTimerList(timerList)
  }

  return <div className={csn(style.controlFiring, "flex a-center column")}>
    <div className={csn(style.top, "flex a-center")}>
      {list.map((v, i) => {
        return <div className={csn(style.item, v.status === "active" ?
          style.active : v.status === "success" ? style.finished : ""
        )} key={i}>
          <div className="flex a-center">
            <Progress type="circle" percent={v.percent} size={160} status={v.status} />
            <div className={style.icon}><CaretRightOutlined /></div>
          </div>
          <div className={style.title}>{v.title}</div>
        </div>
      })}
    </div>
    <div className={style.bottom}>
      <Table size="middle" dataSource={dataSource} columns={columns} pagination={false} />
    </div>
  </div>
}
const columns = [
  {
    title: '项目',
    dataIndex: 'name',
    key: 'name',
  },
  {
    title: '状态',
    dataIndex: 'percent',
    key: 'percent',
    render: (percent: number) => {
      return <Progress type="circle" percent={percent} size={32} />
    }
  },
  {
    title: '详细信息',
    dataIndex: 'desc',
    key: 'desc',
  },
]
const machinerySource = [
  {
    key: '1',
    name: 'X线束停止',
    percent: 100,
    desc: '用于表示详细信息的说明提示，通常信息较长',
  },
  {
    key: '2',
    name: '横向距离',
    percent: 30,
    desc: '用于表示详细信息的说明提示，通常信息较长',
  },
  {
    key: '3',
    name: '纵向距离',
    percent: 0,
    desc: '用于表示详细信息的说明提示，通常信息较长',
  },
  {
    key: '4',
    name: '内容填充',
    percent: 0,
    desc: '用于表示详细信息的说明提示，通常信息较长',
  },
]
const XRaySource = [
  {
    key: '1',
    name: 'X线束开始',
    percent: 100,
    desc: '用于表示详细信息的说明提示，通常信息较长',
  },
  {
    key: '2',
    name: 'X线束结束',
    percent: 2,
    desc: '用于表示详细信息的说明提示，通常信息较长',
  },
]
const calibrationSource = [
  {
    key: '1',
    name: '校准开始',
    percent: 20,
    desc: '用于表示详细信息的说明提示，通常信息较长',
  },
  {
    key: '2',
    name: '校准停止',
    percent: 0,
    desc: '用于表示详细信息的说明提示，通常信息较长',
  },
]
const modalSource = [
  {
    key: '1',
    name: '发送命令',
    percent: 80,
    desc: '命令回复/主动消息',
  },
]

