import { deviceApiClient } from "@api/devide-api"
import { patientApiClient } from "@api/patient-api"
import { protocolApiClient } from "@api/protocol-api"
import { studyApiClient } from "@api/study-api"
import AtypicalFemurFractureIcon from "@assets/icons/body-parts/AtypicalFemurFracture.svg"
import BiFemurIcon from "@assets/icons/body-parts/BiFemur.svg"
import ForearmIcon from "@assets/icons/body-parts/Forearm.svg"
import FullBodyIcon from "@assets/icons/body-parts/FullBody.svg"
import HandIcon from "@assets/icons/body-parts/Hand.svg"
import LateralSpineIcon from "@assets/icons/body-parts/LateralSpine.svg"
import LeftFemurIcon from "@assets/icons/body-parts/LeftFemur.svg"
import OrthopedicHipIcon from "@assets/icons/body-parts/OrthopedicHip.svg"
import OrthopedicKneeIcon from "@assets/icons/body-parts/OrthopedicKnee.svg"
import OrthostaticSpineIcon from "@assets/icons/body-parts/OrthostaticSpine.svg"
import RightFemurIcon from "@assets/icons/body-parts/RightFemur.svg"
import RightHandIcon from "@assets/icons/body-parts/RightHand.svg"
import RightOrthopedicHipIcon from "@assets/icons/body-parts/RightOrthopedicHip.svg"
import RightOrthopedicKneeIcon from "@assets/icons/body-parts/RightOrthopedicKnee.svg"
import SmallAnimalIcon from "@assets/icons/body-parts/SmallAnimal.svg"
import { AllProtocolTemplateAtom } from "@atoms/study/protocol-scan-atom"
import {
  IsMachineResetAtom,
  OperatorAtom,
  OperatorListAtom,
} from "@atoms/user-atom"
import { ProtocolSelect } from "@features/inspect/create-inspect/protocol-select"
import { ScanStepItem, StepLine } from "@features/inspect/scan-queue.tsx"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import {
  PatientStudyItem,
  RiskFactorItem,
  riskFactorItemMap,
} from "@schema/patient/patient-item-schema"
import { protocolTemplate } from "@schema/protocol/protocol-schema"
import style from "@styles/pages/inspect/create-inspect.module.scss"
import { Button, Empty, Modal, Select, Spin, message } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai/react"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo, useState } from "react"
import { P, match } from "ts-pattern"
import { useDebounceCallback } from "usehooks-ts"
import { v4 as uuidv4 } from "uuid"
import { useLocation } from "wouter"

