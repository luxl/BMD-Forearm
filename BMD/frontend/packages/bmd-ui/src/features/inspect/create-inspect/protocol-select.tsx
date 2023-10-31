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
import {
  ProtocolTemplateIdMap,
  ProtocolType,
  ProtocolTypeZh,
} from "@atoms/study/protocol-scan-atom"
import { A, pipe } from "@mobily/ts-belt"

export const ProtocolSelect: FC<{
  types: string
  protocolIds: string[]
  onChange: (type: string) => void
}> = ({ types, onChange, protocolIds }) => {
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
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["FullBody"])
        ? false
        : true,
      descClass: csn(style.fullBody, style.desc),
    },
    {
      type: "LateralSpine",
      name: ProtocolTypeZh["LateralSpine"],
      position: "left",
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["LateralSpine"])
        ? false
        : true,
      img: LateralSpineImg,
      class: csn(style.item),
      descClass: csn(style.lateralSpine, style.desc),
    },
    {
      type: "SmallAnimal",
      name: ProtocolTypeZh["SmallAnimal"],
      position: "left",
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["SmallAnimal"])
        ? false
        : true,
      img: SmallAnimalImg,
      class: csn(style.item),
      descClass: csn(style.smallAnimalImg, style.desc),
    },
    {
      type: "OrthostaticSpine",
      name: ProtocolTypeZh["OrthostaticSpine"],
      position: "center",
      isDisabled: protocolIds.includes(
        ProtocolTemplateIdMap["OrthostaticSpine"],
      )
        ? false
        : true,
      img: null,
      class: csn(style.item, style.orthostaticSpine),
      descClass: csn(style.desc),
    },
    {
      type: "Hand",
      name: ProtocolTypeZh["Hand"],
      position: "center",
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["Hand"])
        ? false
        : true,
      img: null,
      class: csn(style.item, style.hand),
      descClass: csn(style.desc),
    },
    {
      type: "RightFemur",
      name: ProtocolTypeZh["RightFemur"],
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["RightFemur"])
        ? false
        : true,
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
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["LeftFemur"])
        ? false
        : true,
      class: csn(style.item, style.rightFemur),
      descClass: csn(style.desc),
    },
    {
      type: "Forearm",
      name: ProtocolTypeZh["Forearm"],
      position: "center",
      img: null,
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["Forearm"])
        ? false
        : true,
      class: csn(style.item, style.forearm),
      descClass: csn(style.desc),
    },
    {
      type: "OrthopedicKnee",
      name: ProtocolTypeZh["OrthopedicKnee"],
      position: "center",
      img: OrthopedicKneeImg,
      class: csn(style.item, style.orthopedicKnee),
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["OrthopedicKnee"])
        ? false
        : true,
      descClass: csn(style.desc),
    },
    {
      type: "OrthopedicHip",
      name: ProtocolTypeZh["OrthopedicHip"],
      position: "right",
      img: OrthopedicHipImg,
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["OrthopedicHip"])
        ? false
        : true,
      class: csn(style.item),
      descClass: csn(style.orthopedicHipImg, style.desc),
    },
    {
      type: "LeftFemurOrthostaticSpine",
      name: ProtocolTypeZh["LeftFemurOrthostaticSpine"],
      position: "right",
      img: LateralSpineOrthostaticSpineImg,
      isDisabled: protocolIds.includes(
        ProtocolTemplateIdMap["LeftFemurOrthostaticSpine"],
      )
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
      isDisabled: protocolIds.includes(
        ProtocolTemplateIdMap["LeftFemurRightFemur"],
      )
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
