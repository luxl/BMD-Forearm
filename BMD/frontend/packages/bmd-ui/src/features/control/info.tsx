import { CaretRightOutlined } from "@ant-design/icons"
import {
  ControlStatusAtom,
  CurrentControlTypeAtom,
  CurrentControlListAtom,
  resetControlAtom,
  firingSource,
  machinerySource,
  XRaySource,
  calibrationSource,
  modalSource,
} from "@atoms/control/control-atom"
import { D, pipe } from "@mobily/ts-belt"
import {
  QaProgress,
  QaProgressSchema,
  QaStateSchema,
} from "@schema/control/control-schema"
import style from "@styles/pages/control/control.module.scss"
import { Progress, Table } from "antd"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { useServerEventsR } from "src/signalr/server-events-hook"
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
  const [currentType, setCurrenType] = useAtom(CurrentControlTypeAtom)
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)
  const [dataSource, setDataSource] = useState<Object>(firingSource)

  // @ts-ignore
  const qaState$ = useServerEventsR("qa-state", QaStateSchema)
  useEffect(() => {
    console.log("xxxx")
    const sub = qaState$.subscribe({
      next(v) {
        console.log(v)
      },
      error(e) {
        console.error(e)
      },
    })
    return () => sub.unsubscribe()
  }, [qaState$])

  // const analysisState$ = useServerEventsR("qa-state", QaProgressSchema)
  //
  // useEffect(() => {
  //   const sub = analysisState$.subscribe({
  //     next(v) {
  //       match<QaProgress>(v)
  //         .with({ Kind: "Base" }, (vv) => {
  //           firingSource["DbCheckProgress"].percent = vv.DbCheckProgress
  //           firingSource["ScannerCheckProgress"].percent =
  //             vv.ScannerCheckProgress
  //           firingSource["QaModelCheckProgress"].percent =
  //             vv.QaModelCheckProgress
  //           let pre = parseFloat(
  //             (
  //               (vv.DbCheckProgress +
  //                 vv.ScannerCheckProgress +
  //                 vv.QaModelCheckProgress) /
  //               3
  //             ).toFixed(2),
  //           )
  //           controlList["Base"].percent = pre
  //           controlList["Base"].status = "active"
  //           if (pre === 100) {
  //             controlList["Base"].status = "success"
  //           }
  //           setControlList(controlList)
  //           setDataSource(firingSource)
  //         })
  //         .with({ Kind: "Machinery" }, (vv) => {
  //           machinerySource["StopXRayProgress"].percent = vv.StopXRayProgress
  //           machinerySource["XMoveProgress"].percent = vv.XMoveProgress
  //           machinerySource["YMoveProgress"].percent = vv.YMoveProgress
  //           let pre = parseFloat(
  //             (
  //               (vv.StopXRayProgress + vv.XMoveProgress + vv.YMoveProgress) /
  //               3
  //             ).toFixed(2),
  //           )
  //           controlList["Machinery"].percent = pre
  //           controlList["Machinery"].status = "active"
  //           if (pre === 100) {
  //             controlList["Machinery"].status = "success"
  //           }
  //           setControlList(controlList)
  //           setDataSource(machinerySource)
  //         })
  //         .with({ Kind: "XRay" }, (vv) => {
  //           XRaySource["TubeStateProgress"].percent = vv.TubeStateProgress
  //           XRaySource["DetectorStateProgress"].percent =
  //             vv.DetectorStateProgress
  //           let pre = parseFloat(
  //             ((vv.TubeStateProgress + vv.DetectorStateProgress) / 2).toFixed(
  //               2,
  //             ),
  //           )
  //           controlList["XRay"].percent = pre
  //           controlList["XRay"].status = "active"
  //           if (pre === 100) {
  //             controlList["XRay"].status = "success"
  //           }
  //           setDataSource(XRaySource)
  //         })
  //         .with({ Kind: "Calibration" }, (vv) => {
  //           calibrationSource["HighBmdProgress"].percent = vv.HighBmdProgress
  //           calibrationSource["MidBmdProgress"].percent = vv.MidBmdProgress
  //           calibrationSource["LowBmdProgress"].percent = vv.LowBmdProgress
  //           calibrationSource["TsuMusProgress"].percent = vv.TsuMusProgress
  //           calibrationSource["TsuProgress"].percent = vv.TsuProgress
  //           calibrationSource["TsuFatProgress"].percent = vv.TsuFatProgress
  //           calibrationSource["TrendProgress"].percent = vv.TrendProgress
  //           let pre = parseFloat(
  //             (
  //               (vv.HighBmdProgress +
  //                 vv.MidBmdProgress +
  //                 vv.LowBmdProgress +
  //                 vv.TsuMusProgress +
  //                 vv.TsuProgress +
  //                 vv.TsuFatProgress +
  //                 vv.TrendProgress) /
  //               7
  //             ).toFixed(2),
  //           )
  //           controlList["Calibration"].percent = pre
  //           controlList["Calibration"].status = "active"
  //           if (pre === 100) {
  //             controlList["Calibration"].status = "success"
  //           }
  //           setControlList(controlList)
  //           setDataSource(calibrationSource)
  //         })
  //         .with({ Kind: "Model" }, (vv) => {
  //           modalSource["BmdProgress"].percent = vv.BmdProgress
  //           modalSource["BmcProgress"].percent = vv.BmcProgress
  //           modalSource["AreaProgress"].percent = vv.AreaProgress
  //           modalSource["EdgeProgress"].percent = vv.EdgeProgress
  //           let pre = parseFloat(
  //             (
  //               (vv.BmdProgress +
  //                 vv.BmcProgress +
  //                 vv.AreaProgress +
  //                 vv.EdgeProgress) /
  //               2
  //             ).toFixed(2),
  //           )
  //           controlList["Model"].percent = pre
  //           controlList["Model"].status = "active"
  //           if (pre === 100) {
  //             controlList["Model"].status = "success"
  //             setControlStatus("finished")
  //           }
  //           setDataSource(modalSource)
  //         })
  //         .otherwise(() => {
  //           // 出错
  //         })
  //       if (v.Kind !== currentType) {
  //         setCurrenType(v.Kind)
  //       }
  //     },
  //   })
  //   return () => sub.unsubscribe()
  // }, [
  //   analysisState$,
  //   firingSource,
  //   machinerySource,
  //   XRaySource,
  //   calibrationSource,
  //   modalSource,
  //   controlList,
  //   currentType,
  // ])

  return (
    <div className={csn(style.controlFiring, "flex a-center column")}>
      <div className={csn(style.top, "flex a-center")}>
        {pipe(controlList, D.values).map((v, i) => {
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
    </div>
  )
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
