import {
  CaretRightOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons"
import { qaApiClient } from "@api/qa-api"
import {
  CurrentQaListAtom,
  CurrentQaTypeAtom,
  QaLasterResultAtom,
  QaStatusAtom,
  XRaySource,
  calibrationSource,
  firingSource,
  machinerySource,
  makeDefaultQaList,
  modalSource,
} from "@atoms/control/qa-atom"
import { D, O, pipe } from "@mobily/ts-belt"
import {
  BaseProcess,
  CalibrationProcess,
  MachineryProcess,
  ModelProcess,
  QaFailedState,
  QaProgress,
  QaState,
  QaStateSchema,
  QaTrendDataArray,
  SingleTrendDataResult,
  XRayProcess,
} from "@schema/control/qa-schema"
import style from "@styles/pages/control/control.module.scss"
import { Button, Modal, Progress, Table } from "antd"
import csn from "classnames"
import { useAtom } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useState } from "react"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { match } from "ts-pattern"
import { v4 as uuidv4 } from "uuid"
import {
  TrendChart,
  TrendItemBase,
  TrendItemData,
} from "@features/control/TrendChart.tsx"

interface DataType {
  key: string
  name: string
  percent: number
  desc: string
}

const bmdScaleDelta = 0.35

const bmdLowBase: TrendItemBase = {
  name: "低",
  base: 0.5,
  maxDelta: 0.05,
  idealDelta: 0.04,
  scaleDelta: bmdScaleDelta,
}

const bmdMidBase: TrendItemBase = {
  name: "中",
  base: 1,
  maxDelta: 0.05,
  idealDelta: 0.04,
  scaleDelta: bmdScaleDelta,
}

const bmdHighBase: TrendItemBase = {
  name: "高",
  base: 1.5,
  maxDelta: 0.05,
  idealDelta: 0.04,
  scaleDelta: bmdScaleDelta,
}

const tisScaleDelta = 5
const tisLowBase: TrendItemBase = {
  name: "肌肉",
  base: 8,
  maxDelta: 5,
  idealDelta: 4,
  scaleDelta: tisScaleDelta,
}

const tisMidBase: TrendItemBase = {
  name: "正常",
  base: 37,
  maxDelta: 5,
  idealDelta: 4,
  scaleDelta: tisScaleDelta,
}