export const CreateInspect: FC<{ patientId: string }> = ({ patientId }) => {
  const [location, setLocation] = useLocation()
  const [patientData, setPatientData] = useState<PatientStudyItem>()
  const [dateTime, setDateTime] = useState(DateTime.now())
  const [studyId, setStudyId] = useState(uuidv4())
  const [protocolId, setProtocolId] = useState("")
  const [protocolList, setProtocolList] = useState<protocolTemplate>([])
  const [operatorId, setOperatorId] = useState("")
  const operatorList = useAtomValue(OperatorListAtom)
  const [allProtocol, setAllProtocol] = useAtom(AllProtocolTemplateAtom)
  const operator = useAtomValue(OperatorAtom)
  const isMachineReset = useAtomValue(IsMachineResetAtom)

  useEffect(() => {
    operator?.id && setOperatorId(operator.id)
  }, [operator])
  useEffect(() => {
    const getAllProtocol = async () => {
      return await protocolApiClient.getAllProtocolTemplate()
    }
    getAllProtocol()
      .then((data) => {
        data = data.filter((s) => s.name !== "儿童")
        setProtocolList(data)
        setAllProtocol(data)
      })
      .catch((err) => console.log(err.message))
    const getStudyItem = async () => {
      return await patientApiClient.getPatient({ params: { id: patientId } })
    }
    getStudyItem()
      .then((data) => {
        setPatientData(data)
      })
      .catch((err) => console.log(err.message))
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setDateTime(DateTime.now())
    }, 1000)
    return () => {
      clearInterval(timer)
    }
  }, [dateTime])

  const age = useMemo(() => {
    const result = pipe(
      patientData,
      O.fromNullable,
      O.map((s) =>
        pipe(s.birthday, (s) =>
          Math.abs(DateTime.fromISO(s as any).diffNow("year").years),
        ),
      ),
      O.getWithDefault(0),
      F.toMutable,
    )
    return match(result >= 1)
      .with(true, () => Math.floor(result) + "（year）")
      .otherwise(() => Math.floor(result) + "（month）")
  }, [patientData])

  const riskFactorList = useMemo(() => {
    return pipe(
      patientData?.riskFactor,
      O.fromNullable,
      O.map((s) =>
        pipe(
          s,
          D.mapWithKey((k, v) =>
            v === true ? riskFactorItemMap[k as RiskFactorItem] : null,
          ),
          D.values,
          A.filter((s) => s !== null),
        ),
      ),
      F.toMutable,
    )
  }, [patientData])

  const operatorListOptions = useMemo(() => {
    return pipe(
      operatorList,
      O.fromNullable,
      O.map((s) =>
        s.map((v) => ({ value: v.id, label: v.name + " - " + v.workId })),
      ),
      O.getWithDefault([] as { value: string; label: string }[]),
      F.toMutable,
    )
  }, [operatorList])

  const stepList = useMemo(() => {
    return pipe(
      protocolList,
      O.fromNullable,
      O.map((s) => s.filter((v) => v.id === protocolId)),
      O.map((s) =>
        s.map(
          (v) =>
            v.scans?.map((scan) => ({
              id: v.id,
              title: scan.scan?.name + "",
              type: scan.scan.scanType,
              status: "created" as "success" | "pending" | "created",
              isLine: false,
              isCurrent: false,
            })),
        ),
      ),
      O.getWithDefault([] as any),
      A.deepFlat,
      F.toMutable,
    )
  }, [protocolId])

  const scanNames = useMemo(() => {
    return pipe(
      protocolList,
      O.fromNullable,
      O.map((s) => s.filter((v) => v.id === protocolId)),
      O.map((s) => s.flatMap((v) => v.name) + ""),
      O.getWithDefault("-"),
      F.toMutable,
    )
  }, [protocolId])

  const selectProtocol = (id: string) => {
    setProtocolId(id)
  }
  const protocolIds = useMemo(() => {
    return pipe(
      protocolList,
      A.flatMap((s) => s.id),
      F.toMutable,
    )
  }, [protocolList])

  const onCheckReset = () => {
    match(isMachineReset)
      .with(false, () => {
        Modal.confirm({
          title: "即将进行设备复位",
          width: 560,
          centered: true,
          className: "logoutModalBox resetModalBox",
          content: "注意：执行复位操作前请保证设备周围无人员或障碍物",
          okText: "复位",
          onOk: () => {
            return new Promise((resolve, reject) => {
              setTimeout(() => {
                deviceApiClient
                  .resetTableAndArm(undefined)
                  .then(() => {
                    resolve("复位成功")
                  })
                  .catch(reject)
              }, 2000)
            })
              .then(() => {
                message.success("复位成功，开始检查！")
                onStart()
              })
              .catch(() => message.error("复位失败，请重试"))
          },
          onCancel: () => {},
        })
      })
      .otherwise(onStart)
  }
  const onStart = () => {
    if (!operatorId) return message.info("请选择医师")
    const addStudy = async () => {
      return await studyApiClient.addStudyInspect({
        id: studyId,
        operatorId,
        patientId,
      })
    }
    addStudy()
      .then(async () => {
        await protocolApiClient
          .bindProtocolAndStudy(undefined, {
            params: { id: studyId, protocolId },
          })
          .then((p) => {
            setLocation(
              "/inspect/patient/" +
                patientId +
                "/study/" +
                studyId +
                "/protocol/" +
                p.id,
            )
          })
          .catch((err) => {
            setStudyId(uuidv4())
            console.log(err.message)
            message.error("绑定失败")
          })
      })
      .catch((err) => {
        console.log(err.message)
        message.error("绑定检查失败")
      })
  }
  const onStartDebounced = useDebounceCallback(onCheckReset, 300)

  return (
    <Spin
      size="large"
      tip="加载中..."
      spinning={protocolList.length > 0 ? false : true}
    >
      <div className={csn(style.main, "flex")}>
        <div className={style.protocol}>
          <div className={style.theme}>选择检查项目</div>
          <div className={csn(style.bodyContent, "flex")}>
            <ProtocolSelect
              protocolId={protocolId}
              onChange={selectProtocol}
              protocolIds={protocolIds}
            />
            <div className={csn(style.list)}>
              {protocolList.map((v, i) => {
                return (
                  <div
                    className={csn(
                      style.item,
                      protocolId === v.id ? style.active : "",
                      "flex a-center",
                    )}
                    key={i}
                    onClick={() => {
                      setProtocolId(v.id)
                    }}
                  >
                    <div className={style.icon}>
                      {match(v.scans.map((s) => s.scan.scanType).join(""))
                        .with(
                          P.union(
                            P.string.includes("LeftFemurRightFemur"),
                            P.string.includes("RightFemurLeftFemur"),
                          ),
                          () => <BiFemurIcon />,
                        )
                        .with(P.string.includes("LeftFemur"), () => (
                          <LeftFemurIcon />
                        ))
                        .with(P.string.includes("RightFemur"), () => (
                          <RightFemurIcon />
                        ))
                        .with(P.string.includes("LateralSpine"), () => (
                          <LateralSpineIcon />
                        ))
                        .with(P.string.includes("LeftOrthopedicKnee"), () => (
                          <OrthopedicKneeIcon />
                        ))
                        .with(P.string.includes("RightOrthopedicKnee"), () => (
                          <RightOrthopedicKneeIcon />
                        ))
                        .with(P.string.includes("FullBody"), () => (
                          <FullBodyIcon />
                        ))
                        .with(P.string.includes("SmallAnimal"), () => (
                          <SmallAnimalIcon />
                        ))
                        .with(P.string.includes("LeftRightForearm"), () => (
                          <ForearmIcon />
                        ))
                        .with(P.string.includes("LeftForearm"), () => (
                          <ForearmIcon />
                        ))
                        .with(P.string.includes("RightForearm"), () => (
                          <ForearmIcon />
                        ))
                        .with(P.string.includes("LeftHand"), () => <HandIcon />)
                        .with(P.string.includes("RightHand"), () => (
                          <RightHandIcon />
                        ))
                        .with(P.string.includes("LeftOrthopedicHip"), () => (
                          <OrthopedicHipIcon />
                        ))
                        .with(P.string.includes("RightOrthopedicHip"), () => (
                          <RightOrthopedicHipIcon />
                        ))
                        .with(P.string.includes("OrthostaticSpine"), () => (
                          <OrthostaticSpineIcon />
                        ))
                        .with(P.string.includes("WaterModel"), () => (
                          <OrthostaticSpineIcon />
                        ))
                        .with(
                          P.string.includes("AtypicalFemurFracture"),
                          () => <AtypicalFemurFractureIcon />,
                        )
                        .otherwise(() => (
                          <LeftFemurIcon />
                        ))}
                    </div>
                    <div className={style.title}>{v.name}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        <div className={style.preview}>
          <div className={style.previewList}>
            <div className={style.theme}>检查预览</div>
            <div className={style.previewItem}>
              <div className={csn(style.info, "flex a-center wrap")}>
                <div className={csn(style.item, "flex a-center j-between")}>
                  <div className={style.title}>姓名</div>
                  <div className={style.desc}>
                    {patientData?.name}
                    {parseInt(age) <= 20 ? "（儿童）" : ""}
                  </div>
                </div>
                <div className={csn(style.item, "flex a-center j-between")}>
                  <div className={style.title}>患者ID</div>
                  <div
                    className={csn(style.desc, "ellipsis")}
                    title={patientData?.id}
                  >
                    {patientData?.id}
                  </div>
                </div>
                <div className={csn(style.item, "flex a-center j-between")}>
                  <div className={style.title}>性别</div>
                  <div className={style.desc}>
                    {patientData?.currentSex === "Male"
                      ? "男"
                      : patientData?.currentSex === "Female"
                        ? "女"
                        : "其他"}
                  </div>
                </div>
                <div className={csn(style.item, "flex a-center j-between")}>
                  <div className={style.title}>年龄</div>
                  <div className={style.desc}>{age}</div>
                </div>
                <div className={csn(style.item, "flex a-center j-between")}>
                  <div className={style.title}>身高</div>
                  <div className={style.desc}>
                    {patientData?.currentHeight
                      ? Math.floor(patientData.currentHeight * 10) / 10 +
                        "（cm）"
                      : "-"}
                  </div>
                </div>
                <div className={csn(style.item, "flex a-center j-between")}>
                  <div className={style.title}>体重</div>
                  <div className={style.desc}>
                    {patientData?.currentWeight
                      ? Math.floor(patientData.currentWeight * 10) / 10 +
                        "（kg）"
                      : "-"}
                  </div>
                </div>
              </div>
              <div className={csn(style.risk, "flex")}>
                <div className={style.title}>风险因素</div>
                <div className={csn(style.list, "flex wrap")}>
                  {riskFactorList
                    ? riskFactorList.map((v, i) => {
                        return (
                          <div className={style.item} key={i}>
                            {v}
                          </div>
                        )
                      })
                    : ""}
                  {riskFactorList?.length === 0 ? (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  ) : (
                    ""
                  )}
                </div>
              </div>
              <div className={csn(style.doctor, "flex a-center wrap")}>
                <div className={csn(style.item, "flex a-center j-between")}>
                  <div className={style.title}>检查项目</div>
                  <div
                    className={csn(style.desc, "ellipsis")}
                    title={scanNames}
                  >
                    {scanNames}
                  </div>
                </div>
                <div className={csn(style.item, "flex a-center j-between")}>
                  <div className={style.title}>检查ID</div>
                  <div className={csn(style.desc, "ellipsis")} title={studyId}>
                    {studyId}
                  </div>
                </div>
                <div className={csn(style.item, "flex a-center j-between")}>
                  <div className={style.title}>检查时间</div>
                  <div className={style.desc}>
                    {dateTime.toFormat("yyyy/LL/dd HH:mm:ss ")}
                  </div>
                </div>
                <div className={csn(style.item, "flex a-center j-between")}>
                  <div className={style.title}>检查医师</div>
                  <div className={style.desc}>
                    <Select
                      placeholder="请选择医生"
                      style={{ width: 120 }}
                      value={operatorId}
                      onChange={(e) => setOperatorId(e)}
                      options={operatorListOptions}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className={style.scan}>
            <div className={style.theme}>扫描队列</div>
            <div className={style.dateLine}>
              <StepLine
                stepList={stepList as ScanStepItem[]}
                isShowStatus={false}
              />
            </div>
          </div>
          <div className={csn(style.btns, "flex a-center j-center")}>
            <Button
              className={style.btn}
              size="large"
              onClick={() => setLocation("/patient-list")}
            >
              放弃检查
            </Button>
            <Button
              className={style.btn}
              size="large"
              type="primary"
              disabled={protocolId === ""}
              onClick={onStartDebounced}
            >
              开始检查
            </Button>
          </div>
        </div>
      </div>
    </Spin>
  )
}
