import { analysisApiClient } from "@api/analysis-api"
import { Numerical } from "@atoms/analysis/analysis-atom"
import {
  CurrentPatientInfoAtom,
  CurrentStudyInfoAtom,
  FullBodyHistoryListAtom,
  ReportResultAtom,
  ReportTemplateAtom,
} from "@atoms/report/report-atom"
import { SettingOtherAtom } from "@atoms/system/system-atom"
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
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo, useState } from "react"
import { match } from "ts-pattern"

export const PrintOriginal: FC<{
  params: { remarks: string; signature: string }
}> = ({ params }) => {
  const [reportResult, setReportResult] = useAtom(ReportResultAtom)
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const template = useAtomValue(ReportTemplateAtom)
  const [, setFullBodyHistoryList] = useAtom(FullBodyHistoryListAtom)

  useEffect(() => {
    if (!currentStudyInfo) return
    const getData = async () => {
      return await analysisApiClient.getFollowUpComparison({
        params: {
          patientId: currentStudyInfo.patientId,
        },
      })
    }
    getData()
      .then((res) => {
        if (!res.analyzeResults) return
        const list = res.analyzeResults.filter((s) => s.type === "FullBody")
        const handleRes = {
          ...res,
          analyzeResults: list?.map((item) => ({
            ...item,
            result: JSON.parse(item.result),
          })),
        }

        setFullBodyHistoryList(handleRes)
      })
      .catch((e) => console.error(e.message))
  }, [currentStudyInfo])

  return (
    <div className={csn(style.other, style.original)}>
      <div className={style.contentBox}>
        <PrintInfo />
        <AllReport params={params} />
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
          <div className={style.name}>签名：{params.signature}</div>
        </div>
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
  const [majorOsteoporotic, setMajorOsteoporotic] = useState<number | null>(
    null,
  )
  const [hipFracture, setHipFracture] = useState<number | null>(null)
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)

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
        r.FractureRisk &&
          setHipFracture(r.FractureRisk.TenYearFractureProbability.HipFracture)
        r.FractureRisk &&
          setMajorOsteoporotic(
            r.FractureRisk.TenYearFractureProbability.MajorOsteoporotic,
          )
        for (let s of list) {
          // todo  只显示桡骨33%
          match(s).with(
            // "L1L4",
            // "Neck",
            // "All",
            // "UlnaUD",
            // "Ulna33",
            // "RadiusUD",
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

  const age = currentStudyInfo?.patientAge || 0
  const isShowFrax = age >= 40 && age <= 90

  return (
    <>
      <div className={csn(style.tableISCD, data.length > 0 ? "" : "hidden")}>
        <div className={csn(style.header, "flex a-end j-between")}>
          <div className={style.td}>区域</div>
          <div className={style.td}>骨密度值（g/cm²）</div>
          <div className={style.td}>年轻成人T值评分</div>
          <div className={style.td}>与正常同龄人的Z值评分</div>
        </div>
        <div className={csn(style.body)}>
          {data.map((v, i) => {
            return (
              <div className={csn(style.list, "flex a-end j-between")} key={i}>
                <div className={style.td}>{v.name}</div>
                <div className={style.td}>{Numerical(v.BMD)}</div>
                <div className={style.td}>
                  {age >= 20 ? Numerical(v.Tvalue, 2) : "-"}
                </div>
                <div className={style.td}>{Numerical(v.Zvalue, 2)}</div>
              </div>
            )
          })}
        </div>
      </div>
      <div className={data.length > 0 ? "" : "hidden"}>
        <div className={csn(style.tableISCDTip)}>
          注：
          <br />
          1. 以上T/Z值计算参考来源为NHANES Ⅲ数据库。
          <br />
          2. T/Z值的解读请参见下方ISCD官方立场。
        </div>
        <div className={csn(style.tableISCDStandard)}>
          <div className={style.title}>ISCD(国际临床骨密度学会)官方立场</div>
          <div className={csn(style.header, "flex a-end j-between")}>
            <div className={style.td}>类型</div>
            <div className={style.td}>Z 值</div>
            <div className={style.td}>T 值</div>
          </div>
          <div className={csn(style.body)}>
            {ISCDData.map((v, i) => {
              return (
                <div
                  className={csn(style.list, "flex a-end j-between")}
                  key={i}
                >
                  <div className={style.td}>{v.name}</div>
                  <div className={style.td}>
                    {v.zValue.map((s, k) => (
                      <div key={k}>{s}</div>
                    ))}
                  </div>
                  <div className={style.td}>
                    {v.tValue.map((s, k) => (
                      <div key={k}>{s}</div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className={style.fracture}>
        <div className={style.title}>10年骨折概率</div>
        <div className={csn("flex a-center j-center", style.list)}>
          <div className={csn("flex a-center ", style.item)}>
            <div>髋关节</div>
            <div className={style.desc}>
              {" "}
              {isShowFrax ? Numerical(hipFracture, 1, "-", "%") : "-"}
            </div>
          </div>
          <div className={csn("flex a-center", style.item)}>
            <div>原发性骨质疏松骨折</div>
            <div className={style.desc}>
              {" "}
              {isShowFrax ? Numerical(majorOsteoporotic, 1, "-", "%") : "-"}
            </div>
          </div>
        </div>
        {!isShowFrax && (
          <div className={csn(style.fraxDesc, "flex a-center j-center")}>
            FRAX分析年龄范围为40~90岁
          </div>
        )}
      </div>
      {/* <div
        className={
          type === "LeftForearm" || type === "RightForearm"
            ? style.tip
            : "hidden"
        }
      >
        <div className={style.tipTitle}>ISCD诊断标准</div>
        <div className={style.list}>
          <div>
            当T值&gt;-1，代表骨密度是正常的，建议患者保持日常的饮食和运动即可；
          </div>
          <div>
            当T值&gt;-2.5，而≤-1时，代表骨量减少，建议患者多食用富含钙的食物；
          </div>
          <div>当T值≤-2.5时，考虑骨质疏松；</div>
          <div>当T值&lt;-2.5时，并伴有脆性骨折，为严重骨质疏松；</div>
          <div>若Z值&gt;-2.0，则骨密度在同龄人范围；</div>
          <div>若Z值≤-2.0，则骨密度低于同龄人。</div>
        </div>
      </div> */}
    </>
  )
}

const ISCDData: {
  name: string
  zValue: string[]
  tValue: string[]
}[] = [
  {
    name: "适用人群",
    zValue: ["绝经前女性；", "<50岁的男性"],
    tValue: ["绝经后女性；", "≥50岁的男性"],
  },
  {
    name: "意义",
    zValue: ["被检者与正常同性别同龄人之间骨密度值进行比较"],
    tValue: ["被检者与同性别的健康青年人的骨密度平均值进行比较"],
  },
  {
    name: "分类",
    zValue: [
      "Z>-2.0：骨密度在同龄人期望值范围内；",
      "Z≤-2.0：骨密度低于同龄人期望值",
    ],
    tValue: [
      "T>-1.0：骨密度正常；",
      "-2.5<T≤-1.0：骨量减少；",
      "T≤-2.5：骨质疏松；",
      "T≤-2.5，伴有脆性骨折：严重骨质疏松",
    ],
  },
]

export const PrintInfo: FC<{}> = () => {
  const currenPatientStudyInfo = useAtomValue(CurrentPatientInfoAtom)
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const template = useAtomValue(ReportTemplateAtom)
  const settingOther = useAtomValue(SettingOtherAtom)

  const riskFactorList = useMemo(() => {
    return pipe(
      currenPatientStudyInfo?.riskFactor?.riskFactors,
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
            {currentStudyInfo?.patientSex === "Female"
              ? "女"
              : currentStudyInfo?.patientSex === "Male"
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
            年龄：{currentStudyInfo?.patientAge || "0"}
          </div>
          <div
            className={csn(
              style.item,
              template?.patient_detail?.birthday ? "" : "hidden",
            )}
          >
            检查日期：
            {currentStudyInfo?.createdAt
              ? DateTime.fromISO(
                  currentStudyInfo.createdAt.toString(),
                ).toFormat("yyyy-LL-dd")
              : ""}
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
                riskFactorList?.length! > 5 ? style.more : "",
              )}
            >
              {riskFactorList?.join(" + ")}{" "}
            </div>
          </div>
        </div>
      </div>
    </>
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
    </>
  )
}
