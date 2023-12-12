import React, { useState } from "react"
import { Checkbox, Modal } from "antd"
import { useAtom } from "jotai/react"
import {
  CurrentAnalysisScanIdAtom,
  IgnoredSpinesAtom,
  ResultAtom,
  ScanAnalysisResultAtom,
} from "@atoms/analysis/analysis-atom.ts"
import type { CheckboxValueType } from "antd/es/checkbox/Group"

import { match } from "ts-pattern"
import { D, pipe } from "@mobily/ts-belt"
const options = [
  { label: "L1", value: "L1" },
  { label: "L2", value: "L2" },
  { label: "L3", value: "L3" },
  { label: "L4", value: "L4" },
]

const ExcludeRoi = React.forwardRef((props, ref) => {
  React.useImperativeHandle(ref, () => ({
    handleOpen,
  }))
  const [open, setOpen] = useState(false)
  const [checkValue, setCheckValue] = useState<CheckboxValueType[]>([])

  const [ignoredSpines, setIgnoredSpines] = useAtom(IgnoredSpinesAtom)
  const [result, setResult] = useAtom(ResultAtom)
  // const [scanAnalysisResult, setScanAnalysisResult] = useAtom(
  //   ScanAnalysisResultAtom,
  // )
  const [currentScanId, setCurrentScanId] = useAtom(CurrentAnalysisScanIdAtom)

  const handleOpen = () => {
    match(result[currentScanId])
      .with({ Kind: "orthostatic-spine-result" }, (v) => {
        setCheckValue(v.IgnoredSpines ?? [])
      })
      .otherwise(() => {})
    setOpen(true)
  }
  // const handleOpen = () => {
  //   match(scanAnalysisResult[currentScanId])
  //     .with({ Kind: "full-ays-ok" }, (v) => {
  //       return match(v.AnalysisResult).with(
  //         { Kind: "orthostatic-spine-result" },
  //         (val) => {
  //           setCheckValue(val?.IgnoredSpines ?? [])
  //         },
  //       )
  //     })
  //     .otherwise(() => {})
  //   setOpen(true)
  // }
  const onCancel = () => {
    setOpen(false)
    setCheckValue([])
  }
  const onOk = () => {
    // match(result[currentScanId])
    //   .with({ Kind: "orthostatic-spine-result" }, (v) => {
    //     const res = {
    //       ...v,
    //       IgnoredSpines: checkValue,
    //     }
    //     setResult((prev) => pipe(prev, D.set(currentScanId, res)))
    //
    //   })
    //   .otherwise(() => {})

    setIgnoredSpines(checkValue)
    onCancel()
  }
  // const onOk = () => {
  //   match(scanAnalysisResult[currentScanId])
  //     .with({ Kind: "full-ays-ok" }, (v) => {
  //       const newRes = {
  //         ...scanAnalysisResult[currentScanId],
  //         AnalysisResult: { ...v.AnalysisResult, IgnoredSpines: checkValue },
  //       }
  //       setIgnoredSpines(checkValue)
  //       setScanAnalysisResult((prev) =>
  //         pipe(prev, D.set(currentScanId, newRes)),
  //       )
  //       // setResult((prev) => pipe(prev, D.set(currentScanId, res)))
  //     })
  //     .otherwise(() => {})
  //
  //   onCancel()
  // }
  const onChange = (v: CheckboxValueType[]) => {
    setCheckValue(v)
  }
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
