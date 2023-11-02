import NormalImg from "@assets/imgs/report/normal.png"
import OsteopeniaImg from "@assets/imgs/report/osteopenia.png"
import OsteoporosisImg from "@assets/imgs/report/osteoporosis.png"
import SevereOsteoporosisImg from "@assets/imgs/report/severe-osteoporosis.png"
import {
  CurrentPatientInfoAtom,
  CurrentStudyInfoAtom,
  ReportResultAtom,
  ReportTemplateAtom,
} from "@atoms/report/report-atom"
import { BMI } from "@features/analysis/bmi"
import { BMDAnalysisDataType } from "@features/analysis/bone-density-analysis"
import { ReportCharts } from "@features/echarts/report-charts"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import {
  AllPositionType,
  ForearmPositionType,
  ForearmPositionTypeMap,
  FullBodyPositionType,
  FullBodyPositionTypeMap,
  LateralSpinePositionType,
  LateralSpinePositionTypeMap,
  LeftFemurPositionType,
  LeftFemurPositionTypeMap,
  OrthopedicHipPositionType,
  OrthopedicHipPositionTypeMap,
  OrthostaticSpinePositionType,
  OrthostaticSpinePositionTypeMap,
} from "@schema/analysis/analysis-result-schema"
import {
  RiskFactorItem,
  riskFactorItemMap,
} from "@schema/patient/patient-item-schema"
import style from "@styles/pages/report/report.module.scss"
import { Empty } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo, useState } from "react"
import { match } from "ts-pattern"
import { PrintInfo } from "./print-other"

export const PrintNotTZ: FC<{
  params: { remarks: string; signature: string }
}> = ({ params }) => {
  const [reportResult, setReportResult] = useAtom(ReportResultAtom)
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const template = useAtomValue(ReportTemplateAtom)

  const imgList = useMemo(() => {
    return pipe(
      currentStudyInfo?.protocols,
      O.fromNullable,
      O.flatMap((s) => s.flatMap((v) => v.scans?.flatMap((r) => r.id))),
    )
  }, [reportResult, currentStudyInfo])

  const tableList = useMemo(() => {
    return pipe(
      currentStudyInfo?.protocols,
      O.fromNullable,
      O.flatMap((ss) =>
        ss.flatMap(
          (v) =>
            v.scans?.flatMap((r) => {
              const boneDensity = (reportResult[r.id]?.result as any)
                ?.BoneDensity
              const boneDensityKeys = boneDensity
                ? (pipe(boneDensity, D.keys) as AllPositionType[])
                : []
              let data: BMDAnalysisDataType[] = []
              for (let s of boneDensityKeys) {
                if (reportResult[r.id]?.result.Kind === "full-body-result") {
                  if (s === "WB")
                    data.push({
                      color: "",
                      key: s,
                      name:
                        // todo 未完成
                        LeftFemurPositionTypeMap[s as LeftFemurPositionType] ||
                        OrthostaticSpinePositionTypeMap[
                          s as OrthostaticSpinePositionType
                        ] ||
                        ForearmPositionTypeMap[s as ForearmPositionType] ||
                        LateralSpinePositionTypeMap[
                          s as LateralSpinePositionType
                        ] ||
                        OrthopedicHipPositionTypeMap[
                          s as OrthopedicHipPositionType
                        ] ||
                        FullBodyPositionTypeMap[s as FullBodyPositionType],
                      Area: boneDensity[s].Area,
                      BMD: boneDensity[s].BMD,
                      BMC: boneDensity[s].BMC,
                      Tvalue: boneDensity[s].Tvalue,
                      Zvalue: boneDensity[s].Zvalue,
                    })
                } else {
                  data.push({
                    color: "",
                    key: s,
                    name:
                      // todo 未完成
                      LeftFemurPositionTypeMap[s as LeftFemurPositionType] ||
                      OrthostaticSpinePositionTypeMap[
                        s as OrthostaticSpinePositionType
                      ] ||
                      ForearmPositionTypeMap[s as ForearmPositionType] ||
                      LateralSpinePositionTypeMap[
                        s as LateralSpinePositionType
                      ] ||
                      OrthopedicHipPositionTypeMap[
                        s as OrthopedicHipPositionType
                      ] ||
                      FullBodyPositionTypeMap[s as FullBodyPositionType],
                    Area: boneDensity[s].Area,
                    BMD: boneDensity[s].BMD,
                    BMC: boneDensity[s].BMC,
                    Tvalue: boneDensity[s].Tvalue,
                    Zvalue: boneDensity[s].Zvalue,
                  })
                }
              }
              return { data }
            }),
        ),
      ),
    )
  }, [reportResult, currentStudyInfo])

  return (
    <div className={style.notTz}>
      <div className={style.contentBox}>
        <PrintInfo />
        <div className={style.result}>
          <div className={style.title}>检测结果：</div>
          <div
            className={csn(
              style.list,
              "flex a-center",
              template.images ? "" : "hidden",
            )}
          >
            {imgList?.map((s) => {
              if (!s) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
              return (
                <div className={csn(style.item)} key={s}>
                  <img
                    className={style.img}
                    alt="暂无图片"
                    src={
                      "/api/ImageFormatTransform/scan/" + s + "/high-energy/png"
                    }
                  />
                </div>
              )
            })}
          </div>
          <div
            className={csn(
              style.tableList,
              tableList && tableList.length === 1 ? style.noneItem : "",
            )}
          >
            {tableList &&
              tableList?.map((v, k) => {
                return (
                  <div className={style.tableItem} key={k}>
                    <div className={csn(style.header, "flex a-end j-between")}>
                      <div className={style.td}>区域</div>
                      <div className={style.td}>骨密度值（g/cm²）</div>
                      <div className={style.td}>骨矿含量BMC</div>
                      <div className={style.td}>面积</div>
                    </div>
                    <div className={csn(style.body)}>
                      {v && v.data.length > 0 ? (
                        v?.data.map((v, i) => {
                          return (
                            <div
                              className={csn(
                                style.list,
                                "flex a-end j-between",
                              )}
                              key={i}
                            >
                              <div className={style.td}>{v.name || "-"}</div>
                              <div className={style.td}>
                                {v.BMD ? v.BMD.toFixed(3) : "-"}
                              </div>
                              <div className={style.td}>
                                {v.BMC ? v.BMC.toFixed(3) : "-"}
                              </div>
                              <div className={style.td}>
                                {v.Area ? v.Area.toFixed(3) : "-"}
                              </div>
                            </div>
                          )
                        })
                      ) : (
                        <Empty />
                      )}
                    </div>
                  </div>
                )
              })}
          </div>
        </div>
      </div>
      <div className={csn(style.result, style.bottom)}>
        <div
          className={csn(
            style.remarks,
            "flex",
            template?.remark ? "" : "hidden",
          )}
        >
          <div className={style.title}>备注：</div>
          <div className={style.desc}>
            {template?.remarkDesc || ""}
            {params.remarks}
          </div>
        </div>
        <div className={style.name}>姓名：{params.signature}</div>
      </div>
    </div>
  )
}
