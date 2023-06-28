import { FC, useEffect, useState } from "react";
import style from "@styles/features/inspect/checking-information.module.scss"
import csn from "classnames"
import { PatientStudyItem } from "@schema/patient/patient-item-schema";
import { protocolApiClient } from "@api/protocol-api";
import { patientApiClient } from "@api/patient-api";
import { operatorApiClient } from "@api/operator";
import { useAtom } from "jotai/react";
import { AllProtocolTemplateAtom } from "@atoms/study/protocol-scan-atom";

export const CheckingInformation: FC<{ patientId: string, }> = ({
  patientId,
}) => {
  const [patient, setPatient] = useState<PatientStudyItem>()
  const [allProtocol, setAllProtocol] = useAtom(AllProtocolTemplateAtom)

  useEffect(() => {
    const getStudyItem = async () => {
      return await patientApiClient.getPatient({ params: { id: patientId } })
    }
    getStudyItem().then(data => {
      setPatient(data)
    }).catch(err => console.log(err.message))
  }, [])

  return <div className={style.information}>
    <div className={style.theme}>检查信息</div>
    <div className={csn(style.info, "flex a-center wrap")}>
      <div className={csn(style.item, "flex")} >
        <div className={style.title}>姓名</div>
        <div className={style.desc}>{patient?.name}</div>
      </div>
      <div className={csn(style.item, "flex")}>
        <div className={style.title}>患者ID</div>
        <div className={csn(style.desc, "ellipsis")} title={patient?.id}>{patient?.id}</div>
      </div>
      <div className={csn(style.item, "flex")}>
        <div className={style.title}>性别</div>
        <div className={style.desc}>王二</div>
      </div>
      <div className={csn(style.item, "flex")} >
        <div className={style.title}>年龄</div>
        <div className={style.desc}>王二</div>
      </div>
      <div className={csn(style.item, "flex")}>
        <div className={style.title}>身高</div>
        <div className={style.desc}>王二</div>
      </div>
      <div className={csn(style.item, "flex")}>
        <div className={style.title}>体重</div>
        <div className={style.desc}>王二</div>
      </div>
    </div>
    <div className={csn(style.risk, "flex")}>
      <div className={style.title}>风险因素</div>
      <div className={csn(style.list, "flex wrap")}>
        {[1, 2, 3, 4, 5, 6, 6].map((v, i) => {
          return <div className={style.item} key={i}>腰椎脆性骨折</div>
        })}
      </div>
    </div>
    <div className={csn(style.info, style.check, "flex wrap")}>
      {[1, 1, 1, 1].map((v, i) => {
        return (<div className={csn(style.item, "flex")} key={i}>
          <div className={style.title}>检查项目</div>
          <div className={style.desc}>李伯清</div>
        </div>)
      })}
    </div>
  </div >
}