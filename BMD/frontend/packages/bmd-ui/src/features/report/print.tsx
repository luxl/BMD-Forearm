import { reportApiClient } from "@api/report-api"
import NormalImg from "@assets/imgs/report/normal.png"
import OsteopeniaImg from "@assets/imgs/report/osteopenia.png"
import OsteoporosisImg from "@assets/imgs/report/osteoporosis.png"
import SevereOsteoporosisImg from "@assets/imgs/report/severe-osteoporosis.png"
import {
  CurrentPatientInfoAtom,
  CurrentStudyInfoAtom,
  ReportResultAtom,
} from "@atoms/report/report-atom"
import { BMI } from "@features/analysis/bmi"
import { ReportCharts } from "@features/echarts/report-charts"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import {
  RiskFactorItem,
  riskFactorItemMap,
} from "@schema/patient/patient-item-schema"
import style from "@styles/pages/report/report.module.scss"
import { Spin } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo } from "react"
import { match } from "ts-pattern"

export const ReportTemplate: FC<{
  loading: boolean
  printRef: React.RefObject<HTMLDivElement>
  params: { remarks: string; signature: string }
  studyId: string
}> = ({ printRef, params, loading, studyId }) => {
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const [reportResult, setReportResult] = useAtom(ReportResultAtom)

  useEffect(() => {
    const getResult = async () => {
      return await reportApiClient.getReport({ params: { studyId } })
    }
    getResult()
      .then((data) => {
        let list = data.map((s) => {
          return { [s.scanId]: JSON.parse(s.result) }
        })
        setReportResult(list)
      })
      .catch((err) => {
        console.log(err.message)
      })
  }, [studyId])

  const isShowChart = useMemo(() => {}, [])
  const isShowBoneDensity = useMemo(() => {}, [])
  const isShowAnalysisISCD = useMemo(() => {}, [])
  const isShowBMD = useMemo(() => {}, [])

  return (
    <Spin className={style.spin} size="large" tip="Loading" spinning={loading}>
      <div className={style.reportTemplate} ref={printRef}>
        <PrintInfo />
        <div className={style.result}>
          <div className={style.title}>检测结果：</div>
          {currentStudyInfo &&
          currentStudyInfo?.protocols &&
          currentStudyInfo.protocols[0]?.scans
            ? currentStudyInfo.protocols[0].scans.map((v, i) => {
                return (
                  <div className={csn(style.item, "flex a-start")} key={i}>
                    <div className={csn(style.itemLeft, "flex a-center")}>
                      <div className={style.img}>
                        {v.result ? (
                          <img
                            alt="暂无图片"
                            src={
                              "/api/ImageFormatTransform/scan/" +
                              v.id +
                              "/high-energy/png"
                            }
                          />
                        ) : (
                          ""
                        )}
                      </div>
                      <div className={style.chart}>
                        <ReportCharts />
                      </div>
                    </div>
                    <div className={csn(style.tableBox)}>
                      <div className={style.title}>
                        正常脊柱：L1~L4（骨密度）
                      </div>
                      <TableCom />
                    </div>
                  </div>
                )
              })
            : ""}
          <div className={csn(style.tableBox, style.tableHidden)}>
            <TableISCD />
          </div>
        </div>
        <div className={style.result}>
          <BMI arm={22.9} />
        </div>
        <div className={style.result}>
          <div className={style.title}>骨密度诊断结果：</div>
          <DiagnosticResults />
        </div>
        <div className={csn(style.result, style.remarks, "flex")}>
          <div className={style.title}>备注：</div>
          <div className={style.desc}>{params.remarks}</div>
        </div>
        <div className={style.name}>姓名：{params.signature}</div>
      </div>
    </Spin>
  )
}

const TableCom: FC<{}> = ({}) => {
  return (
    <div className={style.table}>
      <div className={csn(style.header, "flex a-end j-between")}>
        <div className={style.td}>区域</div>
        <div className={style.td}>骨密度值（g/cm²）</div>
        <div className={style.td}>年轻成人T-值评分</div>
        <div className={style.td}>与正常同龄人的Z-值评分</div>
      </div>
      <div className={csn(style.body)}>
        {[1, 2, 3, 4, 5, 6].map((v, i) => {
          return (
            <div className={csn(style.list, "flex a-end j-between")} key={i}>
              <div className={style.td}>腰椎1</div>
              <div className={style.td}>1.050</div>
              <div className={style.td}>-3.4</div>
              <div className={style.td}>1.0</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
const TableISCD: FC<{}> = ({}) => {
  return (
    <div className={csn(style.tableISCD)}>
      <div className={csn(style.header, "flex a-end j-between")}>
        <div className={style.td}>区域</div>
        <div className={style.td}>骨密度值（g/cm²）</div>
        <div className={style.td}>年轻成人T-值评分</div>
        <div className={style.td}>与正常同龄人的Z-值评分</div>
        <div className={style.td}>ISCD诊断标准</div>
      </div>
      <div className={csn(style.body)}>
        {[1, 2].map((v, i) => {
          return (
            <div className={csn(style.list, "flex a-end j-between")} key={i}>
              <div className={style.td}>左侧股骨颈</div>
              <div className={style.td}>1.050</div>
              <div className={style.td}>-3.4</div>
              <div className={style.td}>1.0</div>
              {/* <div className={style.td}>若z值{">"}-2.0;则骨密度在同龄人范围</div> */}
              <div className={style.td}>若z值{"<"}=-2.0;则骨密度低于同龄人</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
const PrintInfo: FC<{}> = () => {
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
      <div className={style.hospital}>XX医院</div>
      <div className={style.theme}>双能X射线骨密度检测报告单</div>
      <div className={style.info}>
        <div className={style.title}>被检查者信息：</div>
        <div className={csn(style.base, "flex a-center wrap")}>
          <div className={csn(style.item)}>
            ID：{currenPatientStudyInfo?.id}
          </div>
          <div className={csn(style.item)}>
            姓名：{currenPatientStudyInfo?.name}
          </div>
          <div className={csn(style.item)}>
            性别：
            {currenPatientStudyInfo?.currentSex === "Female"
              ? "女"
              : currenPatientStudyInfo?.currentSex === "Male"
              ? "男"
              : "其他"}
          </div>
          <div className={csn(style.item)}>
            族裔：
            {currenPatientStudyInfo?.race === "Yellow"
              ? "亚洲"
              : currenPatientStudyInfo?.race === "White"
              ? "欧洲"
              : "非洲"}
          </div>
          <div className={csn(style.item)}> 年龄：{age}</div>
          <div className={csn(style.item)}>
            出生日期：
            {currenPatientStudyInfo?.birthday
              ? DateTime.fromISO(currenPatientStudyInfo.birthday + "").toFormat(
                  "yyyy-LL-dd",
                )
              : ""}
          </div>
          <div className={csn(style.item)}>
            检查部位： {projectName ? projectName.join(" + ") : "-"}
          </div>
        </div>
        <div className={csn(style.base, "flex")}>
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
  return (
    <div className={csn(style.imgs, "flex a-center")}>
      <div className={csn(style.item, style.normal)}>
        <img className={style.img} src={NormalImg} />
        <div className={style.desc}>骨质正常</div>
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
