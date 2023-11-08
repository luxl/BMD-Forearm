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
        <h4 className={style.item}>英纳瑞医疗科技(上海)有限公司 </h4>
        <div className={style.item}>
          本实用新型公开了一种可移动的骨密度仪，涉及骨密度仪技术领域。
          <br />
          本实用新型包括箱体的顶部设置有检测架，检测架的内部开设有第一滑槽和第二滑槽，检测架的内部设置有齿轮，齿轮的一侧设置有第一滑杆，第一滑杆与第一滑槽滑动连接。本实用新型通过齿轮、第一滑杆、第二滑杆、第一握杆和第二握杆的配合使用，可以通过齿轮同时使第一滑杆和第二滑杆移动，且第一滑杆与第二滑杆移动方向相反，进而可以在被检测人员手握第一握杆或者第二握杆时使第一握杆和第二握杆相互靠近或者远离，进而可以通过第一握杆和第二握杆固定被检测人员的手臂，同时还可以适用手臂长度不同的人员进行固定，有效的提高了该专利的适用范围。
        </div>
      </div>
      <div className={csn(style.bottom, "flex a-center")}>
        <div className={style.item}>联系方式：0000000000</div>
        <div className={style.item}>公司网址：xxxxxxxxxxxx</div>
      </div>
    </div>
  )
}
