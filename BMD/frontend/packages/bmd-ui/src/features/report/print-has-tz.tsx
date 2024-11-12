import {
  CurrentStudyInfoAtom,
  ReportResultAtom,
  ReportTemplateAtom,
} from "@atoms/report/report-atom"
import { ProtocolType, ProtocolTypeZh } from "@atoms/study/protocol-scan-atom"
import {
  BMDAnalysisDataType,
  toAysDataType,
} from "@features/analysis/bone-density-analysis"
import { ReportCharts } from "@features/echarts/report-charts"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import { AnalysisResult } from "@schema/analysis/analysis-result-schema"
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
              const rr = pipe(
                reportResult[r.id]?.result,
                O.map((s) => {
                  return match<AnalysisResult, BMDAnalysisDataType[]>(s)
                    .with({ Kind: "orthostatic-spine-result" }, (v) =>
                      pipe(
                        v.BoneDensity,
                        D.keys,
                        A.filter((a) => {
                          // filter ignored spines
                          if (!v.IgnoredSpines) {
                            return true
                          }
                          return pipe(
                            v.IgnoredSpines,
                            A.reduce(true, (acc, curr) =>
                              a === curr ? acc : !a.includes(curr) && acc,
                            ),
                          )
                        }),
                        A.map((a) => ({ Kind: v.Kind, vv: a })),
                        A.map(({ Kind, vv }) => {
                          return toAysDataType(
                            Kind,
                            vv,
                            s.BmdTChartResult,
                            v.BoneDensity[vv],
                          )
                        }),
                        F.toMutable,
                      ),
                    )
                    .with({ Kind: "full-body-result" }, (v) =>
                      pipe(
                        v.BoneDensity,
                        D.keys,
                        A.map((a) => ({ Kind: v.Kind, vv: a })),
                        A.filter((a) => a.vv === "WB"),
                        A.map(({ Kind, vv }) => {
                          return toAysDataType(
                            Kind,
                            vv,
                            s.BmdTChartResult,
                            v.BoneDensity[vv],
                          )
                        }),
                        F.toMutable,
                      ),
                    )
                    .with(
                      { Kind: "left-femur-result" },
                      { Kind: "right-femur-result" },
                      { Kind: "forearm-result" },
                      { Kind: "lateral-spine-result" },
                      { Kind: "hand-result" },
                      { Kind: "kid-result" },
                      { Kind: "orthopedic-hip-result" },
                      { Kind: "orthopedic-knee-result" },
                      { Kind: "small-animal-result" },
                      { Kind: "atypical-femur-result" },
                      (v) =>
                        pipe(
                          v.BoneDensity,
                          D.keys,
                          A.map((a) => ({ Kind: v.Kind, vv: a })),
                          A.map(({ Kind, vv }) => {
                            return toAysDataType(
                              Kind,
                              vv,
                              s.BmdTChartResult,
                              v.BoneDensity[vv],
                            )
                          }),
                          F.toMutable,
                        ),
                    )
                    .otherwise(() => [])
                }),
                O.toNullable,
              )
              return {
                id: r.id,
                protocolId: v.protocolId,
                scanType: r.type,
                table: rr,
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
                  "LeftHand",
                  "RightHand",
                  "LeftOrthopedicKnee",
                  "RightOrthopedicKnee",
                  "LeftOrthopedicHip",
                  "RightOrthopedicHip",
                  "LateralSpine",
                  () => false,
                )
                .otherwise(() => true)
              return (
                <div className={csn(style.item, "flex")} key={v.id}>
                  <div
                    className={csn(style.img, template?.images ? "" : "hidden")}
                  >
                    <div className={style.imgBox}>
                      <img
                        alt="暂无图片"
                        src={
                          "/api/ImageFormatTransform/scan/" +
                          v.id +
                          "/high-energy/png"
                        }
                      />
                      <div className={style.tips}>影像不用于诊断</div>
                    </div>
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
                      {v.table && v.table.length > 0 ? (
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
                                {s?.BMD && !isNaN(s?.BMD)
                                  ? s?.BMD.toFixed(3)
                                  : "-"}
                              </div>
                              <div className={notTz ? style.td : "hidden"}>
                                {s?.Tvalue && !isNaN(s.Tvalue)
                                  ? s.Tvalue.toFixed(2)
                                  : "-"}
                              </div>
                              <div className={notTz ? style.td : "hidden"}>
                                {s?.Zvalue && !isNaN(s.Zvalue)
                                  ? s.Zvalue.toFixed(2)
                                  : "-"}
                              </div>
                              <div className={!notTz ? style.td : "hidden"}>
                                {s?.BMC && !isNaN(s.BMC)
                                  ? s.BMC.toFixed(3)
                                  : "-"}
                              </div>
                              <div className={!notTz ? style.td : "hidden"}>
                                {s?.Area && !isNaN(s.Area)
                                  ? s.Area.toFixed(3)
                                  : "-"}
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
