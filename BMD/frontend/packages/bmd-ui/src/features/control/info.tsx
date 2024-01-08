import { CaretRightOutlined } from "@ant-design/icons"
import {
  CalibrationSourceAtom,
  CurrentQaListAtom,
  CurrentQaTypeAtom,
  FiringSourceAtom,
  MachinerySourceAtom,
  ModalSourceAtom,
  QaStatusAtom,
  XRaySourceAtom,
  resetControlAtom,
} from "@atoms/control/qa-atom"
import { D, pipe } from "@mobily/ts-belt"
import {
  BaseProcess,
  CalibrationProcess,
  MachineryProcess,
  ModelProcess,
  QaFailedState,
  QaProgress,
  QaState,
  QaStateSchema,
  XRayProcess,
} from "@schema/control/qa-schema"
import style from "@styles/pages/control/control.module.scss"
import { Button, Modal, Progress, Table } from "antd"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { match } from "ts-pattern"

interface DataType {
  key: string
  name: string
  percent: number
  desc: string
}

export const ControlInfo: FC<{}> = () => {
  const [qaStatus, setQaStatus] = useAtom(QaStatusAtom)
  const reset = useSetAtom(resetControlAtom)

  return (
    <>
      {qaStatus === "init" || qaStatus === "finished" ? (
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
  const [qaList, setQaList] = useAtom(CurrentQaListAtom)
  const [qaType, setQaType] = useAtom(CurrentQaTypeAtom)
  const [qaStatus, setQaStatus] = useAtom(QaStatusAtom)
  const [errorOpen, setErrorOpen] = useState(false)
  const [firingSourceList] = useAtom(FiringSourceAtom)
  const [machinerySourceList] = useAtom(MachinerySourceAtom)
  const [XRaySourceList] = useAtom(XRaySourceAtom)
  const [calibrationSourceList] = useAtom(CalibrationSourceAtom)
  const [modalSourceList] = useAtom(ModalSourceAtom)
  const [dataSource, setDataSource] =
    useState<Record<string, DataType>>(firingSourceList)
  const [failedMsg, setFailedMsg] = useState<QaFailedState | null>(null)

  // @ts-ignore
  const qaState$ = useServerEventsR("qa-state", QaStateSchema)

  useEffect(() => {
    const sub = qaState$.subscribe({
      next(v) {
        console.log(v)
        match<QaState>(v)
          .with({ State: "DoingQa" }, (item) => {
            match<QaProgress | null>(item.QaProgress)
              .with({ Kind: "Base" }, (vv) => {
                changeBase(vv)
              })
              .with({ Kind: "Machinery" }, (vv) => {
                changeMachinery(vv)
              })
              .with({ Kind: "XRay" }, (vv) => {
                changeXRay(vv)
              })
              .with({ Kind: "Calibration" }, (vv) => {
                changeCalibration(vv)
              })
              .with({ Kind: "Model" }, (vv) => {
                changeModel(vv)
              })
              .otherwise(() => {})
          })
          .with({ State: "QaSucceed" }, (item) => {
            setQaType("")
            setQaStatus("fired")
          })
          .with({ State: "QaFailed" }, (item) => {
            setFailedMsg(item)
            setErrorOpen(true)
          })
          .otherwise((vv) => console.log(vv))
        setQaList(qaList)
      },
      error(e) {
        console.error(e)
      },
    })
    return () => sub.unsubscribe()
  }, [
    qaState$,
    firingSourceList,
    machinerySourceList,
    XRaySourceList,
    calibrationSourceList,
    modalSourceList,
    qaList,
  ])

  const changeBase = (vv: BaseProcess) => {
    firingSourceList["DbCheckProgress"].percent = vv.DbCheckProgress
    firingSourceList["ScannerCheckProgress"].percent = vv.ScannerCheckProgress
    firingSourceList["QaModelCheckProgress"].percent = vv.QaModelCheckProgress
    qaList["Base"].percent = vv.Total
    qaList["Base"].status = "active"
    if (vv.Total === 100) {
      qaList["Base"].status = "success"
    }
    setDataSource(firingSourceList)
  }

  const changeMachinery = (vv: MachineryProcess) => {
    machinerySourceList["StopXRayProgress"].percent = vv.StopXRayProgress
    machinerySourceList["XMoveProgress"].percent = vv.XMoveProgress
    machinerySourceList["YMoveProgress"].percent = vv.YMoveProgress
    qaList["Machinery"].percent = vv.Total
    qaList["Machinery"].status = "active"
    if (vv.Total === 100) {
      qaList["Machinery"].status = "success"
    }
    setDataSource(machinerySourceList)
  }

  const changeXRay = (vv: XRayProcess) => {
    XRaySourceList["TubeStateProgress"].percent = vv.TubeStateProgress
    XRaySourceList["DetectorStateProgress"].percent = vv.DetectorStateProgress
    qaList["XRay"].percent = vv.Total
    qaList["XRay"].status = "active"
    if (vv.Total === 100) {
      qaList["XRay"].status = "success"
    }
    setDataSource(XRaySourceList)
  }

  const changeCalibration = (vv: CalibrationProcess) => {
    calibrationSourceList["HighBmdProgress"].percent = vv.HighBmdProgress
    calibrationSourceList["MidBmdProgress"].percent = vv.MidBmdProgress
    calibrationSourceList["LowBmdProgress"].percent = vv.LowBmdProgress
    calibrationSourceList["TsuMusProgress"].percent = vv.TsuMusProgress
    calibrationSourceList["TsuProgress"].percent = vv.TsuProgress
    calibrationSourceList["TsuFatProgress"].percent = vv.TsuFatProgress
    calibrationSourceList["TrendProgress"].percent = vv.TrendProgress
    qaList["Calibration"].percent = vv.Total
    qaList["Calibration"].status = "active"
    if (vv.Total === 100) {
      qaList["Calibration"].status = "success"
    }
    setDataSource(calibrationSourceList)
  }

  const changeModel = (vv: ModelProcess) => {
    modalSourceList["BmdProgress"].percent = vv.BmdProgress
    modalSourceList["BmcProgress"].percent = vv.BmcProgress
    modalSourceList["AreaProgress"].percent = vv.AreaProgress
    modalSourceList["EdgeProgress"].percent = vv.EdgeProgress
    qaList["Model"].percent = vv.Total
    qaList["Model"].status = "active"
    if (vv.Total === 100) {
      qaList["Model"].status = "success"
      setQaStatus("finished")
    }
    setDataSource(firingSourceList)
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
        return (
          <Progress
            type="circle"
            status={
              percent === 100
                ? "success"
                : percent === 0
                  ? "normal"
                  : failedMsg
                    ? "exception"
                    : "active"
            }
            percent={percent}
            size={32}
          />
        )
      },
    },
    {
      title: "详细信息",
      dataIndex: "desc",
      key: "desc",
      render: (desc: string, record: DataType) => {
        return <div>{record.percent >= 100 ? desc : ""}</div>
      },
    },
  ]

  return (
    <div className={csn(style.controlFiring, "flex a-center column")}>
      <div className={csn(style.top, "flex a-center")}>
        {pipe(qaList, D.values).map((v, i) => {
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
          dataSource={pipe(dataSource, D.values)}
          columns={columns}
          pagination={false}
        />
      </div>
      {/* 错误提示 */}
      <Modal
        title=""
        width={560}
        className={style.modal}
        open={errorOpen}
        centered
        closeIcon={false}
        cancelText={null}
        footer={[
          <Button
            key="ok"
            className={style.btn}
            type="primary"
            onClick={() => {
              setQaStatus("init")
              setQaType("")
              setErrorOpen(false)
            }}
          >
            确认
          </Button>,
        ]}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <div className={style.desc}>发生错误：{failedMsg?.ErrMsg}</div>
        </div>
      </Modal>
    </div>
  )
}
