import {
  ActivationStateEnumMap,
  ActivationStatus,
} from "@schema/maintenance/maintenance-schema.ts"
import { CheckActivation } from "@features/activation/check-activation.ts"
import { useSetAtom } from "jotai"
import {
  ActivationStatusAtom,
  IsAdminAtom,
} from "@atoms/maintenance/maintenance-atom.ts"
import { Modal } from "antd"
import { useLocation } from "wouter"
import { useAtomValue } from "jotai/react"

export function useActivationStatusHandler() {
  const setActivationStatus = useSetAtom(ActivationStatusAtom)

  return (
    onOk: (status: ActivationStatus) => void,
    onFail: (status: ActivationStatus) => void,
  ) => CheckActivation(onOk, onFail, setActivationStatus)
}

export function useActivationWithDefaultFail() {
  const [location, setLocation] = useLocation()
  const isAdmin = useAtomValue(IsAdminAtom)
  const handler = useActivationStatusHandler()
  const f = (onOk: (status: ActivationStatus) => void) =>
    handler(onOk, (fail) =>
      Modal.confirm({
        title: "骨密度仪" + (ActivationStateEnumMap[fail.state] || "未激活"),
        content: isAdmin ? "是否去激活软件？" : "请联系售后工程师",
        centered: true,
        okText: "确认",
        cancelText: "取消",
        onCancel: () => { },
        onOk: () => {
          if (isAdmin) {
            setLocation("/maintenance/software")
          }
        },
      }),
    )

  return f
}
