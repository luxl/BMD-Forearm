import { FC, useState, useEffect } from "react"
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
import { ProtocolType, ProtocolTypeZh } from "@atoms/study/protocol-scan-atom"
import { A, pipe } from "@mobily/ts-belt"

export const ProtocolSelect: FC<{
  types: string
  onChange: (type: string) => void
}> = ({ types, onChange }) => {
  return (
    <div className={csn(style.body, "flex a-center j-center")}>
      <div className={csn(style.left, "flex column j-between a-start")}>
        {list
          .filter((s) => s.position === "left")
          .map((v, i) => {
            return (
              <div
                className={csn(
                  v.type === types ? csn(style.active) : "",
                  v.class,
                )}
                key={i}
                onClick={() => onChange(v.type)}
              >
                {v.img ? <img src={v.img} /> : ""}
                <div className={v.descClass}>{v.name}</div>
              </div>
            )
          })}
      </div>
      <div className={style.center}>
        <img className={style.bodyImg} src={FullBodyImg} />
        {list
          .filter((s) => s.position === "center")
          .map((v, i) => {
            return (
              <div
                className={csn(
                  v.type === types ? csn(style.active) : "",
                  v.class,
                )}
                key={i}
                onClick={() => onChange(v.type)}
              >
                {v.img ? (
                  <>
                    <img className={style.img} src={v.img} />
                    <img className={style.img} src={v.img} />
                  </>
                ) : (
                  ""
                )}
                <div className={v.descClass}>{v.name}</div>
              </div>
            )
          })}
      </div>
      <div className={csn(style.right, "flex column j-between a-end")}>
        {list
          .filter((s) => s.position === "right")
          .map((v, i) => {
            return (
              <div
                className={csn(
                  v.type === types ? csn(style.active) : "",
                  v.class,
                )}
                key={i}
                onClick={() => onChange(v.type)}
              >
                {v.img ? <img src={v.img} /> : ""}
                <div className={v.descClass}>{v.name}</div>
              </div>
            )
          })}
      </div>
    </div>
  )
}
const list: {
  type: ProtocolType
  name: string
  position: "left" | "center" | "right"
  img: string | null
  class: string
  descClass: string
}[] = [
  {
    type: "FullBody",
    name: ProtocolTypeZh["FullBody"],
    position: "left",
    img: FullBodySelectImg,
    class: csn(style.item),
    descClass: csn(style.fullBody, style.desc),
  },
  {
    type: "LateralSpine",
    name: ProtocolTypeZh["LateralSpine"],
    position: "left",
    img: LateralSpineImg,
    class: csn(style.item),
    descClass: csn(style.lateralSpine, style.desc),
  },
  {
    type: "SmallAnimal",
    name: ProtocolTypeZh["SmallAnimal"],
    position: "left",
    img: SmallAnimalImg,
    class: csn(style.item),
    descClass: csn(style.smallAnimalImg, style.desc),
  },
  {
    type: "OrthostaticSpine",
    name: ProtocolTypeZh["OrthostaticSpine"],
    position: "center",
    img: null,
    class: csn(style.item, style.orthostaticSpine),
    descClass: csn(style.desc),
  },
  {
    type: "Hand",
    name: ProtocolTypeZh["Hand"],
    position: "center",
    img: null,
    class: csn(style.item, style.hand),
    descClass: csn(style.desc),
  },
  {
    type: "RightFemur",
    name: ProtocolTypeZh["RightFemur"],
    position: "center",
    img: null,
    class: csn(style.item, style.leftFemur),
    descClass: csn(style.desc),
  },
  {
    type: "LeftFemur",
    name: ProtocolTypeZh["LeftFemur"],
    position: "center",
    img: null,
    class: csn(style.item, style.rightFemur),
    descClass: csn(style.desc),
  },
  {
    type: "Forearm",
    name: ProtocolTypeZh["Forearm"],
    position: "center",
    img: null,
    class: csn(style.item, style.forearm),
    descClass: csn(style.desc),
  },
  {
    type: "OrthopedicKnee",
    name: ProtocolTypeZh["OrthopedicKnee"],
    position: "center",
    img: OrthopedicKneeImg,
    class: csn(style.item, style.orthopedicKnee),
    descClass: csn(style.desc),
  },
  {
    type: "LeftFemurOrthostaticSpine",
    name: ProtocolTypeZh["LeftFemurOrthostaticSpine"],
    position: "right",
    img: LateralSpineOrthostaticSpineImg,
    class: csn(style.item),
    descClass: csn(style.lateralSpineOrthostaticSpineImg, style.desc),
  },
  {
    type: "LeftFemurRightFemur",
    name: ProtocolTypeZh["LeftFemurRightFemur"],
    position: "right",
    img: BiFemurImg,
    class: csn(style.item),
    descClass: csn(style.biFemurImg, style.desc),
  },
  {
    type: "OrthopedicHip",
    name: ProtocolTypeZh["OrthopedicHip"],
    position: "right",
    img: OrthopedicHipImg,
    class: csn(style.item),
    descClass: csn(style.orthopedicHipImg, style.desc),
  },
]
