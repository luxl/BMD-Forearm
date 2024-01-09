import { QaType } from "@schema/control/qa-schema"
import { atom } from "jotai"
import { atomWithReset } from "jotai/utils"

// 当前质控
export const CurrentQaTypeAtom = atom<QaType | "">("")

// 当前质控执行状态
export type QaStatus = "init" | "firing" | "fired" | "finished"
export const QaStatusAtom = atom<QaStatus>("init")

export type QaItem = {
  status: "normal" | "active" | "success" | "exception"
  title: string
  percent: number
  controlStatus: QaType
}


function makeDefaultQaList(): Record<QaType, QaItem> {
  return {
    "Base": {
      status: "normal",
      percent: 0,
      title: "启动",
      controlStatus: "Base"
    },
    "Machinery": {
      status: "normal",
      percent: 0,
      title: "机械",
      controlStatus: "Machinery"
    },
    "XRay": {
      status: "normal",
      percent: 0,
      title: "X射线/探测器",
      controlStatus: "XRay"
    },
    "Calibration": {
      status: "normal",
      percent: 0,
      title: "校准",
      controlStatus: "Calibration"
    },
    "Model": {
      status: "normal",
      percent: 0,
      title: "模型",
      controlStatus: "Model",
    },
  }
}

// 质控流程列表
export const CurrentQaListAtom = atomWithReset<Record<QaType, QaItem>>(
  makeDefaultQaList(),
)

// Base
export const firingSource = {
  "DbCheckProgress": {
    key: "DbCheckProgress",
    name: "数据库确认",
    percent: 0,
    desc: "数据库确认完毕",
  },
  "ScannerCheckProgress": {
    key: "ScannerCheckProgress",
    name: "扫描仪自检",
    percent: 0,
    desc: "扫描仪自检完成",
  },
  "QaModelCheckProgress": {
    key: "QaModelCheckProgress",
    name: "QA模块搜寻",
    percent: 0,
    desc: "QA模块已定位",
  },
}
// Machinery
export const machinerySource = {
  "StopXRayProgress": {
    key: "StopXRayProgress",
    name: "X线束停止",
    percent: 0,
    desc: "射线放射已停止",
  },
  "XMoveProgress": {
    key: "XMoveProgress",
    name: "横向距离",
    percent: 0,
    desc: "横向距离检测完成",
  },
  "YMoveProgress": {
    key: "YMoveProgress",
    name: "纵向距离",
    percent: 0,
    desc: "纵向距离检测完成",
  },
}
// XRay
export const XRaySource = {
  "TubeStateProgress": {
    key: "TubeStateProgress",
    name: "球管状态",
    percent: 0,
    desc: "球管状态正常",
  },
  "DetectorStateProgress": {
    key: "DetectorStateProgress",
    name: "探测器状态",
    percent: 0,
    desc: "探测器状态正常",
  },
}
// Calibration
export const calibrationSource = {
  "HighBmdProgress": {
    key: "HighBmdProgress",
    name: "骨密度高",
    percent: 0,
    desc: "数值",
  },
  "MidBmdProgress": {
    key: "MidBmdProgress",
    name: "骨密度中",
    percent: 0,
    desc: "数值",
  },
  "LowBmdProgress": {
    key: "LowBmdProgress",
    name: "骨密度低",
    percent: 0,
    desc: "数值",
  },
  "TsuMusProgress": {
    key: "TsuMusProgress",
    name: "组织肌肉比",
    percent: 0,
    desc: "分析完成",
  },
  "TsuProgress": {
    key: "TsuProgress",
    name: "组织",
    percent: 0,
    desc: "分析完成",
  },
  "TsuFatProgress": {
    key: "TsuFatProgress",
    name: "组织脂肪比",
    percent: 0,
    desc: "分析完成",
  },
  "TrendProgress": {
    key: "TrendProgress",
    name: "趋势分析",
    percent: 0,
    desc: "趋势分析完成",
  },
}
// Model
export const modalSource = {
  "BmdProgress": {
    key: "BmdProgress",
    name: "骨密度",
    percent: 0,
    desc: "数值",
  },
  "BmcProgress": {
    key: "BmcProgress",
    name: "骨矿含量",
    percent: 0,
    desc: "数值",
  },
  "AreaProgress": {
    key: "AreaProgress",
    name: "面积",
    percent: 0,
    desc: "数值",
  },
  "EdgeProgress": {
    key: "EdgeProgress",
    name: "边缘检测",
    percent: 0,
    desc: "边缘检测完成",
  },
}

export const FiringSourceAtom = atomWithReset(firingSource)
export const MachinerySourceAtom = atomWithReset(machinerySource)
export const XRaySourceAtom = atomWithReset(XRaySource)
export const CalibrationSourceAtom = atomWithReset(calibrationSource)
export const ModalSourceAtom = atomWithReset(modalSource)


export const resetControlAtom = atom(null, (get, set) => {
  set(CurrentQaListAtom, makeDefaultQaList())
  set(FiringSourceAtom, firingSource)
  set(MachinerySourceAtom, machinerySource)
  set(XRaySourceAtom, XRaySource)
  set(CalibrationSourceAtom, calibrationSource)
  set(ModalSourceAtom, modalSource)
})

