import { CornerInfo, initialCtInfo } from "./cornorInfo"
import { InfoLocation, Infos, InfoContent } from "./infoLocation"
import { CornerSettingTemp, getCornerInfoColor } from "./cornerSetting"

export interface InfoPackage {
  topLeft: Infos
  topRight: Infos
  bottomLeft: Infos
  bottomRight: Infos
  bottom: Infos
  top: Infos
  right: Infos
  left: Infos
}
export function stringToCamel(s: string): string {
  let temp = s.split(" ")
  for (let i = 1; i < temp.length; i++) {
    temp[i] = temp[i]![0]!.toUpperCase() + temp[i]!.slice(1)
  }
  const result = temp.join("")
  return result
}

export const getDirection: (posture?: string) => {
  leftDirection: string
  rightDirection: string
  topDirection: string
  bottomDirection: string
} = (posture?: string) => {
  switch (posture) {
    case "HFS":
      return {
        leftDirection: "R",
        rightDirection: "L",
        topDirection: "S",
        bottomDirection: "I",
      }
    case "FFS":
      return {
        leftDirection: "L",
        rightDirection: "R",
        topDirection: "S",
        bottomDirection: "I",
      }
    case "HFDR":
      return {
        leftDirection: "S",
        rightDirection: "I",
        topDirection: "L",
        bottomDirection: "R",
      }
    case "FFDR":
      return {
        leftDirection: "S",
        rightDirection: "I",
        topDirection: "R",
        bottomDirection: "L",
      }
    case "HFP":
      return {
        leftDirection: "L",
        rightDirection: "R",
        topDirection: "I",
        bottomDirection: "S",
      }
    case "FFP":
      return {
        leftDirection: "R",
        rightDirection: "L",
        topDirection: "I",
        bottomDirection: "S",
      }
    case "HFDL":
      return {
        leftDirection: "I",
        rightDirection: "S",
        topDirection: "R",
        bottomDirection: "L",
      }
    case "FFDL":
      return {
        leftDirection: "I",
        rightDirection: "S",
        topDirection: "L",
        bottomDirection: "R",
      }
    default:
      return {
        leftDirection: "R",
        rightDirection: "L",
        topDirection: "S",
        bottomDirection: "I",
      }
  }
}
export const getInfoPackage = (i: Partial<CornerInfo>): InfoPackage => {
  const info = i
  type InfoId = keyof typeof info
  const topLeft = {
    info: CornerSettingTemp.topLeft
      .map((i) => ({
        text: info[stringToCamel(i) as InfoId],
        color: getCornerInfoColor(i),
      }))
      .filter((x) => x) as InfoContent[],
    position: InfoLocation.topLeft,
    display: true,
  }
  const topRight = {
    info: CornerSettingTemp.topRight
      .map((i) => ({
        text: info[stringToCamel(i) as InfoId],
        color: getCornerInfoColor(i),
      }))
      .filter((x) => x) as InfoContent[],
    position: InfoLocation.topRight,
    display: true,
  }
  const bottomLeft = {
    info: CornerSettingTemp.bottomLeft
      .map((x) => {
        return !Array.isArray(x)
          ? {
              text: info[stringToCamel(x) as InfoId],
              color: getCornerInfoColor(x),
            }
          : x
              .map((i) => ({
                text: info[stringToCamel(i) as InfoId],
                color: getCornerInfoColor(i),
              }))
              .filter((x) => x)
      })
      .filter((x) => x) as (InfoContent | InfoContent[])[],
    position: InfoLocation.bottomLeft,
    display: true,
  }
  const bottomRight = {
    info: CornerSettingTemp.bottomRight
      .map((x) => {
        return !Array.isArray(x)
          ? {
              text: info[stringToCamel(x) as InfoId],
              color: getCornerInfoColor(x),
            }
          : x
              .map((i) => ({
                text: info[stringToCamel(i) as InfoId],
                color: getCornerInfoColor(i),
              }))
              .filter((x) => x)
      })
      .filter((x) => x) as (InfoContent | InfoContent[])[],
    position: InfoLocation.bottomRight,
    display: true,
  }
  const bottom = {
    info: CornerSettingTemp.bottom
      .map((i) => ({
        text: info[stringToCamel(i) as InfoId],
        color: getCornerInfoColor(i),
      }))
      .filter((x) => x) as InfoContent[],
    position: InfoLocation.bottom,
    display: true,
  }
  const left = {
    info: CornerSettingTemp.left
      .map((i) => ({
        text: info[stringToCamel(i) as InfoId],
        color: getCornerInfoColor(i),
      }))
      .filter((x) => x) as InfoContent[],
    position: InfoLocation.left,
    display: true,
  }
  const right = {
    info: CornerSettingTemp.right
      .map((i) => ({
        text: info[stringToCamel(i) as InfoId],
        color: getCornerInfoColor(i),
      }))
      .filter((x) => x) as InfoContent[],
    position: InfoLocation.right,
    display: true,
  }
  const top = {
    info: CornerSettingTemp.top
      .map((i) => ({
        text: info[stringToCamel(i) as InfoId],
        color: getCornerInfoColor(i),
      }))
      .filter((x) => x) as InfoContent[],
    position: InfoLocation.top,
    display: true,
  }
  return {
    topLeft,
    topRight,
    bottomLeft,
    bottomRight,
    bottom,
    left,
    right,
    top,
  }
}
