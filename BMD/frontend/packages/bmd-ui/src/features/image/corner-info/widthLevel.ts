export function isWidth(s: string) {
  const width = "width"
  const level = "level"
  if (s !== undefined) {
    if (s.includes(width) && !s.includes(level)) {
      return true
    } else {
      return false
    }
  } else {
    return false
  }
}

export function isLevel(s: string) {
  const width = "width"
  const level = "level"
  if (s !== undefined) {
    if (s.includes(level) && !s.includes(width)) {
      return true
    } else {
      return false
    }
  } else {
    return false
  }
}
export function isWidthAndLevel(s: string) {
  const width = "width"
  const level = "level"
  if (s !== undefined) {
    if (s.includes(level) && s.includes(width)) {
      return true
    } else {
      return false
    }
  } else {
    return false
  }
}

export function normalizeWidthLevel(n: number) {
  if (n >= 1000000) {
    let nmillion = (n / 1000000).toFixed(2)
    return nmillion + "M"
  } else {
    let nFixed2 = n.toPrecision(2)
    return nFixed2
  }
}

export function widthFromInfo(info: string) {
  if (info !== undefined) {
    const widthOrLevel = info.match(/(\d+\.\d+)|(\d+)/g)
    if (widthOrLevel !== null) {
      let result = widthOrLevel.map((n) => parseFloat(n))
      if (info.includes("width:") && info.includes("level:")) {
        if (info.includes("width: -")) {
          result[0] = -result[0]!
        }
        if (info.includes("level: -")) {
          result[1] = -result[1]!
        }
      } else {
        if (info.includes("width: -") || info.includes("level: -")) {
          result[0] = -result[0]!
        }
      }
      return result
    } else {
      return [0, 0]
    }
  } else {
    return [0, 0]
  }
}
