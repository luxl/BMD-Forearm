import { operatorApiClient } from "@api/operator-api"
import { OperatorListAtom } from "@atoms/user-atom"
import style from "@styles/features/system/settings-contact-us.module.scss"
import { Button, Form, Input, message } from "antd"
import { FormInstance } from "antd/lib/form/Form"
import { useAtom } from "jotai"
import { FC, useRef } from "react"
import * as uuid from "uuid"
import csn from "classnames"
import LogoImg from "@assets/imgs/system/logo.png"

export const HelpContactUs: FC<{}> = () => {
  return (
    <div className={csn(style.main, "flex column")}>
      <div className={style.logo}>
        <img className={style.img} src={LogoImg} />
      </div>
      <div className={style.list} style={{ userSelect: "text" }}>
        <h4 className={style.title}>公司简介</h4>
        <div className={style.item}>
          英纳瑞医疗成立于2021年，是国内领先的骨健康医疗器械与解决方案供应商。经过多年的研发实践,公司已完成多项高新医疗器械产品的研究开发，研发产品应用广泛，应用场景覆盖各级医院的多学科诊室，同时提供家用级骨骼健康设备，公司研发团队成员均来自中国科学研究院和上海交通大学拥有强大的研发及创新能力。
          <br />
          公司致力关爱每一个中国人的骨健康，从骨质疏松筛查诊断，随访药物疗效评估，康复治疗评估和家用骨痛治疗方案等五大板块，建立并完善中国人的骨质疏松数据库。
        </div>
        <div className={style.item}>
          公司地址：中国（上海）自由贸易试验区临港新片区新杨公路1666号2幢305室
        </div>
        <div className={style.item}>服务电话：4001-866-126</div>
        <div className={style.item}>公司网址：innoray-healthcare.com</div>
        <div className={style.item}>企业邮箱：postmaster@inno-ray.cn</div>
        <h4 className={style.title}>版本信息</h4>
        <div className={style.item}>设备名称：双能X射线骨密度仪</div>
        <div className={style.item}>设备型号：INNO E</div>
        <div className={style.item}>软件发布版本：1，完整版本：1.0.0.4</div>
        <div className={style.item}>制造商：英纳瑞医疗科技（上海）有限公司</div>
      </div>
    </div>
  )
}
