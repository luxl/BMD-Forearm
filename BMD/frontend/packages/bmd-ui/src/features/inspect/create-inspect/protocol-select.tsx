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
  protocolTypes: string[]
  onChange: (type: string) => void
}> = ({ types, onChange, protocolTypes }) => {
  const list: {
    type: ProtocolType
    name: string
    position: "left" | "center" | "right"
    img: string | null
    class: string
    isDisabled: boolean
    descClass: string
  }[] = [
    {
      type: "FullBody",
      name: ProtocolTypeZh["FullBody"],
      position: "left",
      img: FullBodySelectImg,
      class: csn(style.item),
      isDisabled: protocolTypes.includes("FullBody") ? false : true,
      descClass: csn(style.fullBody, style.desc),
    },
    {
      type: "LateralSpine",
      name: ProtocolTypeZh["LateralSpine"],
      position: "left",
      isDisabled: protocolTypes.includes("LateralSpine") ? false : true,
      img: LateralSpineImg,
      class: csn(style.item),
      descClass: csn(style.lateralSpine, style.desc),
    },
    {
      type: "SmallAnimal",
      name: ProtocolTypeZh["SmallAnimal"],
      position: "left",
      isDisabled: protocolTypes.includes("SmallAnimal") ? false : true,
      img: SmallAnimalImg,
      class: csn(style.item),
      descClass: csn(style.smallAnimalImg, style.desc),
    },
    {
      type: "OrthostaticSpine",
      name: ProtocolTypeZh["OrthostaticSpine"],
      position: "center",
      isDisabled: protocolTypes.includes("OrthostaticSpine") ? false : true,
      img: null,
      class: csn(style.item, style.orthostaticSpine),
      descClass: csn(style.desc),
    },
    {
      type: "Hand",
      name: ProtocolTypeZh["Hand"],
      position: "center",
      isDisabled: protocolTypes.includes("Hand") ? false : true,
      img: null,
      class: csn(style.item, style.hand),
      descClass: csn(style.desc),
    },
    {
      type: "RightFemur",
      name: ProtocolTypeZh["RightFemur"],
      isDisabled: protocolTypes.includes("RightFemur") ? false : true,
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
      isDisabled: protocolTypes.includes("LeftFemur") ? false : true,
      class: csn(style.item, style.rightFemur),
      descClass: csn(style.desc),
    },
    {
      type: "Forearm",
      name: ProtocolTypeZh["Forearm"],
      position: "center",
      img: null,
      isDisabled: protocolTypes.includes("Forearm") ? false : true,
      class: csn(style.item, style.forearm),
      descClass: csn(style.desc),
    },
    {
      type: "OrthopedicKnee",
      name: ProtocolTypeZh["OrthopedicKnee"],
      position: "center",
      img: OrthopedicKneeImg,
      class: csn(style.item, style.orthopedicKnee),
      isDisabled: protocolTypes.includes("OrthostaticSpine") ? false : true,
      descClass: csn(style.desc),
    },
    {
      type: "OrthopedicHip",
      name: ProtocolTypeZh["OrthopedicHip"],
      position: "right",
      img: OrthopedicHipImg,
      isDisabled: protocolTypes.includes("OrthopedicHip") ? false : true,
      class: csn(style.item),
      descClass: csn(style.orthopedicHipImg, style.desc),
    },
    {
      type: "LeftFemurOrthostaticSpine",
      name: ProtocolTypeZh["LeftFemurOrthostaticSpine"],
      position: "right",
      img: LateralSpineOrthostaticSpineImg,
      isDisabled:
        protocolTypes.includes("LeftFemurOrthostaticSpine") ||
        protocolTypes.includes("OrthostaticSpineLeftFemur")
          ? false
          : true,
      class: csn(style.item),
      descClass: csn(style.lateralSpineOrthostaticSpineImg, style.desc),
    },
    {
      type: "LeftFemurRightFemur",
      name: ProtocolTypeZh["LeftFemurRightFemur"],
      position: "right",
      img: BiFemurImg,
      isDisabled:
        protocolTypes.includes("LeftFemurRightFemur") ||
        protocolTypes.includes("RightFemurLeftFemur")
          ? false
          : true,
      class: csn(style.item),
      descClass: csn(style.biFemurImg, style.desc),
    },
  ]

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
                  v.isDisabled ? style.disabled : "",
                )}
                key={i}
                onClick={() => {
                  if (!v.isDisabled) onChange(v.type)
                }}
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
                  v.isDisabled ? style.disabled : "",
                )}
                key={i}
                onClick={() => {
                  if (!v.isDisabled) onChange(v.type)
                }}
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
                  v.isDisabled ? style.disabled : "",
                )}
                key={i}
                onClick={() => {
                  if (!v.isDisabled) onChange(v.type)
                }}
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
