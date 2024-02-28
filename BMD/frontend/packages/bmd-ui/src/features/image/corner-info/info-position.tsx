import { css, cx } from "emotion"
import { FC, useCallback, useMemo, useState } from "react"
import {
  display,
  displayHidden,
  displayPlaceholderForDisplay,
  displayPlaceholderForInput,
  input,
  inputDisabled,
  inputVisible,
  isLevel,
  isWidth,
  isWidthAndLevel,
  simplifyWidthAndLevel,
  widthFromInfo,
} from "./window-corner-info"
import styles from "@styles/features/corner-info/corner-info.module.scss"
import csn from "classnames"

export enum InfoPositon {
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
export interface InfoText {
  text: string
  color: string
}
export interface Infos {
  //   info: Info | string[];
  info: (InfoText | InfoText[])[]
  position: InfoPositon
  display: boolean
}

const infoPositionToStyle = (position: InfoPositon) => {
  switch (position) {
    case InfoPositon.topLeft:
      return styles.topLeft
    case InfoPositon.topRight:
      return styles.topRight
    case InfoPositon.bottomLeft:
      return styles.bottomLeft
    case InfoPositon.bottomRight:
      return styles.bottomRight
    case InfoPositon.bottom:
      return styles.bottom
    case InfoPositon.top:
      return styles.top
    case InfoPositon.right:
      return styles.right
    case InfoPositon.left:
      return styles.left
    default:
      return styles.topLeft
  }
}

const levelWidthElement =
  (update: (value: number) => void) =>
  (
    text: string,
    name: string,
    color: string,
    styleForInput: string,
    styleForDisplayPlaceholder: string,
    styleForDisplay: string,
    setStyleForShow: () => void,
    setStyleForInput: () => void,
  ) => {
    return (
      <div style={{ pointerEvents: "all" }} key={name}>
        <div className={input}>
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
              setStyleForShow()
              update(parseFloat(e.target.value))
            }}
          />
          <div
            className={styleForDisplayPlaceholder}
            onClick={(e) => {
              setStyleForInput()
            }}
          >
            {widthFromInfo(text)[0]}
          </div>
          <div className={styleForDisplay} onClick={(e) => setStyleForInput()}>
            {simplifyWidthAndLevel(widthFromInfo(text)[0]!)}
          </div>
        </div>
      </div>
    )
  }

export const infosElement = (
  infos: Infos,
  updateWindowWidth?: (width: number) => void,
  updateWindowLevel?: (level: number) => void,
) => {
  const style = useMemo(
    () => infoPositionToStyle(infos.position),
    [infos.position],
  )
  const [styleForDisplayPlaceholder, setStyleForDisplay] = useState(
    () => displayPlaceholderForDisplay,
  )
  const [styleForDisplay, setStyleForDisplay1] = useState(() => display)
  const [styleForinput, setStyleForinput] = useState(() => inputDisabled)

  const setStyleForInput = useCallback(() => {
    setStyleForinput((x) => inputVisible)
    setStyleForDisplay((x) => displayPlaceholderForInput)
    setStyleForDisplay1((x) => displayHidden)
  }, [])

  const setStyleForShow = useCallback(() => {
    setStyleForDisplay(() => displayPlaceholderForDisplay)
    setStyleForDisplay1(() => display)
    setStyleForinput(() => inputDisabled)
  }, [])

  const singleDiv = (i: string, index: number, color: string) => {
    const colorStyle = css`
      color: ${color};
      user-select: none;
    `
    if (updateWindowLevel && updateWindowWidth) {
      if (!isWidthAndLevel(i) && !isWidth(i) && !isLevel(i)) {
        return (
          <div className={colorStyle} key={index}>
            {i}
          </div>
        )
      } else if (isWidth(i)) {
        return levelWidthElement(updateWindowWidth)(
          i,
          "width",
          color,
          styleForinput,
          styleForDisplayPlaceholder,
          styleForDisplay,
          setStyleForShow,
          setStyleForInput,
        )
      } else if (isLevel(i)) {
        return levelWidthElement(updateWindowLevel)(
          i,
          "level",
          color,
          styleForinput,
          styleForDisplayPlaceholder,
          styleForDisplay,
          setStyleForShow,
          setStyleForInput,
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

  const parseInfos = (infos: (InfoText | InfoText[])[]): JSX.Element[] => {
    return infos.map((i, index) =>
      !Array.isArray(i) ? (
        singleDiv(i.text, index, i.color)
      ) : (
        <div key={index} className={csn("flex", "row", styles.gap)}>
          {i.map((x, i2) => singleDiv(x.text, i2, x.color))}
        </div>
      ),
    )
  }
  const texts = parseInfos(infos.info)
  return (
    <div
      className={csn(style, styles.common, infos.display ? "inline" : "hidden")}
    >
      {texts}
    </div>
  )
}
export const InfosElement2: FC<{
  infos: Infos
  updateWindowWidth?: (width: number) => void
  updateWindowLevel?: (level: number) => void
}> = ({ infos, updateWindowWidth, updateWindowLevel }) => {
  const style = useMemo(
    () => infoPositionToStyle(infos.position),
    [infos.position],
  )
  const [styleForDisplayPlaceholder, setStyleForDisplay] = useState(
    () => displayPlaceholderForDisplay,
  )
  const [styleForDisplay, setStyleForDisplay1] = useState(() => display)
  const [styleForinput, setStyleForinput] = useState(() => inputDisabled)

  const setStyleForInput = useCallback(() => {
    setStyleForinput((x) => inputVisible)
    setStyleForDisplay((x) => displayPlaceholderForInput)
    setStyleForDisplay1((x) => displayHidden)
  }, [])

  const setStyleForShow = useCallback(() => {
    setStyleForDisplay(() => displayPlaceholderForDisplay)
    setStyleForDisplay1(() => display)
    setStyleForinput(() => inputDisabled)
  }, [])

  const singleDiv = (i: string, index: number, color: string) => {
    const colorStyle = css`
      color: ${color};
      user-select: none;
    `
    if (updateWindowLevel && updateWindowWidth) {
      if (!isWidthAndLevel(i) && !isWidth(i) && !isLevel(i)) {
        return (
          <div className={colorStyle} key={index}>
            {i}
          </div>
        )
      } else if (isWidth(i)) {
        return levelWidthElement(updateWindowWidth)(
          i,
          "width",
          color,
          styleForinput,
          styleForDisplayPlaceholder,
          styleForDisplay,
          setStyleForShow,
          setStyleForInput,
        )
      } else if (isLevel(i)) {
        return levelWidthElement(updateWindowLevel)(
          i,
          "level",
          color,
          styleForinput,
          styleForDisplayPlaceholder,
          styleForDisplay,
          setStyleForShow,
          setStyleForInput,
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

  const parseInfos = (infos: (InfoText | InfoText[])[]): JSX.Element[] => {
    return infos.map((i, index) =>
      !Array.isArray(i) ? (
        singleDiv(i.text, index, i.color)
      ) : (
        <div key={index} className={csn("flex", "row", styles.gap)}>
          {i.map((x, i2) => singleDiv(x.text, i2, x.color))}
        </div>
      ),
    )
  }
  const texts = parseInfos(infos.info)
  return (
    <div
      className={csn(style, styles.common, infos.display ? "inline" : "hidden")}
    >
      {texts}
    </div>
  )
}
