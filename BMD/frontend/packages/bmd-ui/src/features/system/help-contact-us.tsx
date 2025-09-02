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
         英纳瑞医疗成立于 2022年，公司专注于提供全生命周期骨代谢管理全流程解决方案，致力于骨健康诊疗设备及人工智能大模型项目发展，业务模块涵盖了骨质疏松筛查、诊断、药物疗效评估、预防跌倒和家用骨痛治疗等五大板块，并通过自主创新的医疗设备和人工智能平台开展分级诊疗管理模式，联合多家知名三甲医院共同打造标准化骨代谢诊疗中心(BMC)，为患者提供全方位的骨健康诊疗设备及人工智能工作站，打通社区医院最后一公里的服务。英纳瑞医疗始终以“创新改变，生命更美”为使命，致力于成为国内领先的骨健康管理服务解决方案提供商，推动骨质疏松诊断和治疗的标准化，提升国产医疗设备的自主研发能力，为每一位患者提供优质的骨健康管理服务。
        </div>
        <div className={style.item}>
          公司地址：中国（上海）自由贸易试验区临港新片区新杨公路1666号2幢305室
        </div>
        <div className={style.item}>服务电话：400-1866-126</div>
        <div className={style.item}>公司网址：innoray-healthcare.com</div>
        <div className={style.item}>企业邮箱：postmaster@inno-ray.cn</div>
        <h4 className={style.title}>版本信息</h4>
        <div className={style.item}>设备名称：双能X射线骨密度仪</div>
        <div className={style.item}>设备型号：INNO M</div>
        <div className={style.item}>软件发布版本：1，完整版本：1.0.0.0</div>
        <div className={style.item}>制造商：英纳瑞医疗科技（上海）有限公司</div>
      </div>
    </div>
  )
}
