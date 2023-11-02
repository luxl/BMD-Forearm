import { ImageRoi } from "@schema/analysis/analysis-roi-schema"
import { RoiDemo } from "./roiDemo"
import { match } from "ts-pattern"
import { mat4 } from "gl-matrix"

export const roiToEntity = (roi: ImageRoi) => {
  return match(roi.Kind)
    .with("left-femur-roi", () => {})
    .with("atypical-femur-roi", () => {})
    .with("base-roi", () => {})
    .with("biFemur-roi", () => {})
    .with("forearm-roi", () => {})
    .with("full-body-roi", () => {})
    .with("hand-roi", () => {})
    .with("kid-roi", () => {})
    .with("lateral-spine-roi", () => {})

    .with("orthopedic-hip-roi", () => {})
    .with("orthopedic-knee-roi", () => {})
    .with("orthostatic-spine-roi", () => {})
    .with("right-femur-roi", () => {})
    .with("small-animal-roi", () => {})
    .exhaustive()
}

export const roiToEntity2 = (roi: ImageRoi) => (worldClient: mat4) => {
  switch (roi.Kind) {
    case "left-femur-roi":
    case "atypical-femur-roi":
    case "base-roi":
    case "biFemur-roi":
    case "forearm-roi":
    case "full-body-roi":
    case "hand-roi":
    case "kid-roi":
    case "lateral-spine-roi":
    case "orthopedic-hip-roi":
    case "orthopedic-knee-roi":
    case "orthostatic-spine-roi":
    case "right-femur-roi":
    case "small-animal-roi":
      return
  }
}
