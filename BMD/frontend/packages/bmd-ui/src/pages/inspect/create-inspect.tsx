import VectorIcon from "@assets/icons/inspect/vector.svg"
import FullBodyImg from "@assets/imgs/inspect/body/full-body.png"
import { StepLine } from "@features/inspect/step-line"
import style from "@styles/pages/inspect/create-inspect.module.scss"
import { Button } from "antd"
import csn from "classnames"
import { FC } from "react"
import { useLocation } from "wouter"

export const CreateInspect: FC<{ patientId: string }> = ({ patientId }) => {
  const [location, setLocation] = useLocation()

  return <div className={csn(style.main, "flex")}>
    <div className={style.protocol}>
      <div className={style.theme}>检查项目</div>
      <div className={csn(style.bodyContent, "flex")}>
        <div className={csn(style.body, "flex a-center j-center")}>
          <img src={FullBodyImg} />
        </div>
        <div className={csn(style.list)}>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.icon}><VectorIcon /></div>
            <div className={style.title}>左股骨+正位脊柱</div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.icon}><VectorIcon /></div>
            <div className={style.title}>左股骨+正位脊柱</div>
          </div>
          {[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 11, 1, 1, 1, 1, 1, 1, 1, 1, 1].map((v, i) => {
            return <div className={csn(style.item, "flex a-center")} key={i}>
              <div className={style.icon}><VectorIcon /></div>
              <div className={style.title}>左股骨+正位脊柱</div>
            </div>
          })}

        </div>
      </div>
    </div>
    <div className={style.preview}>
      <div className={style.previewList}>
        <div className={style.theme}>检查预览</div>
        <div className={style.previewItem}>
          <div className={csn(style.info, "flex a-center wrap")}>
            {[1, 2, 3, 4, 5, 6].map((v, i) => {
              return (<div className={csn(style.item, "flex a-center j-between")} key={i}>
                <div className={style.title}>姓名</div>
                <div className={style.desc}>王二</div>
              </div>)
            })}
          </div>
          <div className={csn(style.risk, "flex")}>
            <div className={style.title}>风险因素</div>
            <div className={csn(style.list, "flex wrap")}>
              {[1, 2, 3, 4, 5, 6].map((v, i) => {
                return <div className={style.item} key={i}>腰椎脆性骨折</div>
              })}
            </div>
          </div>
          <div className={csn(style.info, style.doctor, "flex a-center wrap")}>
            {[1, 2, 3, 4,].map((v, i) => {
              return (<div className={csn(style.item, "flex a-center j-between")} key={i}>
                <div className={style.title}>姓名</div>
                <div className={style.desc}>姓名</div>
              </div>)
            })}
          </div>
        </div>
      </div>
      <div className={style.scan}>
        <div className={style.theme}>扫描队列</div>
        <div className={style.dateLine}>
          <StepLine stepList={
            [
              { title: "左侧股骨", status: "created", isLine: false, isCurrent: false },
              { title: "左侧股骨", status: "success", isLine: false, isCurrent: false },
              { title: "左侧股骨", status: "pending", isLine: false, isCurrent: false },
            ]
          }
          />
        </div>
      </div>
      <div className={csn(style.btns, "flex a-center j-center")}>
        <Button className={style.btn} size="large" onClick={() => setLocation("/patient-list")}>放弃检查</Button>
        <Button className={style.btn} size="large" type="primary" onClick={() => {
          const protocolId = "abc-20230617"
          setLocation("/inspect/" + patientId + "/patient/" + protocolId + "/protocol")
        }}>开始检查</Button>
      </div>
    </div>
  </div>
}