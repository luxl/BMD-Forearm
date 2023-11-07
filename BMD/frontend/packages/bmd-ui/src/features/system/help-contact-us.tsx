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
      <div className={style.list}>
        <div className={style.item}>
          通用电气公司，即美国通用电气公司（General Electric
          Company，简称GE，创立于1892年，又称奇异公司，NYSE：GE），
        </div>
        <div className={style.item}>
          是世界上最大的提供技术和服务业务的跨国公司，总部位于美国波士顿。自从托马斯·阿尔瓦·爱迪生创建了通用电气公司以来，GE在公司多元化发展当中逐步成长为出色的跨国公司，业务遍及世界上100多个国家，拥有员工315,000人。 
        </div>
        <div className={style.item}>
           [1]  2016年10月，通用电气公司排2016年全球100大最有价值品牌第十名。
        </div>
        <div className={style.item}>
           [2]  2017年6月1日宣布，在天津空港经济区启用其首个美国以外、服务于多个业务部门的智能制造技术中心。
        </div>
        <div className={style.item}>
           [3]  在2019年7月22日发布的2019年《财富》世界500强排行榜中，排名第48。
        </div>
        <div className={style.item}>
           [4]  2017年6月，《2017年BrandZ最具价值全球品牌100强》公布，通用电气公司排名第19位。
        </div>
        <div className={style.item}>
           [5]  2018年12月18日，世界品牌实验室编制的《2018世界品牌500强》揭晓，通用电气公司排名第14位。
        </div>
        <div className={style.item}> [6]  2019年财富世界500强排行第48位。 </div>
        <div className={style.item}>
           [7]  2019年10月，Interbrand发布的全球品牌百强榜排名19。
        </div>
        <div className={style.item}>
           [8] 2020年7月，福布斯2020全球品牌价值100强发布，通用电气公司排名第20位。
        </div>
      </div>
      <div className={csn(style.bottom, "flex a-center")}>
        <div className={style.item}>联系方式：0000000000</div>
        <div className={style.item}>公司网址：xxxxxxxxxxxx</div>
      </div>
    </div>
  )
}
