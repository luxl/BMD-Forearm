import {
  CurrentPatientInfoAtom,
  CurrentStudyInfoAtom,
} from "@atoms/report/report-atom"
import { OperatorAtom } from "@atoms/user-atom"
import { F, O, pipe } from "@mobily/ts-belt"
import style from "@styles/pages/report/report.module.scss"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useMemo } from "react"

export const PatientInfo: FC<{}> = () => {
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const currentPatientInfo = useAtomValue(CurrentPatientInfoAtom)
  const operatorInfo = useAtomValue(OperatorAtom)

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
          <div
            className={csn(style.desc, " ellipsis")}
            title={currentPatientInfo?.externalId || ""}
          >
            {currentPatientInfo?.externalId}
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
          <div className={style.desc}>{operatorInfo?.department || "-"}</div>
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
