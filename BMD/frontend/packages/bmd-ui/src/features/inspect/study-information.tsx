import { operatorApiClient } from "@api/operator-api"
import { patientApiClient } from "@api/patient-api"
import { studyApiClient } from "@api/study-api"
import {
  CurrentAgeAtom,
  CurrentSexAtom,
  currentAnalysisPatientAtom,
} from "@atoms/analysis/analysis-atom"
import { RefreshAtom } from "@atoms/patient/patient-atom"
import { ProtocolType, ProtocolTypeZh } from "@atoms/study/protocol-scan-atom"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import { OperatorItem } from "@schema/operator/operator-schema"
import {
  PatientStudyItem,
  RiskFactorItem,
  riskFactorItemMap,
} from "@schema/patient/patient-item-schema"
import { StudyItem } from "@schema/study/study-item-schema"
import style from "@styles/features/inspect/checking-information.module.scss"
import { Empty, message } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo, useState } from "react"
import { match } from "ts-pattern"

export const StudyInformation: FC<{
  studyId: string
  closeSpin: () => void
}> = ({ studyId, closeSpin }) => {
  const [patient, setPatient] = useAtom(currentAnalysisPatientAtom)
  const [study, setStudy] = useState<StudyItem>()
  const [operator, setOperator] = useState<OperatorItem>()
  const [, setCurrentAge] = useAtom(CurrentAgeAtom)
  const [, setCurrentSex] = useAtom(CurrentSexAtom)
  const patientRefresh = useAtomValue(RefreshAtom)

  useEffect(() => {
    const getStudyItem = async () => {
      return await studyApiClient.getStudyItem({ params: { id: studyId } })
    }
    getStudyItem()
      .then((data) => {
        setStudy(data)
        closeSpin()
      })
      .catch((err) => {
        closeSpin()
        message.error("获取病人信息失败", 2)
        console.log(err.message)
      })
  }, [studyId])

  useEffect(() => {
    if (!study?.operatorId) return
    const getOperatorItem = async () => {
      return await operatorApiClient.getOperator({
        params: { id: study.operatorId },
      })
    }
    getOperatorItem()
      .then((data) => {
        setOperator(data)
      })
      .catch((err) => console.log(err.message))
  }, [study])

  useEffect(() => {
    if (!study?.patientId) return
    const getPatientItem = async () => {
      return await patientApiClient.getPatient({
        params: { id: study.patientId },
      })
    }
    getPatientItem()
      .then((data) => {
        setPatient(data)
        setCurrentSex(data.currentSex)
      })
      .catch((err) => console.log(err.message))
  }, [study, patientRefresh])

  useEffect(() => {
    const result = pipe(
      patient,
      O.fromNullable,
      O.map((s) =>
        pipe(s.birthday, (s) =>
          Math.abs(DateTime.fromISO(s as any).diffNow("year").years),
        ),
      ),
      O.getWithDefault(0),
      F.toMutable,
    )
    setCurrentAge(result)
  }, [patient])

  const riskFactorList = useMemo(() => {
    return pipe(
      patient?.riskFactor,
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
  }, [patient, study])

  const name = study?.protocols?.flatMap((v) => v.protocolName)

  return (
    <div className={style.information}>
      <div className={style.theme}>检查信息</div>
      <div className={csn(style.info, "flex a-center wrap")}>
        <div className={csn(style.item, "flex")}>
          <div className={style.title}>姓名</div>
          <div className={style.desc}>{patient?.name}</div>
        </div>
        <div className={csn(style.item, "flex")}>
          <div className={style.title}>患者ID</div>
          <div
            className={csn(style.desc, "ellipsis")}
            title={patient?.externalId || ""}
          >
            {patient?.externalId}
          </div>
        </div>
        <div className={csn(style.item, "flex")}>
          <div className={style.title}>性别</div>
          <div className={style.desc}>
            {study?.patientSex === "Male"
              ? "男"
              : study?.patientSex === "Female"
                ? "女"
                : "其他"}
          </div>
        </div>
        <div className={csn(style.item, "flex")}>
          <div className={style.title}>年龄</div>
          <div className={style.desc}>{study?.patientAge}</div>
        </div>
        <div className={csn(style.item, "flex")}>
          <div className={style.title}>身高</div>
          <div className={style.desc}>
            {study?.patientHeight
              ? Math.floor(study?.patientHeight * 100) / 100
              : " - "}
            （cm）
          </div>
        </div>
        <div className={csn(style.item, "flex")}>
          <div className={style.title}>体重</div>
          <div className={style.desc}>
            {study?.patientWeight
              ? Math.floor(study?.patientWeight * 100) / 100
              : " - "}
            （kg）
          </div>
        </div>
      </div>
      <div className={style.riskBox}>
        <div className={csn(style.risk)} style={{ minHeight: "5rem" }}>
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
            {riskFactorList && riskFactorList.length === 0 ? (
              <Empty
                className={style.empty}
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            ) : (
              ""
            )}
          </div>
        </div>
      </div>
      <div className={csn(style.info, style.check, "flex wrap")}>
        <div className={csn(style.item, "flex")}>
          <div className={style.title}>检查项目</div>
          <div
            className={csn(style.desc, "ellipsis")}
            title={name ? name.toString() : "暂无"}
          >
            {name}
          </div>
        </div>
        <div className={csn(style.item, "flex")}>
          <div className={style.title}>检查ID</div>
          <div className={csn(style.desc, "ellipsis")} title={study?.id}>
            {study?.id}
          </div>
        </div>
        <div className={csn(style.item, "flex")}>
          <div className={style.title}>检查时间</div>
          <div className={style.desc}>
            {study?.createdAt
              ? DateTime.fromISO(study?.createdAt as any).toFormat("yyyy/LL/dd")
              : ""}
          </div>
        </div>
        <div className={csn(style.item, "flex")}>
          <div className={style.title}>检查医师</div>
          <div className={style.desc}>{operator?.name}</div>
        </div>
      </div>
    </div>
  )
}
