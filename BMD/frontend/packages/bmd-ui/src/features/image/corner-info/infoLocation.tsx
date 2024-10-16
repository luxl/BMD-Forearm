import { css, cx } from "emotion"
import { FC, useCallback, useMemo, useState } from "react"
import {
  isLevel,
  isWidth,
  isWidthAndLevel as isWL,
  normalizeWidthLevel as normalizeWidthLevel,
  widthFromInfo,
} from "./widthLevel"
import styles from "@styles/features/corner-info/corner-info.module.scss"
import csn from "classnames"

export enum InfoLocation {
  topLeft = "topLeft",
  topRight = "topRight",
  bottomLeft = "bottomLeft",
  bottomRight = "bottomRight",
  topRightWithScroller = "fourTopRight",
  bottomRightWithScroller = "fourBottomRight",
  left = "left",
  right = "right",
  bottom = "bottom",
  top = "top",
}
export interface InfoContent {
  text: string
  color: string
}
export interface Infos {
  //   info: Info | string[];
  info: (InfoContent | InfoContent[])[]
  position: InfoLocation
  display: boolean
}

const infoLocationToClass = (position: InfoLocation) => {
  switch (position) {
    case InfoLocation.bottomRight:
      return styles.bottomRight
    case InfoLocation.bottom:
      return styles.bottom
    case InfoLocation.top:
      return styles.top
    case InfoLocation.right:
      return styles.right
    case InfoLocation.left:
      return styles.left
    case InfoLocation.topLeft:
      return styles.topLeft
    case InfoLocation.topRight:
      return styles.topRight
    case InfoLocation.bottomLeft:
      return styles.bottomLeft

    default:
      return styles.topLeft
  }
}

export const InfosComponent: FC<{
  infos: Infos
  changeWidth?: (width: number) => void
  changeLevel?: (level: number) => void
}> = ({ infos, changeLevel, changeWidth }) => {
  const showedStyle = useMemo(
    () => infoLocationToClass(infos.position),
    [infos.position],
  )
  const [placeHolderStyle, setPlaceHoldStyle] = useState(
    () => styles.placecHolder!,
  )
  const [displayStyle, setDisplayStyle] = useState(() => styles.display!)
  const [inputStyle, setInputStyle] = useState(() => styles.inputDisable!)

  const setInputBoxStyle = useCallback(() => {
    setInputStyle((x) => styles.inputVisible!)
    setPlaceHoldStyle((x) => styles.intpuPlaceHolder!)
    setDisplayStyle((x) => styles.displayHidden!)
  }, [])

  const setShowStyle = useCallback(() => {
    setPlaceHoldStyle(() => styles.placeholder!)
    setDisplayStyle(() => styles.display!)
    setInputStyle(() => styles.inputDisable!)
  }, [])

  const oneDiv = (i: string, index: number, color: string) => {
    const colorStyle = css`
      color: ${color};
      user-select: none;
    `
    if (changeLevel && changeWidth) {
      if (!isWL(i) && !isWidth(i) && !isLevel(i)) {
        return (
          <div className={colorStyle} key={index}>
            {i}
          </div>
        )
      } else if (isWidth(i)) {
        return widthLevelComponrnt(changeWidth)(
          i,
          "width",
          color,
          inputStyle,
          placeHolderStyle,
          displayStyle,
          setShowStyle,
          setInputBoxStyle,
        )
      } else if (isLevel(i)) {
        return widthLevelComponrnt(changeLevel)(
          i,
          "level",
          color,
          inputStyle,
          placeHolderStyle,
          displayStyle,
          setShowStyle,
          setInputBoxStyle,
        )
      } else {
        return (
          <div className={colorStyle} key={index}>
            {i}
          </div>
        )
      }
    } else {
      return (
        <div className={colorStyle} key={index}>
          {i}
        </div>
      )
    }
  }

  const InfosContent: FC<{ infos: (InfoContent | InfoContent[])[] }> = ({
    infos,
  }) => {
    return infos.map((i, index) =>
      !Array.isArray(i) ? (
        oneDiv(i.text, index, i.color)
      ) : (
        <div key={index} className={csn("flex", "row", styles.gap)}>
          {i.map((x, i2) => oneDiv(x.text, i2, x.color))}
        </div>
      ),
    )
  }
  return (
    <div
      className={csn(
        showedStyle,
        styles.common,
        infos.display ? "inline" : "hidden",
      )}
    >
      <InfosContent infos={infos.info}></InfosContent>
    </div>
  )
}

const widthLevelComponrnt =
  (update: (value: number) => void) =>
  (
    text: string,
    name: string,
    color: string,
    styleForInput: string,
    styleForDisplayPlaceholder: string,
    styleForDisplay: string,
    setShowStyle: () => void,
    setInputboxStyle: () => void,
  ) => {
    return (
      <div style={{ pointerEvents: "all" }} key={name}>
        <div className={styles.input}>
          <div style={{ display: "inline-block" }}>{name}</div>
          <input
            style={{
              border: "0",
              background: "none",
              outline: "none",
              margin: "0",
              height: "22px",
              paddingLeft: "2px",
              color,
            }}
            className={styleForInput}
            type="number"
            value={widthFromInfo(text)[0]}
            onChange={(e) => {
              update(parseFloat(e.target.value))
            }}
            onBlur={(e) => {
              setShowStyle()
              update(parseFloat(e.target.value))
            }}
          />
          <div
            className={styleForDisplayPlaceholder}
            onClick={(e) => {
              setInputboxStyle()
            }}
          >
            {widthFromInfo(text)[0]}
          </div>
          <div className={styleForDisplay} onClick={(e) => setInputboxStyle()}>
            {normalizeWidthLevel(widthFromInfo(text)[0]!)}
          </div>
        </div>
      </div>
    )
  }
