import { operatorApiClient } from "@api/operator-api"
import {
  CurrentPatientInfoAtom,
  CurrentStudyInfoAtom,
} from "@atoms/control/control-atom"
import { F, O, pipe } from "@mobily/ts-belt"
import { OperatorItem } from "@schema/operator/operator-schema"
import style from "@styles/pages/report/report.module.scss"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useState, useMemo } from "react"

export const Info: FC<{}> = () => {
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const currentPatientInfo = useAtomValue(CurrentPatientInfoAtom)
  const [operatorInfo, setOperatorInfo] = useState<OperatorItem | null>(null)

  useEffect(() => {
    if (currentStudyInfo?.operatorId) {
      const getOperator = async () => {
        return await operatorApiClient.getOperator({
          params: { id: currentStudyInfo.operatorId },
        })
      }
      getOperator()
        .then(setOperatorInfo)
        .catch((err) => console.log(err.message))
    }
  }, [currentStudyInfo])

  const projectName = useMemo(() => {
    return pipe(
      currentStudyInfo?.protocols,
      O.flatMap((s) => s.flatMap((v) => v.scans?.flatMap((i) => i.name))),
      F.toMutable,
    )
  }, [currentStudyInfo])

  return (
    <div className={style.information}>
      <div className={style.theme}>检查信息</div>
      <div className={csn(style.list)}>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>患者姓名</div>
          <div className={csn(style.desc)}>{currentPatientInfo?.name}</div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>患者ID</div>
          <div className={csn(style.desc, " ellipsis")}>
            {currentPatientInfo?.id}
          </div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>检查项目名称</div>
          <div className={style.desc}>
            {projectName ? projectName.join(" + ") : "-"}
          </div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>检查项目名称</div>
          <div className={style.desc}>
            {projectName ? projectName.join(" + ") : "-"}
          </div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>检查登记时间</div>
          <div className={style.desc}>
            {currentStudyInfo && currentStudyInfo.createdAt
              ? DateTime.fromISO(
                  currentStudyInfo.createdAt.toString(),
                ).toFormat("yyyy-LL-dd hh:mm:ss")
              : "-"}
          </div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>检查科室</div>
          <div className={style.desc}>骨质疏松症诊疗中心</div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>检查技师</div>
          <div className={style.desc}>{operatorInfo?.name}</div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>工号</div>
          <div className={style.desc}>{operatorInfo?.workId}</div>
        </div>
      </div>
    </div>
  )
}