const tisHighBase: TrendItemBase = {
  name: "脂肪",
  base: 61,
  maxDelta: 5,
  idealDelta: 4,
  scaleDelta: tisScaleDelta,
}
export const ControlInfo: FC<{
  qaId: string
  setQaId: (id: string) => void
  setDoubleEnergyImage: (id: any) => void
  setImageMask: (id: any) => void
}> = ({ qaId, setQaId, setDoubleEnergyImage, setImageMask }) => {
  const [qaStatus, setQaStatus] = useAtom(QaStatusAtom)

  return (
    <>
      {qaStatus === "init" || qaStatus === "finished" ? (
        <InfoComponent />
      ) : (
        <FiringComponent
          qaId={qaId}
          setQaId={setQaId}
          setDoubleEnergyImage={setDoubleEnergyImage}
          setImageMask={setImageMask}
        />
      )}
    </>
  )
}
const InfoComponent: FC<{}> = () => {
  const [qaResult, setQaResult] = useAtom(QaLasterResultAtom)
  const [qaTrends, setQaTrends] = useState<QaTrendDataArray>()

  useEffect(() => {
    qaApiClient
      .getQaTrendData()
      .then((v) => setQaTrends(v))
      .catch(console.log)
  }, [])

  useEffect(() => {
    const getQaResult = async () => {
      return qaApiClient.getLatestQaResult()
    }
    getQaResult()
      .then(setQaResult)
      .catch((err) => console.log(err))
  }, [])

  const bmdTrend = pipe(
    O.fromNullable(qaTrends),
    O.map((v) =>
      v.trend.flatMap((vv) => [
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.BoneDensity.Low.BMD,
        },
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.BoneDensity.Median.BMD - bmdScaleDelta,
        },
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.BoneDensity.High.BMD - bmdScaleDelta * 2,
        },
      ]),
    ),
    O.getWithDefault([] as TrendItemData[]),
  )

  const tissueTrend = pipe(
    O.fromNullable(qaTrends),
    O.map((v) =>
      v.trend.flatMap((vv) => [
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.TissuePercentage.Muscle,
        },
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.TissuePercentage.Tissue,
        },
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.TissuePercentage.Fat,
        },
      ]),
    ),
    O.getWithDefault([] as TrendItemData[]),
  )

  return (
    <div className={csn(style.controlInfo, "flex a-center")}>
      <div className={csn(style.group, "flex a-center")}>
        <div className={style.item}>
          <div className={style.img}>
            <TrendChart
              low={bmdLowBase}
              middle={bmdMidBase}
              high={bmdHighBase}
              trendData={bmdTrend}
            />
          </div>
          <div className={style.title}>骨密度趋势</div>
        </div>
        <div className={style.item}>
          <div className={style.img}>
            <TrendChart
              low={tisLowBase}
              middle={tisMidBase}
              high={tisHighBase}
              trendData={tissueTrend}
            />
          </div>
          <div className={style.title}>体成分趋势</div>
        </div>
      </div>
      <div className={style.result}>
        <div className={style.desc}>
          时间：
          {qaResult.qaDate
            ? DateTime.fromISO(qaResult.qaDate.toString()).toFormat("HH:mm:ss")
            : ""}
        </div>
        <div className={style.desc}>
          日期：
          {qaResult.qaDate
            ? DateTime.fromISO(qaResult.qaDate.toString()).toFormat(
                "yyyy-LL-dd",
              )
            : ""}
        </div>
        <div className={style.desc}>
          QA模块骨密度高：
          {qaResult.qaResult?.BoneDensity.High.BMD || " - "}g/cm²
        </div>
        <div className={style.desc}>
          QA模块骨密度中：{qaResult.qaResult?.BoneDensity.Median.BMD || " - "}
          g/cm²
        </div>
        <div className={style.desc}>
          QA模块骨密度低：{qaResult.qaResult?.BoneDensity.Low.BMD || " - "}g/cm²
        </div>
        <div className={style.desc}>
          高骨密度区偏差：
          {qaResult
            ? (
                ((qaResult.qaResult?.BoneDensity.High.BMD - 1.5) / 1.5) *
                100
              ).toFixed(2)
            : " - "}
          %
        </div>
        <div className={style.desc}>
          正常骨密度区偏差：
          {qaResult
            ? (
                ((qaResult.qaResult?.BoneDensity.Median.BMD - 1) / 1) *
                100
              ).toFixed(2)
            : " - "}
          %
        </div>
        <div className={style.desc}>
          低骨密度区偏差：
          {qaResult
            ? (
                ((qaResult.qaResult?.BoneDensity.Low.BMD - 0.5) / 0.5) *
                100
              ).toFixed(2)
            : " - "}
          %
        </div>
      </div>
    </div>
  )
}
const FiringComponent: FC<{
  qaId: string
  setQaId: (id: string) => void
  setDoubleEnergyImage: (id: any) => void
  setImageMask: (id: any) => void
}> = ({ qaId, setQaId, setDoubleEnergyImage, setImageMask }) => {
  const [qaList, setQaList] = useAtom(CurrentQaListAtom)
  const [qaType, setQaType] = useAtom(CurrentQaTypeAtom)
  const [qaStatus, setQaStatus] = useAtom(QaStatusAtom)
  const [errorOpen, setErrorOpen] = useState(false)
  const [firingSourceList, setFiringSource] = useState(firingSource())
  const [machinerySourceList, setMachinerySource] = useState(machinerySource())
  const [XRaySourceList, setXRaySource] = useState(XRaySource())
  const [calibrationSourceList, setCalibrationSource] =
    useState(calibrationSource())
  const [modalSourceList, setModalSource] = useState(modalSource())
  const [dataSource, setDataSource] =
    useState<Record<string, DataType>>(firingSource)
  const [failedMsg, setFailedMsg] = useState<QaFailedState | null>(null)

  useEffect(() => {
    return () => {
      setDoubleEnergyImage(undefined)
    }
  }, [])

  useEffect(() => {
    return () => {
      setDataSource(firingSource())
      setQaList(makeDefaultQaList())
      setFiringSource(firingSource())
      setMachinerySource(machinerySource())
      setXRaySource(XRaySource())
      setCalibrationSource(calibrationSource())
      setModalSource(modalSource())
    }
  }, [])

  // @ts-ignore
  const qaState$ = useServerEventsR("qa-state", QaStateSchema)
  useEffect(() => {
    const sub = qaState$.subscribe({
      next(v) {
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
            setQaList(Object.assign({}, qaList))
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
      },
      error(e) {
        console.error(e)
      },
    })
    return () => sub.unsubscribe()
  }, [qaState$])

  const changeBase = (vv: BaseProcess) => {
    firingSourceList["DbCheckProgress"].percent = vv.DbCheckProgress
    firingSourceList["ScannerCheckProgress"].percent = vv.ScannerCheckProgress
    firingSourceList["QaModelCheckProgress"].percent = vv.QaModelCheckProgress
    qaList["Base"].percent = vv.Total
    qaList["Base"].status = "active"
    if (vv.Total === 100) {
      qaList["Base"].status = "success"
    }

    setDataSource(Object.assign({}, firingSourceList))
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
    setDataSource(Object.assign({}, machinerySourceList))
  }

  const changeXRay = (vv: XRayProcess) => {
    XRaySourceList["TubeStateProgress"].percent = vv.TubeStateProgress
    XRaySourceList["DetectorStateProgress"].percent = vv.DetectorStateProgress
    qaList["XRay"].percent = vv.Total
    qaList["XRay"].status = "active"
    if (vv.Total === 100) {
      qaList["XRay"].status = "success"
    }
    setDataSource(Object.assign({}, XRaySourceList))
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
    setDataSource(Object.assign({}, calibrationSourceList))
  }

  const changeModel = (vv: ModelProcess) => {
    modalSourceList["BmdProgress"].percent = vv.BmdProgress
    modalSourceList["BmcProgress"].percent = vv.BmcProgress
    modalSourceList["AreaProgress"].percent = vv.AreaProgress
    modalSourceList["EdgeProgress"].percent = vv.EdgeProgress
    modalSourceList["BmdProgress"].desc =
      "高： " +
      vv.ModelResult?.Result.BoneDensity.High.BMD +
      "\xa0\xa0\xa0\xa0\xa0\xa0" +
      "中：" +
      vv.ModelResult?.Result.BoneDensity.Median.BMD +
      "\xa0\xa0\xa0\xa0\xa0\xa0" +
      "低：" +
      vv.ModelResult?.Result.BoneDensity.Low.BMD
    modalSourceList["BmcProgress"].desc =
      "高： " +
      vv.ModelResult?.Result.BoneDensity.High.BMC +
      "\xa0\xa0\xa0\xa0\xa0\xa0" +
      "中：" +
      vv.ModelResult?.Result.BoneDensity.Median.BMC +
      "\xa0\xa0\xa0\xa0\xa0\xa0" +
      "低：" +
      vv.ModelResult?.Result.BoneDensity.Low.BMC
    modalSourceList["AreaProgress"].desc =
      "高： " +
      vv.ModelResult?.Result.BoneDensity.High.Area +
      "\xa0\xa0\xa0\xa0\xa0\xa0" +
      "中：" +
      vv.ModelResult?.Result.BoneDensity.Median.Area +
      "\xa0\xa0\xa0\xa0\xa0\xa0" +
      "低：" +
      vv.ModelResult?.Result.BoneDensity.Low.Area
    qaList["Model"].percent = vv.Total
    qaList["Model"].status = "active"
    // console.log(
    //   "55555",
    //   vv.ModelResult?.DoubleEnergyImage,
    //   vv.ModelResult?.ImageMask,
    // )
    if (vv.ModelResult?.DoubleEnergyImage) {
      // console.log("294", vv.ModelResult)
      setDoubleEnergyImage(vv.ModelResult.DoubleEnergyImage)
    }
    if (vv.ModelResult?.ImageMask) {
      setImageMask(vv.ModelResult.ImageMask)
    }
    if (vv.Total === 100) {
      qaList["Model"].status = "success"
      setQaStatus("fired")
    }
    setDataSource(Object.assign({}, modalSourceList))
  }
  const columns = [
    {
      title: "项目",
      dataIndex: "name",
      key: "name",
      width: "33%",
    },
    {
      title: "状态",
      dataIndex: "percent",
      key: "percent",
      width: "33%",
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
              const stop = async () => {
                return await qaApiClient.stopQA(undefined, { params: { qaId } })
              }
              stop()
                .then(() => {
                  setQaId(uuidv4())
                })
                .catch((err) => {
                  console.log(err)
                })
            }}
          >
            确认
          </Button>,
        ]}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <ExclamationCircleOutlined
            className={csn(style.icon, style.errIcon)}
          />
          <div className={style.errTitle}>QA校验未通过，请联系工程师</div>
          <div className={csn(style.desc, style.errDesc)}>
            发生错误：{failedMsg?.ErrMsg}
          </div>
        </div>
      </Modal>
    </div>
  )
}
