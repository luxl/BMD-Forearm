import { FC } from "react";
import style from "@styles/features/inspect/protocol-select.module.scss"
import csn from "classnames"
import FullBodyImg from "@assets/imgs/inspect/body/full-body.png"
import FullBodySelectImg from "@assets/imgs/inspect/body/full-body-select.png"
import LateralSpineImg from "@assets/imgs/inspect/body/lateral-spine.png"
import SmallAnimalImg from "@assets/imgs/inspect/body/small-animal.png"
import LateralSpineOrthostaticSpineImg from "@assets/imgs/inspect/body/lateral-spine-orthostatic-spine.png"
import BiFemurImg from "@assets/imgs/inspect/body/bi-femur.png"
import OrthopedicHipImg from "@assets/imgs/inspect/body/orthopedic-hip.png"
import OrthopedicKneeImg from "@assets/imgs/inspect/body/orthopedic-knee.png"

export const ProtocolSelect: FC<{}> = () => {
  return <div className={csn(style.body, "flex a-center j-center")}>
    <div className={csn(style.left, "flex column j-between a-start")}>
      <div className={csn(style.item, style.active)}>
        <img src={FullBodySelectImg} />
        <div className={csn(style.fullBody, style.desc)}>全身</div>
      </div>
      <div className={style.item}>
        <img src={LateralSpineImg} />
        <div className={csn(style.lateralSpine, style.desc)}>侧位脊柱</div>
      </div>
      <div className={style.item}>
        <img src={SmallAnimalImg} />
        <div className={csn(style.smallAnimalImg, style.desc)}>小动物</div>
      </div>
    </div>
    <div className={style.center}>
      <img className={style.bodyImg} src={FullBodyImg} />
      <div className={csn(style.item, style.active, style.orthostaticSpine)}>
        <div className={style.desc}>正位脊柱</div>
      </div>
      <div className={csn(style.item, style.hand)}>
        <div className={style.desc}>手</div>
      </div>
      <div className={csn(style.item, style.leftFemur)}>
        <div className={style.desc}>左侧股骨</div>
      </div>
      <div className={csn(style.item, style.rightFemur)}>
        <div className={style.desc}>右侧股骨</div>
      </div>
      <div className={csn(style.item, style.forearm)}>
        <div className={style.desc}>前臂</div>
      </div>
      <div className={csn(style.item, style.orthopedicKnee)}>
        <img className={style.img} src={OrthopedicKneeImg} />
        <img className={style.img} src={OrthopedicKneeImg} />
        <div className={style.desc}>矫形膝</div>
      </div>
    </div>
    <div className={csn(style.right, "flex column j-between a-end")}>
      <div className={style.item}>
        <img src={LateralSpineOrthostaticSpineImg} />
        <div className={csn(style.lateralSpineOrthostaticSpineImg, style.desc)}>左侧股骨头+正位脊柱</div>
      </div>
      <div className={style.item}>
        <img src={BiFemurImg} />
        <div className={csn(style.biFemurImg, style.desc)}>双股骨</div>
      </div>
      <div className={style.item}>
        <img src={OrthopedicHipImg} />
        <div className={csn(style.orthopedicHipImg, style.desc)}>矫形髋</div>
      </div>
    </div>
  </div>
}