import { FC, useState, useEffect } from "react"
import style from "@styles/features/inspect/protocol-select.module.scss"
import csn from "classnames"
import FullBodyImg from "@assets/imgs/inspect/body/full-body.png"
import FullBodySelectImg from "@assets/imgs/inspect/body/full-body-select.png"
import LateralSpineImg from "@assets/imgs/inspect/body/lateral-spine.png"
import SmallAnimalImg from "@assets/imgs/inspect/body/small-animal.png"
import LateralSpineOrthostaticSpineImg from "@assets/imgs/inspect/body/lateral-spine-orthostatic-spine.png"
import BiFemurImg from "@assets/imgs/inspect/body/bi-femur.png"
import RightOrthopedicHipImg from "@assets/imgs/inspect/body/left-orthopedic-hip.png"
import LeftOrthopedicHipImg from "@assets/imgs/inspect/body/right-orthopedic-hip.png"
import OrthopedicKneeImg from "@assets/imgs/inspect/body/orthopedic-knee.png"
import {
  ProtocolTemplateIdMap,
  ProtocolType,
  ProtocolTypeZh,
} from "@atoms/study/protocol-scan-atom"
import { A, pipe } from "@mobily/ts-belt"

export const ProtocolSelect: FC<{
  protocolIds: string[]
  protocolId: string
  onChange: (id: string) => void
}> = ({ onChange, protocolIds, protocolId }) => {
  const list: {
    id: string
    type: ProtocolType
    name: string
    position: "left" | "center" | "right"
    img: string | null
    class: string
    isDisabled: boolean
    descClass: string
  }[] = [
    {
      id: ProtocolTemplateIdMap["FullBody"],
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
      id: ProtocolTemplateIdMap["LateralSpine"],
      type: "LateralSpine",
      name: ProtocolTypeZh["LateralSpine"],
      position: "left",
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["LateralSpine"])
        ? false
        : true,
      img: LateralSpineImg,
      class: csn(style.item, style.lateralSpine),
      descClass: csn(style.lateralSpine, style.desc),
    },
    {
      id: ProtocolTemplateIdMap["SmallAnimal"],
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
      id: ProtocolTemplateIdMap["OrthostaticSpine"],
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
      id: ProtocolTemplateIdMap["LeftHand"],
      type: "LeftHand",
      name: ProtocolTypeZh["LeftHand"],
      position: "center",
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["LeftHand"])
        ? false
        : true,
      img: null,
      class: csn(style.item, style.rightHand),
      descClass: csn(style.desc),
    },
    {
      id: ProtocolTemplateIdMap["RightHand"],
      type: "RightHand",
      name: ProtocolTypeZh["RightHand"],
      position: "center",
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["RightHand"])
        ? false
        : true,
      img: null,
      class: csn(style.item, style.leftHand),
      descClass: csn(style.desc),
    },
    {
      id: ProtocolTemplateIdMap["RightFemur"],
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
      id: ProtocolTemplateIdMap["LeftFemur"],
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
      id: ProtocolTemplateIdMap["LeftForearm"],
      type: "LeftForearm",
      name: ProtocolTypeZh["LeftForearm"],
      position: "center",
      img: null,
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["LeftForearm"])
        ? false
        : true,
      class: csn(style.item, style.rightForearm),
      descClass: csn(style.desc),
    },
    {
      id: ProtocolTemplateIdMap["RightForearm"],
      type: "RightForearm",
      name: ProtocolTypeZh["RightForearm"],
      position: "center",
      img: null,
      isDisabled: protocolIds.includes(ProtocolTemplateIdMap["RightForearm"])
        ? false
        : true,
      class: csn(style.item, style.leftForearm),
      descClass: csn(style.desc),
    },
    {
      id: ProtocolTemplateIdMap["LeftOrthopedicKnee"],
      type: "LeftOrthopedicKnee",
      name: ProtocolTypeZh["LeftOrthopedicKnee"],
      position: "center",
      img: OrthopedicKneeImg,
      class: csn(style.item, style.rightOrthopedicKnee),
      isDisabled: protocolIds.includes(
        ProtocolTemplateIdMap["LeftOrthopedicKnee"],
      )
        ? false
        : true,
      descClass: csn(style.desc),
    },
    {
      id: ProtocolTemplateIdMap["RightOrthopedicKnee"],
      type: "RightOrthopedicKnee",
      name: ProtocolTypeZh["RightOrthopedicKnee"],
      position: "center",
      img: OrthopedicKneeImg,
      class: csn(style.item, style.leftOrthopedicKnee),
      isDisabled: protocolIds.includes(
        ProtocolTemplateIdMap["RightOrthopedicKnee"],
      )
        ? false
        : true,
      descClass: csn(style.desc),
    },
    {
      id: ProtocolTemplateIdMap["LeftFemurOrthostaticSpine"],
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
      id: ProtocolTemplateIdMap["LeftFemurRightFemur"],
      type: "LeftFemurRightFemur",
      name: ProtocolTypeZh["LeftFemurRightFemur"],
      position: "right",
      img: BiFemurImg,
      isDisabled: protocolIds.includes(
        ProtocolTemplateIdMap["LeftFemurRightFemur"],
      )
        ? false
        : true,
      class: csn(style.item, style.biFemur),
      descClass: csn(style.biFemurImg, style.desc),
    },
    {
      id: ProtocolTemplateIdMap["LeftOrthopedicHip"],
      type: "LeftOrthopedicHip",
      name: ProtocolTypeZh["LeftOrthopedicHip"],
      position: "right",
      img: LeftOrthopedicHipImg,
      isDisabled: protocolIds.includes(
        ProtocolTemplateIdMap["LeftOrthopedicHip"],
      )
        ? false
        : true,
      class: csn(style.item, style.orthopedicHip, style.rightOrthopedicHip),
      descClass: csn(style.orthopedicHipImg, style.desc),
    },
    {
      id: ProtocolTemplateIdMap["RightOrthopedicHip"],
      type: "RightOrthopedicHip",
      name: ProtocolTypeZh["RightOrthopedicHip"],
      position: "right",
      img: RightOrthopedicHipImg,
      isDisabled: protocolIds.includes(
        ProtocolTemplateIdMap["RightOrthopedicHip"],
      )
        ? false
        : true,
      class: csn(style.item, style.orthopedicHip, style.leftOrthopedicHip),
      descClass: csn(style.orthopedicHipImg, style.desc),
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
                  v.id === protocolId ? csn(style.active) : "",
                  v.class,
                  v.isDisabled ? style.disabled : "",
                )}
                key={i}
                onClick={() => {
                  if (!v.isDisabled) onChange(v.id)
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
                  v.id === protocolId ? csn(style.active) : "",
                  v.class,
                  v.isDisabled ? style.disabled : "",
                )}
                key={i}
                onClick={() => {
                  if (!v.isDisabled) onChange(v.id)
                }}
              >
                {v.img ? (
                  <>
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
                  v.id === protocolId ? csn(style.active) : "",
                  v.class,
                  v.isDisabled ? style.disabled : "",
                )}
                key={i}
                onClick={() => {
                  if (!v.isDisabled) onChange(v.id)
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
