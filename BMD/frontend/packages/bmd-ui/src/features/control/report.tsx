import style from "@styles/features/control/qa-report.module.scss"
import csn from "classnames"
import { FC, useEffect, useRef, useState } from "react"
import { useReactToPrint } from "react-to-print"

export const QaReport: FC<{
  setElement: React.Dispatch<React.SetStateAction<HTMLDivElement | null>>
}> = ({ setElement }) => {
  const [list, setList] = useState(phantomInformation)
  const pdfRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (pdfRef) setElement(pdfRef.current)
  }, [pdfRef])

  return (
    <div className={style.main} ref={pdfRef}>
      <div className={style.hospital}>xx 医院</div>
      <div className={style.report}>每日QA报告</div>
      <div className={style.content}>
        <div className={csn(style.group, style.groupLine)}>
          <div className={style.theme}>体模信息：</div>
          <div className={csn(style.list, "flex a-center wrap")}>
            {list.map((v, k) => {
              return (
                <div className={csn(style.item, "flex a-center")} key={k}>
                  <div className={style.label}>{v.label}：</div>
                  <div className={style.desc}>{v.desc}</div>
                </div>
              )
            })}
          </div>
        </div>
        <div className={csn(style.group, style.center)}>
          <div className={style.theme}>检测结果：</div>
          <div className={style.chart}></div>
          <div className={style.chart}></div>
        </div>
        <div className={style.group}>
          <div className={style.notes}>备注：</div>
        </div>
      </div>
    </div>
  )
}
const phantomInformation: {
  label: string
  desc: string
}[] = [
  {
    label: "名称",
    desc: "QA校准块",
  },
  {
    label: "骨密度值高",
    desc: "XX",
  },
  {
    label: "骨密度值高",
    desc: "XX",
  },
  {
    label: "骨密度值高",
    desc: "XX",
  },
  {
    label: "检查日期",
    desc: "2024-01-05",
  },
  {
    label: "操作员",
    desc: "张三",
  },
]
