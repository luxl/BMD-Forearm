import { css } from "emotion";
import * as L from "lodash";
export const displayPlaceholderForInput = css`
  display: inline-flex;
  font-size: inherit;
  line-height: normal;
  visibility: hidden;
  font-family: inherit;
  text-align: right;
  max-width: 72px;
  padding: 0 2px;
  overflow: hidden;
  text-decoration: underline;
`;

export const displayPlaceholderForDisplay = css`
  display: inline-flex;
  font-size: inherit;
  line-height: normal;
  font-family: inherit;
  text-align: right;
  max-width: 72px;
  padding: 0 2px;
  color: #ffffffe5;
  overflow: hidden;
  text-decoration: underline;
  display: none;
`;

export const display = css`
  display: inline-flex;
  font-size: inherit;
  line-height: normal;
  visibility: visibal;
  font-family: inherit;
  text-align: right;
  max-width: 78px;
  padding: 0 2px;
  color: #ffffffe5;
  overflow: hidden;
  text-decoration: underline;
  color: #00c2ff;
`;

export const inputDisabled = css`
  box-sizing: border-box;
  visibility: hidden;
  position: absolute;
  background: none;
  display: inline;
  font-size: inherit;
  font-family: inherit;
  height: 24px;
  width: 100%;
  max-width: 78px;
  text-align: left;
  outline: none;
  border: 0;
`;

export const input = css`
  input::-webkit-outer-spin-button,
  input::-webkit-inner-spin-button {
    -webkit-appearance: none;
  }
  input[type="number"] {
    -moz-appearance: textfield;
  }
`;

export const inputVisible = css`
  box-sizing: border-box;
  position: absolute;
  background: none;
  display: inline;
  font-size: inherit;
  font-family: inherit;
  height: 24px;
  width: 100%;
  max-width: 72px;
  text-align: left;
  outline: none;
  border: 0;
`;

export const displayHidden = css`
  display: none;
`;

export function isWidth(s: string) {
  const width = "width";
  const level = "level";
  if (s !== undefined) {
    if (s.includes(width) && !s.includes(level)) {
      return true;
    } else {
      return false;
    }
  } else {
    return false;
  }
}

export function isLevel(s: string) {
  const width = "width";
  const level = "level";
  if (s !== undefined) {
    if (s.includes(level) && !s.includes(width)) {
      return true;
    } else {
      return false;
    }
  } else {
    return false;
  }
}
export function isWidthAndLevel(s: string) {
  const width = "width";
  const level = "level";
  if (s !== undefined) {
    if (s.includes(level) && s.includes(width)) {
      return true;
    } else {
      return false;
    }
  } else {
    return false;
  }
}
export function widthFromInfo(info: string) {
  if (info !== undefined) {
    const widthOrLevel = info.match(/(\d+\.\d+)|(\d+)/g);
    if (widthOrLevel !== null) {
      let result = widthOrLevel.map((n) => parseFloat(n));
      if (info.includes("width:") && info.includes("level:")) {
        if (info.includes("width: -")) {
          result[0] = -result[0]!;
        }
        if (info.includes("level: -")) {
          result[1] = -result[1]!;
        }
      } else {
        if (info.includes("width: -") || info.includes("level: -")) {
          result[0] = -result[0]!;
        }
      }
      return result;
    } else {
      return [0, 0];
    }
  } else {
    return [0, 0];
  }
}

export function simplifyWidthAndLevel(n: number) {
  if (n >= 1000000) {
    let nmillion = (n / 1000000).toFixed(2);
    return nmillion + "M";
  } else {
    let nFixed2 = L.round(n, 2);
    return nFixed2;
  }
}
