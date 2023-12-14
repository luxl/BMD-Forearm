import React, { useState } from "react"
import { Checkbox, Modal } from "antd"
import { useAtom } from "jotai/react"
import {
  CurrEditAreaAtom,
  CurrentAnalysisScanIdAtom,
  IgnoredSpinesAtom,
  ResultAtom,
  ScanAnalysisResultAtom,
} from "@atoms/analysis/analysis-atom.ts"
import type { CheckboxValueType } from "antd/es/checkbox/Group"

import { match } from "ts-pattern"
const options = [
  { label: "L1", value: "L1" },
  { label: "L2", value: "L2" },
  { label: "L3", value: "L3" },
  { label: "L4", value: "L4" },
]

const ExcludeRoi = React.forwardRef((props, ref) => {
  const [open, setOpen] = useState(false)
  const [checkValue, setCheckValue] = useState<CheckboxValueType[]>([])

  const [ignoredSpines, setIgnoredSpines] = useAtom(IgnoredSpinesAtom)
  const [result, setResult] = useAtom(ResultAtom)
  // const [scanAnalysisResult, setScanAnalysisResult] = useAtom(
  //   ScanAnalysisResultAtom,
  // )
  const [currentScanId, setCurrentScanId] = useAtom(CurrentAnalysisScanIdAtom)
  const [currEditArea, setCurrEditArea] = useAtom(CurrEditAreaAtom)

  const handleOpen = () => {
    setCheckValue(ignoredSpines)
    setOpen(true)
  }

  React.useImperativeHandle(ref, () => ({
    handleOpen,
  }))

  const onCancel = () => {
    setOpen(false)
    setCheckValue([])
  }
  const onOk = () => {
    setIgnoredSpines(checkValue)
    setCurrEditArea("Interest")
    onCancel()
  }

  const onChange = (v: CheckboxValueType[]) => {
    setCheckValue(v)
  }

  if (!open) return null

  return (
    <Modal open={open} onOk={onOk} onCancel={onCancel} centered>
      <Checkbox.Group
        style={{ display: "block" }}
        value={checkValue}
        onChange={onChange}
      >
        {options.map(({ label, value }) => (
          <div>
            <Checkbox value={value}>{label}</Checkbox>
          </div>
        ))}
      </Checkbox.Group>
    </Modal>
  )
})
export default ExcludeRoi
