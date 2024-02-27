import { CornerInfo, initCornerInfoCT } from "./cornor-info"
import { InfoPositon, Infos, InfoText } from "./info-position"
import { CornerSettingTemp, getCornerInfoColor } from "./setting-data"

export function stringToCamel(s: string): string {
  let temp = s.split(" ")
  for (let i = 1; i < temp.length; i++) {
    temp[i] = temp[i]![0]!.toUpperCase() + temp[i]!.slice(1)
  }
  const result = temp.join("")
  return result
}

export interface InfoCollection {
  topLeft: Infos
  topRight: Infos
  bottomLeft: Infos
  bottomRight: Infos
  bottom: Infos
  top: Infos
  right: Infos
  left: Infos
}

export const getInfoCollection = (i: Partial<CornerInfo>): InfoCollection => {
  const info = i
  type InfoKey = keyof typeof info
  const topLeft = {
    info: CornerSettingTemp.topLeft
      .map((i) => {
        const result = {
          text: info[stringToCamel(i) as InfoKey],
          color: getCornerInfoColor(i),
        }
        console.log(
          "aaa",
          result,
          i,
          stringToCamel(i),
          info[stringToCamel(i) as InfoKey],
        )
        return result
      })
      .filter((x) => x.text) as InfoText[],
    position: InfoPositon.topLeft,
    display: true,
  }
  const topRight = {
    info: CornerSettingTemp.topRight
      .map((i) => ({
        text: info[stringToCamel(i) as InfoKey],
        color: getCornerInfoColor(i),
      }))
      .filter((x) => x.text) as InfoText[],
    position: InfoPositon.topRight,
    display: true,
  }
  const a = stringToCamel("membrane size")
  console.log(
    "topleft: ",
    CornerSettingTemp.topLeft,
    topLeft,
    i,
    a,
    i[a as InfoKey],
  )
  const bottomLeft = {
    info: CornerSettingTemp.bottomLeft
      .map((x) => {
        return !Array.isArray(x)
          ? {
              text: info[stringToCamel(x) as InfoKey],
              color: getCornerInfoColor(x),
            }
          : x
              .map((i) => ({
                text: info[stringToCamel(i) as InfoKey],
                color: getCornerInfoColor(i),
              }))
              .filter((x) => x.text)
      })
      .filter((x) => x) as (InfoText | InfoText[])[],
    position: InfoPositon.bottomLeft,
    display: true,
  }
  const bottomRight = {
    info: CornerSettingTemp.bottomRight
      .map((x) => {
        return !Array.isArray(x)
          ? {
              text: info[stringToCamel(x) as InfoKey],
              color: getCornerInfoColor(x),
            }
          : x
              .map((i) => ({
                text: info[stringToCamel(i) as InfoKey],
                color: getCornerInfoColor(i),
              }))
              .filter((x) => x.text)
      })
      .filter((x) => x) as (InfoText | InfoText[])[],
    position: InfoPositon.bottomRight,
    display: true,
  }
  const bottom = {
    info: CornerSettingTemp.bottom
      .map((i) => ({
        text: info[stringToCamel(i) as InfoKey],
        color: getCornerInfoColor(i),
      }))
      .filter((x) => x.text) as InfoText[],
    position: InfoPositon.bottom,
    display: true,
  }
  const left = {
    info: CornerSettingTemp.left
      .map((i) => ({
        text: info[stringToCamel(i) as InfoKey],
        color: getCornerInfoColor(i),
      }))
      .filter((x) => x.text) as InfoText[],
    position: InfoPositon.left,
    display: true,
  }
  const right = {
    info: CornerSettingTemp.right
      .map((i) => ({
        text: info[stringToCamel(i) as InfoKey],
        color: getCornerInfoColor(i),
      }))
      .filter((x) => x.text) as InfoText[],
    position: InfoPositon.right,
    display: true,
  }
  const top = {
    info: CornerSettingTemp.top
      .map((i) => ({
        text: info[stringToCamel(i) as InfoKey],
        color: getCornerInfoColor(i),
      }))
      .filter((x) => x.text) as InfoText[],
    position: InfoPositon.top,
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

// export const infosTemp = () => {
//   const info = initCornerInfoCT();
//   type InfoKey = keyof typeof info;
//   const topLeft = {
//     info: CornerSettingTemp.topLeft
//       .map((x) => info[stringToCamel(x) as InfoKey])
//       .filter((x) => x) as string[],
//     position: InfoPositon.topLeft,
//     display: true,
//   };
//   const topRight = {
//     info: CornerSettingTemp.topRight
//       .map((x) => info[stringToCamel(x) as InfoKey])
//       .filter((x) => x) as string[],
//     position: InfoPositon.topRight,
//     display: true,
//   };
//   const bottomLeft = {
//     info: CornerSettingTemp.bottomLeft
//       .map((x) => {
//         return typeof x === "string"
//           ? info[stringToCamel(x) as InfoKey]
//           : x.map((i) => info[stringToCamel(i) as InfoKey]).filter((x) => x);
//       })
//       .filter((x) => x) as (string | string[])[],
//     position: InfoPositon.bottomLeft,
//     display: true,
//   };
//   const bottomRight = {
//     info: CornerSettingTemp.bottomRight
//       .map((x) => {
//         return typeof x === "string"
//           ? info[stringToCamel(x) as InfoKey]
//           : x.map((i) => info[stringToCamel(i) as InfoKey]).filter((x) => x);
//       })
//       .filter((x) => x) as (string | string[])[],
//     position: InfoPositon.bottomRight,
//     display: true,
//   };
//   const bottom = {
//     info: CornerSettingTemp.bottom
//       .map((x) => info[stringToCamel(x) as InfoKey])
//       .filter((x) => x) as string[],
//     position: InfoPositon.bottom,
//     display: true,
//   };
//   const left = {
//     info: CornerSettingTemp.left
//       .map((x) => info[stringToCamel(x) as InfoKey])
//       .filter((x) => x) as string[],
//     position: InfoPositon.left,
//     display: true,
//   };
//   const right = {
//     info: CornerSettingTemp.right
//       .map((x) => info[stringToCamel(x) as InfoKey])
//       .filter((x) => x) as string[],
//     position: InfoPositon.right,
//     display: true,
//   };
//   const top = {
//     info: CornerSettingTemp.top
//       .map((x) => info[stringToCamel(x) as InfoKey])
//       .filter((x) => x) as string[],
//     position: InfoPositon.top,
//     display: true,
//   };
//   return {
//     topLeft,
//     topRight,
//     bottomLeft,
//     bottomRight,
//     bottom,
//     left,
//     right,
//     top,
//   };
// };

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
