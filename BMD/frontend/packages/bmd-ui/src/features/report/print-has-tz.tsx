import {
  CurrentStudyInfoAtom,
  ReportResultAtom,
  ReportTemplateAtom,
} from "@atoms/report/report-atom"
import { ProtocolType, ProtocolTypeZh } from "@atoms/study/protocol-scan-atom"
import { BMDAnalysisDataType } from "@features/analysis/bone-density-analysis"
import { ReportCharts } from "@features/echarts/report-charts"
import { D, O, pipe } from "@mobily/ts-belt"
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
import style from "@styles/pages/report/report.module.scss"
import { Empty } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { FC, useMemo } from "react"
import { match } from "ts-pattern"
import { PrintInfo } from "./print-other"

export const PrintHasTZ: FC<{
  params: { remarks: string; signature: string }
}> = ({ params }) => {
  const [reportResult, setReportResult] = useAtom(ReportResultAtom)
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const template = useAtomValue(ReportTemplateAtom)

  const list = useMemo(() => {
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
              return {
                id: r.id,
                protocolId: v.protocolId,
                scanType: r.type,
                table: data,
              }
            }),
        ),
      ),
    )
  }, [reportResult, currentStudyInfo])

  return (
    <div className={style.hasTz}>
      <div className={style.contentBox}>
        <PrintInfo />
        <div className={style.result}>
          <div className={style.title}>检测结果：</div>
          <div className={style.list}>
            {list?.map((v) => {
              if (!v) return
              const notTz = match(v.scanType)
                .with(
                  "Hand",
                  "OrthopedicKnee",
                  "OrthopedicHip",
                  "LateralSpine",
                  () => false,
                )
                .otherwise(() => true)
              return (
                <div className={csn(style.item, "flex")} key={v.id}>
                  <div
                    className={csn(style.img, template?.images ? "" : "hidden")}
                  >
                    <img
                      alt="暂无图片"
                      src={
                        "/api/ImageFormatTransform/scan/" +
                        v.id +
                        "/high-energy/png"
                      }
                    />
                  </div>
                  <div
                    className={csn(
                      notTz ? style.echarts : "hidden",
                      template?.echarts ? "" : "hidden",
                      v.scanType === "FullBody" ? "hidden" : "",
                    )}
                  >
                    <ReportCharts
                      currentScanId={(v && v.id) || ""}
                      typeName={
                        v.scanType
                          ? ProtocolTypeZh[v.scanType as ProtocolType] + ""
                          : ""
                      }
                    />
                  </div>
                  <div className={style.table}>
                    <div className={csn(style.header, "flex a-end j-between")}>
                      <div className={style.td}>区域</div>
                      <div className={style.td}>骨密度值（g/cm²）</div>
                      <div className={notTz ? style.td : "hidden"}>
                        年轻成人T-值评分
                      </div>
                      <div className={notTz ? style.td : "hidden"}>
                        与正常同龄人的Z-值评分
                      </div>
                      <div className={!notTz ? style.td : "hidden"}>
                        骨矿含量BMC
                      </div>
                      <div className={!notTz ? style.td : "hidden"}>面积</div>
                    </div>
                    <div className={csn(style.body)}>
                      {v.table.length > 0 ? (
                        v.table.map((s, i) => {
                          return (
                            <div
                              className={csn(
                                style.list,
                                "flex a-end j-between",
                              )}
                              key={i}
                            >
                              <div className={style.td}>{s?.name || "-"}</div>
                              <div className={style.td}>
                                {s?.BMD ? s.BMD.toFixed(3) : "-"}
                              </div>
                              <div className={notTz ? style.td : "hidden"}>
                                {s.Tvalue ? s.Tvalue.toFixed(3) : "-"}
                              </div>
                              <div className={notTz ? style.td : "hidden"}>
                                {s.Zvalue ? s.Zvalue.toFixed(3) : "-"}
                              </div>
                              <div className={!notTz ? style.td : "hidden"}>
                                {s.BMC ? s.BMC.toFixed(3) : "-"}
                              </div>
                              <div className={!notTz ? style.td : "hidden"}>
                                {s.Area ? s.Area.toFixed(3) : "-"}
                              </div>
                            </div>
                          )
                        })
                      ) : (
                        <Empty />
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className={csn(style.result, style.bottom)}>
        <div className={csn(style.remarks, "flex", template?.remark)}>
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
