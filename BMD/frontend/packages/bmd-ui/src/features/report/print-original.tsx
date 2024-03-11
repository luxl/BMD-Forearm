import NormalImg from "@assets/imgs/report/normal.png"
import OsteopeniaImg from "@assets/imgs/report/osteopenia.png"
import OsteoporosisImg from "@assets/imgs/report/osteoporosis.png"
import SevereOsteoporosisImg from "@assets/imgs/report/severe-osteoporosis.png"
import {
  CurrentPatientInfoAtom,
  CurrentStudyInfoAtom,
  FullReportTemplateAtom,
  ReportResultAtom,
  ReportTemplateAtom,
} from "@atoms/report/report-atom"
import { SettingOtherAtom } from "@atoms/system/system-atom"
import { BMI } from "@features/analysis/bmi"
import {
  BMDAnalysisDataType,
  toAysDataType,
} from "@features/analysis/bone-density-analysis"
import { ReportCharts } from "@features/echarts/report-charts"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import {
  AllPositionType,
  AnalysisResult,
  ForearmPositionType,
  ForearmPositionTypeMap,
  FullBodyAHAKeysMap,
  FullBodyPositionType,
  FullBodyPositionTypeMap,
  FullBodyResult,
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
import { P, match } from "ts-pattern"
import LogoImg from "@assets/imgs/black-logo.png"
import { genStyleHooks } from "antd/es/theme/internal"

export const PrintOriginal: FC<{
  params: { remarks: string; signature: string }
}> = ({ params }) => {
  const [reportResult, setReportResult] = useAtom(ReportResultAtom)
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const template = useAtomValue(ReportTemplateAtom)

  const projectType = useMemo(() => {
    return pipe(
      currentStudyInfo?.protocols,
      O.flatMap((s) => s.flatMap((v) => v.scans?.flatMap((i) => i.type))),
      F.toMutable,
    )
  }, [currentStudyInfo])

  const scanIds = pipe(
    currentStudyInfo?.protocols,
    O.fromNullable,
    O.flatMap((s) => s.flatMap((v) => v.scans)),
    O.flatMap((s) => s.flatMap((v) => v?.id)),
    O.flatMap((s) => s.filter((v) => v !== undefined)),
    F.toMutable,
  )

  return (
    <div className={csn(style.other, style.original)}>
      <div className={style.contentBox}>
        {match(projectType && projectType.length > 0 ? projectType[0] : "")
          .with(
            "LeftFemur",
            "RightFemur",
            "OrthostaticSpine",
            "LeftForearm",
            "RightForearm",
            () => (
              <>
                <PrintInfo />
                <AllReport params={params} />
              </>
            ),
          )
          .with("FullBody", () => <FullReport params={params} />)
          .otherwise(() => (
            <>
              <PrintInfo />
              <NotChartReport params={params} />
            </>
          ))}
        <div className={csn(style.remarkBox)}>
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
    </div>
  )
}

const TableCom: FC<{ currentScanId: string; type: string }> = ({
  currentScanId,
  type,
}) => {
  const reportResult = useAtomValue(ReportResultAtom)
  const [data, setData] = useState<BMDAnalysisDataType[]>([])

  useEffect(() => {
    const rr = pipe(
      reportResult,
      D.get(currentScanId),
      O.flatMap(D.get("result")),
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
            { Kind: "water-model-result" },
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
    if (rr) {
      setData(rr)
    }
  }, [reportResult, currentScanId])

  const isShowBmc = match(type)
    .with(
      "LeftHand",
      "RightHand",
      "LeftOrthopedicKnee",
      "RightOrthopedicKnee",
      "LeftOrthopedicHip",
      "RightOrthopedicHip",
      "LateralSpine",
      "WaterModel",
      () => true,
    )
    .otherwise(() => false)
  return (
    <div className={style.table}>
      <div className={csn(style.header, "flex a-end j-between")}>
        <div className={style.td}>区域</div>
        <div className={style.td}>骨密度值（g/cm²）</div>
        <div className={isShowBmc ? style.td : "hidden"}>骨矿含量BMC</div>
        <div className={isShowBmc ? style.td : "hidden"}>面积</div>
        <div className={!isShowBmc ? style.td : "hidden"}>年轻成人T-值评分</div>
        <div className={!isShowBmc ? style.td : "hidden"}>
          与正常同龄人的Z-值评分
        </div>
      </div>
      <div className={csn(style.body)}>
        {data.length > 0 ? (
          data.map((v, i) => {
            return (
              <div className={csn(style.list, "flex a-end j-between")} key={i}>
                <div className={style.td}>{v.name || "-"}</div>
                <div className={style.td}>
                  {v.BMD ? Math.floor(v.BMD * 100) / 100 : "-"}
                </div>
                <div className={isShowBmc ? style.td : "hidden"}>
                  {v.BMC ? Math.floor(v.BMC * 100) / 100 : "-"}
                </div>
                <div className={isShowBmc ? style.td : "hidden"}>
                  {v.Area ? Math.floor(v.Area * 100) / 100 : "-"}
                </div>
                <div className={!isShowBmc ? style.td : "hidden"}>
                  {v.Tvalue && !isNaN(v.Tvalue)
                    ? Math.floor(v.Tvalue * 100) / 100
                    : "-"}
                </div>
                <div className={!isShowBmc ? style.td : "hidden"}>
                  {v.Zvalue && !isNaN(v.Zvalue)
                    ? Math.floor(v.Zvalue * 100) / 100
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
  )
}
const TableISCD: FC<{ currentScanIdList: string[]; type: string }> = ({
  currentScanIdList,
  type,
}) => {
  const reportResult = useAtomValue(ReportResultAtom)
  const [data, setData] = useState<(BMDAnalysisDataType & { ISCD: number })[]>(
    [],
  )
  // todo 未完成
  useEffect(() => {
    const rs = pipe(
      currentScanIdList,
      O.fromNullable,
      O.flatMap((s) => s.flatMap((v) => reportResult[v]?.result)),
    )
    if (rs) {
      let data: (BMDAnalysisDataType & { ISCD: number })[] = []
      for (let r of rs) {
        if (!r) return
        let list = pipe((r as any).BoneDensity, D.keys) as AllPositionType[]
        for (let s of list) {
          match(s).with(
            "L1L4",
            "Neck",
            "All",
            "UlnaUD",
            "Ulna33",
            "RadiusUD",
            "Radius33",
            () => {
              data.push({
                color: "",
                key: s,
                name:
                  // todo 未完成
                  match([r?.Kind, s])
                    .with(["left-femur-result", "Neck"], () => "左侧股骨颈")
                    .with(["left-femur-result", "All"], () => "左侧关节全部")
                    .with(["right-femur-result", "Neck"], () => "右侧股骨颈")
                    .with(["right-femur-result", "All"], () => "右侧关节全部")
                    .otherwise(
                      () =>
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
                    ),
                Area: (r as any).BoneDensity[s].Area,
                BMD: (r as any).BoneDensity[s].BMD,
                BMC: (r as any).BoneDensity[s].BMC,
                Tvalue: (r as any).BoneDensity[s].Tvalue,
                Zvalue: (r as any).BoneDensity[s].Zvalue,
                ISCD: match([(r as any).Kind, s])
                  .with(["forearm-result", "UlnaUD"], () => 1.0)
                  .with(["forearm-result", "Ulna33"], () => -0.9)
                  .with(["forearm-result", "RadiusUD"], () => 1.0)
                  .with(["forearm-result", "Radius33"], () => -0.9)
                  .with(["forearm-result", "All"], () => 1.0)
                  .otherwise(() => 0),
              })
            },
          )
        }
        setData(data)
      }
    } else {
      setData([])
    }
  }, [reportResult, currentScanIdList])

  return (
    <>
      <div className={csn(style.tableISCD, data.length > 0 ? "" : "hidden")}>
        <div className={csn(style.header, "flex a-end j-between")}>
          <div className={style.td}>区域</div>
          <div className={style.td}>骨密度值（g/cm²）</div>
          <div className={style.td}>年轻成人T-值评分</div>
          <div className={style.td}>与正常同龄人的Z-值评分</div>
          <div className={style.td}>ISCD诊断标准</div>
        </div>
        <div className={csn(style.body)}>
          {data.map((v, i) => {
            return (
              <div className={csn(style.list, "flex a-end j-between")} key={i}>
                <div className={style.td}>{v.name}</div>
                <div className={style.td}>
                  {v.BMD ? Math.floor(v.BMD * 100) / 100 : "-"}
                </div>
                <div className={style.td}>
                  {v.Tvalue && !isNaN(v.Tvalue)
                    ? Math.floor(v.Tvalue * 100) / 100
                    : "-"}
                </div>
                <div className={style.td}>
                  {v.Zvalue && !isNaN(v.Zvalue)
                    ? Math.floor(v.Zvalue * 100) / 100
                    : "-"}
                </div>
                {v.ISCD !== 0 ? (
                  <div className={style.td}>
                    {v.ISCD !== 0 ? Math.floor(v.ISCD * 10) / 10 : "-"}
                  </div>
                ) : (
                  <div className={style.iscd}>
                    <div>若z值&gt;-2.0;则骨密度在同龄人范围</div>
                    <div>若z值&lt;=-2.0;则骨密度低于同龄人</div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div
        className={
          type === "LeftForearm" || type === "RightForearm"
            ? style.tip
            : "hidden"
        }
      >
        <div className={style.tipTitle}>ISCD诊断标准</div>
        <div className={style.list}>
          <div>
            当T值&gt;-1;代表骨密度是正常的，建议患者保持日常的饮食和运动即可；
          </div>
          <div>
            当T值&gt;-2.5，而≤-1时，代表骨量减少，建议患者多食用富含钙的食物；
          </div>
          <div>当T值≤-2.5时，考虑骨质疏松；</div>
        </div>
      </div>
    </>
  )
}

interface FullTable {
  Area: string
  TissuePerFat: number
  Weight: number
  AreaPerFat: number
  Tissue: number
  Fat: number
  Lean: number
  BMC: number
}
const TableFull: FC<{ currentScanId: string }> = ({ currentScanId }) => {
  const reportResult = useAtomValue(ReportResultAtom)
  const [data, setData] = useState<FullTable[]>([])

  const result = useMemo(
    () =>
      pipe(
        currentScanId,
        O.fromNullable,
        O.flatMap((s) => reportResult[s]?.result),
        O.getWithDefault(D.makeEmpty()),
        F.toMutable,
      ) as FullBodyResult,
    [currentScanId, reportResult],
  )

  useEffect(() => {
    if (!result.AHA) return
    const list = pipe(
      result.AHA,
      O.fromNullable,
      O.flatMap(D.keys),
      O.flatMap(
        A.intersection([
          "Limb",
          "Leg",
          "Trunk",
          "Android",
          "Gynoid",
          "WB",
        ] as FullBodyAHAKeysMap[]),
      ),
      O.flatMap(
        A.map((s) => ({
          Area: match(s)
            .with("Limb", () => "上肢")
            .with("Leg", () => "大腿")
            .with("Trunk", () => "躯干")
            .with("Android", () => "Android")
            .with("Gynoid", () => "Gynoid")
            .with("WB", () => "全身")
            .otherwise(() => ""),
          TissuePerFat: result.AHA[s].TissuePerFat,
          Weight: result.AHA[s].Weight,
          AreaPerFat: result.AHA[s].AreaPerFat,
          Tissue: result.AHA[s].Tissue,
          Fat: result.AHA[s].Fat,
          Lean: result.AHA[s].Lean,
          BMC: result.AHA[s].BMC,
        })),
      ),
      O.getWithDefault(D.makeEmpty()),
      F.toMutable,
    )
    setData(list)
  }, [result])
  return (
    <div className={csn(style.tableFull)}>
      <div className={csn(style.header, "flex a-end j-between")}>
        <div className={style.td}>区域</div>
        <div className={style.td}>组织脂肪比(%)</div>
        <div className={style.td}>质量合计(kg)</div>
        <div className={style.td}>区域脂肪比(%)</div>
        <div className={style.td}>组织(g)</div>
        <div className={style.td}>脂肪(g)</div>
        <div className={style.td}>肌肉(g)</div>
        <div className={style.td}>骨矿盐含量(g)</div>
      </div>
      <div className={csn(style.body)}>
        {data.map((v, i) => {
          return (
            <div className={csn(style.list, "flex a-end j-between")} key={i}>
              <div className={style.td}>{v.Area}</div>
              <div className={style.td}>{v.TissuePerFat}</div>
              <div className={style.td}>{v.Weight}</div>
              <div className={style.td}>{v.AreaPerFat}</div>
              <div className={style.td}>{v.Tissue}</div>
              <div className={style.td}>{v.Fat}</div>
              <div className={style.td}>{v.Lean}</div>
              <div className={style.td}>{v.BMC}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
export const PrintInfo: FC<{}> = () => {
  const currenPatientStudyInfo = useAtomValue(CurrentPatientInfoAtom)
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const template = useAtomValue(ReportTemplateAtom)
  const settingOther = useAtomValue(SettingOtherAtom)

  const age = useMemo(() => {
    const result = pipe(
      currenPatientStudyInfo,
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
      .with(true, () => Math.floor(result) + "岁")
      .otherwise(() => Math.floor(result) + "月")
  }, [currenPatientStudyInfo])

  const riskFactorList = useMemo(() => {
    return pipe(
      currenPatientStudyInfo?.riskFactor,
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
  }, [currenPatientStudyInfo])

  const projectName = useMemo(() => {
    return pipe(
      currentStudyInfo?.protocols,
      O.flatMap((s) => s.flatMap((v) => v.scans?.flatMap((i) => i.name))),
      F.toMutable,
    )
  }, [currentStudyInfo])

  return (
    <>
      <div className={style.hospital}>
        {template.hospital_name
          ? template.hospital_name
          : settingOther?.systemParameters?.hospitalName
            ? settingOther.systemParameters.hospitalName
            : "医院"}
      </div>
      <div className={style.theme}>
        {template.report_name || "双能X射线骨密度检测报告单"}
      </div>
      <div className={style.info}>
        <div className={style.title}>被检查者信息：</div>
        <div className={csn(style.base, "flex a-center wrap")}>
          <div
            className={csn(
              style.item,
              template?.patient_detail?.id ? "" : "hidden",
            )}
          >
            ID：{currenPatientStudyInfo?.externalId}
          </div>
          <div
            className={csn(
              style.item,
              template?.patient_detail?.name ? "" : "hidden",
            )}
          >
            姓名：{currenPatientStudyInfo?.name}
          </div>
          <div
            className={csn(
              style.item,
              template?.patient_detail?.sex ? "" : "hidden",
            )}
          >
            性别：
            {currenPatientStudyInfo?.currentSex === "Female"
              ? "女"
              : currenPatientStudyInfo?.currentSex === "Male"
                ? "男"
                : "其他"}
          </div>
          <div
            className={csn(
              style.item,
              template?.patient_detail?.race ? "" : "hidden",
            )}
          >
            族裔：
            {currenPatientStudyInfo?.race === "Yellow"
              ? "亚洲"
              : currenPatientStudyInfo?.race === "White"
                ? "欧洲"
                : "非洲"}
          </div>
          <div
            className={csn(
              style.item,
              template?.patient_detail?.age ? "" : "hidden",
            )}
          >
            年龄：{age}
          </div>
          <div
            className={csn(
              style.item,
              template?.patient_detail?.birthday ? "" : "hidden",
            )}
          >
            出生日期：
            {currenPatientStudyInfo?.birthday
              ? DateTime.fromISO(
                  currenPatientStudyInfo.birthday.toString(),
                ).toFormat("yyyy-LL-dd")
              : ""}
          </div>
          <div
            className={csn(
              style.item,
              template?.patient_detail?.check_parts ? "" : "hidden",
            )}
          >
            检查部位： {projectName ? projectName.join(" + ") : "-"}
          </div>
        </div>
        <div
          className={csn(
            style.base,
            "flex",
            template?.patient_detail?.risk_factors ? "" : "hidden",
          )}
        >
          <div className={csn(style.item, style.row, "flex")}>
            <div className={style.riskTitle}>风险因素：</div>
            <div
              className={csn(
                style.riskDesc,
                riskFactorList?.length === 0 ? style.riskEmpty : "",
              )}
            >
              {riskFactorList?.join(" + ")}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
const DiagnosticResults: FC<{}> = () => {
  const reportResult = useAtomValue(ReportResultAtom)
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)

  const scanIds = pipe(
    currentStudyInfo?.protocols,
    O.fromNullable,
    O.flatMap((s) => s.flatMap((v) => v.scans?.flatMap((vv) => vv.id))),
    F.toMutable,
  )
  // console.log(currentStudyInfo)
  // console.log(reportResult)
  // console.log(scanIds)
  return (
    <div className={csn(style.imgs, "flex a-center")}>
      <div className={csn(style.item, style.normal)}>
        <img className={style.img} src={NormalImg} />
        <div className={csn(style.desc, style.normal)}>骨质正常</div>
      </div>
      <div className={csn(style.item)}>
        <img className={style.img} src={OsteopeniaImg} />
        <div className={csn(style.desc, style.osteopenia)}>骨质减少</div>
      </div>
      <div className={csn(style.item)}>
        <img className={style.img} src={OsteoporosisImg} />
        <div className={csn(style.desc, style.osteoporosis)}>骨质疏松</div>
      </div>
      <div className={csn(style.item)}>
        <img className={style.img} src={SevereOsteoporosisImg} />
        <div className={csn(style.desc, style.severeOsteoporosis)}>
          严重骨质疏松
        </div>
      </div>
    </div>
  )
}
const AllReport: FC<{ params: { remarks: string; signature: string } }> = ({
  params,
}) => {
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)

  const scans = pipe(
    currentStudyInfo?.protocols,
    O.fromNullable,
    O.flatMap((s) => s.flatMap((v) => v.scans)),
    F.toMutable,
  )
  return (
    <>
      <div className={style.result}>
        <div className={style.title}>检测结果：</div>
        {scans &&
          scans.map((v, i) => {
            return (
              <div className={csn(style.item, "flex a-start")} key={i}>
                <div className={csn(style.itemLeft, "flex a-center")}>
                  <div className={csn(style.img)}>
                    {v && v.result ? (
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
                    ) : (
                      <div className={style.emptyImg}>暂无影像</div>
                    )}
                  </div>
                  <div className={style.chart}>
                    <ReportCharts
                      currentScanId={(v && v.id) || ""}
                      typeName={v ? v.name + "" : ""}
                    />
                  </div>
                </div>
                <div className={csn(style.tableBox)}>
                  <div className={style.title}>{v && v.name}（骨密度）</div>
                  <TableCom
                    currentScanId={(v && v.id) || ""}
                    type={(scans && scans[0]?.type) || ""}
                  />
                </div>
              </div>
            )
          })}
        <div className={csn(style.tableBox, style.tableHidden)}>
          <TableISCD
            currentScanIdList={
              (scans && scans.flatMap((s) => s?.id || "")) || []
            }
            type={(scans && scans[0]?.type) || ""}
          />
        </div>
      </div>
      <div className={style.result}>
        <div className={style.title}>骨密度诊断结果：</div>
        <DiagnosticResults />
      </div>
    </>
  )
}
const NotChartReport: FC<{
  params: { remarks: string; signature: string }
}> = ({ params }) => {
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)

  const scans = pipe(
    currentStudyInfo?.protocols,
    O.fromNullable,
    O.flatMap((s) => s.flatMap((v) => v.scans)),
    F.toMutable,
  )
  return (
    <>
      <div className={style.result}>
        <div className={style.title}>检测结果：</div>
        {scans &&
          scans.map((v, i) => {
            return (
              <div className={csn(style.item, "flex a-start")} key={i}>
                <div
                  className={csn(style.itemLeft, "flex a-center")}
                  style={{ width: "100%", height: "300px" }}
                >
                  <div
                    className={style.img}
                    style={{ width: "100%", height: "100%" }}
                  >
                    {v && v.result ? (
                      <div className={style.imgBox} style={{ paddingTop: "0" }}>
                        <img
                          style={{ maxHeight: "100%", maxWidth: "100%" }}
                          alt="暂无图片"
                          src={
                            "/api/ImageFormatTransform/scan/" +
                            v.id +
                            "/high-energy/png"
                          }
                        />
                        <div className={style.tips}>影像不用于诊断</div>
                      </div>
                    ) : (
                      <div className={style.emptyImg}>暂无影像</div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        <div
          className={csn(style.tableBox, style.tableHidden)}
          style={{ marginTop: "1.2rem" }}
        >
          <TableCom
            currentScanId={(scans && scans[0]?.id) || ""}
            type={(scans && scans[0]?.type) || ""}
          />
        </div>
      </div>
    </>
  )
}
const FullReport: FC<{
  params: { remarks: string; signature: string }
}> = ({ params }) => {
  const fullReportTemplate = useAtomValue(FullReportTemplateAtom)

  return (
    <>
      {match(fullReportTemplate)
        .with("Sarcopenia", () => <FullSarcopenia params={params} />)
        .with("VisceralFat", () => <FullVisceralFat params={params} />)
        .with("FullCheck", () => <FullFullCheck params={params} />)
        .with("FullScanResult", () => <FullScanResult params={params} />)
        .otherwise(() => (
          <FullNormal params={params} />
        ))}
    </>
  )
}

// 默认全服报告
const FullNormal: FC<{ params: { remarks: string; signature: string } }> = ({
  params,
}) => {
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const reportResult = useAtomValue(ReportResultAtom)
  const scans = pipe(
    currentStudyInfo?.protocols,
    O.fromNullable,
    O.flatMap((s) => s.flatMap((v) => v.scans)),
    F.toMutable,
  )
  const result = pipe(
    scans && scans[0]?.id,
    O.fromNullable,
    O.flatMap((s) => reportResult[s]?.result),
    O.getWithDefault(D.makeEmpty()),
    F.toMutable,
  ) as FullBodyResult

  return (
    <>
      <PrintInfo />
      <div className={style.result}>
        <div className={style.title}>检测结果：</div>
        {scans &&
          scans.map((v, i) => {
            return (
              <div className={csn(style.item, "flex a-start")} key={i}>
                <div className={csn(style.itemLeft, "flex a-center")}>
                  <div className={style.img}>
                    {v && v.result ? (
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
                    ) : (
                      <div className={style.emptyImg}>暂无影像</div>
                    )}
                  </div>
                </div>
                <div className={csn(style.tableBox)}>
                  <div className={style.title}>全身成分分析（骨密度）</div>
                  <TableCom
                    currentScanId={(scans && scans[0]?.id) || ""}
                    type={(scans && scans[0]?.type) || ""}
                  />
                </div>
              </div>
            )
          })}
        <div className={csn(style.tableBox, style.tableHidden)}>
          <div className={style.title} style={{ textAlign: "left" }}>
            全身成分分析：
          </div>
          <TableFull currentScanId={(scans && scans[0]?.id) || ""} />
        </div>
      </div>
      <div className={style.result}>
        <BMI
          arm={
            result && result.Infor && result.Infor.BodyMassIndex
              ? result.Infor.BodyMassIndex
              : 0
          }
        />
      </div>
    </>
  )
}

const FullHeader: FC<{}> = () => {
  const fullReportTemplate = useAtomValue(FullReportTemplateAtom)
  return (
    <div className={csn(style.fullHeader, "flex a-center j-between")}>
      <div className={style.headerLogo}>
        <img src={LogoImg} />
      </div>
      <div className={style.headerTheme}>
        <div className={style.title}>医院名称</div>
        <div className={style.desc}>
          {match(fullReportTemplate)
            .with("Sarcopenia", () => "肌少症诊断报告")
            .with("VisceralFat", () => "内脏报告脂肪")
            .with("FullCheck", () => "全身扫描报告结果")
            .with("FullScanResult", () => "全身扫描报告结果")
            .otherwise(() => "双能X射线骨密度检测报告单")}
        </div>
      </div>
      <div className={style.headerLogo}></div>
    </div>
  )
}
const FullBasicInfo: FC<{}> = () => {
  const currenPatientStudyInfo = useAtomValue(CurrentPatientInfoAtom)
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const age = useMemo(() => {
    const result = pipe(
      currenPatientStudyInfo,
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
      .with(true, () => Math.floor(result) + "岁")
      .otherwise(() => Math.floor(result) + "月")
  }, [currenPatientStudyInfo])
  const list: {
    label: string
    desc: string
  }[] = [
    {
      label: "姓名",
      desc: currenPatientStudyInfo?.name || "",
    },
    {
      label: "性别",
      desc: match(currenPatientStudyInfo?.currentSex)
        .with("Female", () => "女")
        .with("Male", () => "男")
        .otherwise(() => "其他"),
    },
    {
      label: "年龄",
      desc: age,
    },
    {
      label: "身高",
      desc: (currenPatientStudyInfo?.currentHeight || "0") + " cm",
    },
    {
      label: "体重",
      desc: (currenPatientStudyInfo?.currentWeight || "0") + " kg",
    },
    {
      label: "检查时间",
      desc: currentStudyInfo?.createdAt
        ? DateTime.fromISO(currentStudyInfo?.createdAt.toString()).toFormat(
            "yyyy-LL-dd",
          )
        : "",
    },
    {
      label: "族裔",
      desc: match(currenPatientStudyInfo?.race)
        .with("Yellow", () => "亚洲")
        .with("White", () => "欧洲")
        .otherwise(() => "非洲"),
    },
  ]
  return (
    <div className={csn(style.fullBasicInfo)}>
      <div className={style.fullTheme}>患者基本信息</div>
      <div className={csn(style.list, "flex a-center")}>
        {list.map((v, k) => {
          return (
            <div className={style.item} key={k}>
              <div className={style.title}>{v.label}</div>
              <div className={style.desc}>{v.desc}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
// 肌少症报告
const FullSarcopenia: FC<{
  params: { remarks: string; signature: string }
}> = ({ params }) => {
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const currenPatientStudyInfo = useAtomValue(CurrentPatientInfoAtom)
  const reportResult = useAtomValue(ReportResultAtom)
  const scans = pipe(
    currentStudyInfo?.protocols,
    O.fromNullable,
    O.flatMap((s) => s.flatMap((v) => v.scans)),
    F.toMutable,
  )
  const result = pipe(
    scans && scans[0]?.id,
    O.fromNullable,
    O.flatMap((s) => reportResult[s]?.result),
    O.getWithDefault(D.makeEmpty()),
    F.toMutable,
  ) as FullBodyResult
  const list: {
    label: string[]
    desc: string[]
  }[] = [
    {
      label: ["步速：", "≤0.8M/S"],
      desc: ["正常", "正常", "下降（或）", "下降 "],
    },
    {
      label: ["握力：", "男性≤26Kg", "女性≤18Kg"],
      desc: ["正常", "正常", "下降（或）", "下降 "],
    },
    {
      label: ["ASMI：", "男性<7.0Kg/m²", "女性<5.4Kg/m²"],
      desc: ["正常", "下降", "下降", "下降 "],
    },
    {
      label: ["肌少症诊断结果："],
      desc: ["无肌少症", "肌少症前期", "肌少症", "严重肌少症"],
    },
  ]
  const bmi =
    result && result.Infor && result.Infor.BodyMassIndex
      ? result.Infor.BodyMassIndex
      : 0

  return (
    <div className={style.fullSarcopenia}>
      <FullHeader />
      <FullBasicInfo />
      <div className={style.group}>
        <div className={style.fullTheme}>静止代谢率（RMR）</div>
        <div className={csn(style.rmr, "flex a-center j-between")}>
          <div className={style.title}>RMR:</div>
          <div className={style.num}>
            {result.Infor?.RestMetabolicRate
              ? Math.floor(result.Infor.RestMetabolicRate * 100) / 100
              : " - "}
            卡/日
          </div>
          <div className={style.desc}>
            静止代谢率（RMR）与静止能量消耗（REE）的意义相同，是指您在静止时卡路里消耗量的估测值。它代表维持体温、心率和呼吸率所需的最低能量。
          </div>
        </div>
      </div>
      <div className={style.group}>
        <div className={style.fullTheme}>体重指数（BMI）</div>
        <div className={csn(style.bmi, "flex a-center a-center")}>
          <div className={style.bmiLeft}>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.title}>体重指数（BMI）:</div>
              {bmi} kg/m²
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.title}>世界卫生组织分类:</div>
              {match(bmi)
                .with(P.number.lt(18.5), () => "体重过轻")
                .with(P.number.between(18.5, 24.9), () => "正常")
                .with(P.number.between(25, 30), () => "超重")
                .with(P.number.gt(30), () => "肥胖")
                .otherwise(() => "暂无")}
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.title}>脂肪百分比:</div>
              {result.AHA.WB.TissuePerFat
                ? Math.floor(result.AHA.WB.TissuePerFat * 100) / 100
                : " - "}
              %
            </div>
          </div>
          <div className={style.bmiRight}>
            <div className={style.desc}>
              体重指数(BMI)是根据身高和体重对身体脂肪进行的估算值。
              虽然该值通常是精确的，但对于运动员或其他大块头、肌肉发达的人而言，
              BMI 可能读数会过高。
              同样，对于身体虚弱缺少肌肉的老年人而言，此读数严重偏低。
            </div>
            <BMI arm={bmi} type={"fine"} />
            <div className={style.weight}>
              身体质量指数(BMI) = （体重[kg]） / （身高[m]）²
            </div>
          </div>
        </div>
      </div>
      <div className={style.group}>
        <div className={style.fullTheme}>相对肌肉指数（RSMI）</div>
        <div className={csn(style.rsmi, "flex a-center")}>
          <div className={csn(style.rsmiLeft, "flex a-center")}>
            <div className={style.title}>数值:</div>
            {result.Infor?.RelativeSkeletalMuscleIndex
              ? Math.floor(result.Infor.RelativeSkeletalMuscleIndex * 100) / 100
              : " - "}
            kg/m²
          </div>
          <div className={style.rsmiRight}>
            <div className={style.item}>
              基于 Baumgartner 等式的 RSMI（相对骨骼肌肉指数）。
            </div>
            <div className={style.item}>
              RSMI =（手臂无脂肪肉质重 [kg] + 腿部无脂肪肉质重 [kg]）/（身高
              [m]）²
            </div>
            <div className={csn(style.item, style.segmentation)}>
              当RSMI低于青年对照组2个标准差以上或
            </div>
            <div className={style.item}>
              男性 RSMI&lt;7.26 kg/m2、女性RSMI&lt;5.45 kg/m²时，
            </div>
            <div className={style.item}> 即可判定为肌肉衰减症。</div>
          </div>
        </div>
      </div>
      <div className={style.group}>
        <div className={style.fullTheme}>2016年亚洲肌少症共识（年龄≥65岁）</div>
        <FullTable list={list} />
      </div>
    </div>
  )
}
// 内脏脂肪报告
const FullVisceralFat: FC<{
  params: { remarks: string; signature: string }
}> = ({ params }) => {
  return (
    <div className={style.fullVisceralFat}>
      <FullHeader />
      <FullBasicInfo />
    </div>
  )
}
// 全身检查报告
const FullFullCheck: FC<{ params: { remarks: string; signature: string } }> = ({
  params,
}) => {
  return <></>
}
// 全身扫描结果报告
const FullScanResult: FC<{
  params: { remarks: string; signature: string }
}> = ({ params }) => {
  return <></>
}

const FullTable: FC<{
  list: {
    label: string[]
    desc: string[]
  }[]
}> = ({ list }) => {
  return (
    <div className={csn(style.fullTable, "flex a-stretch")}>
      {list.map((v, k) => {
        return (
          <div className={style.fullTItem} key={k}>
            <div className={style.fullTheader}>
              {v.label.map((vv, kk) => {
                return <div key={kk}>{vv}</div>
              })}
            </div>
            <div className={style.fullTbody}>
              {v.desc.map((vv, kk) => {
                return <div key={kk}>{vv}</div>
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
