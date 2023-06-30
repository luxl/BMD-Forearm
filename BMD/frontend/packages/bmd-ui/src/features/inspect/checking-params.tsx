import { scanApiClient } from "@api/scan-api"
import { AllProtocolTemplateAtom, CurrentScanIdAtom } from "@atoms/study/protocol-scan-atom"
import { A, F, O, pipe } from "@mobily/ts-belt"
import { ScanItem, ScanMode } from "@schema/protocol/scan-schema"
import style from "@styles/features/inspect/checking-params.module.scss"
import { useClickAway } from "ahooks"
import { Input, InputNumber, Select } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { FC, useCallback, useEffect, useState, useMemo } from "react"

export const CheckingParams: FC<{
  protocolId: string, selectViewScanId: string
}> = ({ protocolId, selectViewScanId }) => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const protocolList = useAtomValue(AllProtocolTemplateAtom)
  const [scan, setScan] = useState<ScanItem | null>(null)
  const [scanModes, setScanModes] = useState<ScanMode[]>([])
  const [scanModeId, setScanModeId] = useState("")
  const [mode, setMode] = useState("Normal")

  useEffect(() => {
    if (!currentScanId) return
    const getScanModes = async () => {
      return await scanApiClient.getScanMode({ params: { scanId: currentScanId } })
    }
    let scanModesData: ScanMode[] = []
    getScanModes().then(data => {
      setScanModes(data)
      scanModesData = data
    }).catch(err => console.log(err.message))
    const scan = pipe(
      protocolList,
      O.fromNullable,
      O.map(s => s.filter(v => v.id === protocolId)),
      O.flatMap(s => s.map(v => v.scans?.filter(scan => scan.scan?.id === currentScanId))),
      O.flatMap(A.head),
      O.match(s => s && s[0] ? s[0].scan : null, () => null),
      F.toMutable
    )
    if (scan) {
      setScan(scan)
    }
    setMode(scan?.scanMode?.name || "Normal")
    if (scan && scan.scanMode) {
      setScanModeId(scan.scanMode.id)
    } else if (scan && scanModesData[0]) {
      setScanModeId(scanModesData[0].id)
    }
  }, [currentScanId])

  const currentMode = useMemo(() => {
    return pipe(
      scanModes,
      A.filter(v => v.id === scanModeId),
      A.head
    )
  }, [scanModeId, currentScanId, selectViewScanId, scanModes])

  useEffect(() => {
    if (!scan) return
    const modeId = scanModes.filter(s => s.name === scan.scanMode?.name)[0]?.id
    if (modeId && scan) {
      const setScan = async () => {
        return await scanApiClient.setScan({
          id: scan.id,
          description: scan.description,
          name: scan.name,
          scanType: scan.scanType,
          scanLengthMm: scan.scanLengthMm,
          scanWidthMm: scan.scanWidthMm,
          finalScanModeId: modeId
        })
      }
      setScan().then().catch(err => console.log(err))
    }
  }, [scan?.scanLengthMm, scan?.scanWidthMm, scan?.scanMode?.name])

  const getTime = useCallback((height = 0, width = 0) => {
    return height + width + 11;
  }, [scan?.scanLengthMm, scan?.scanWidthMm])

  const getDose = useCallback((voltage = 0, current = 0) => {
    return voltage + current + 1;
  }, [scanModeId])

  return <div className={style.main}>
    <div className={style.theme}>扫描参数</div>
    <div className={csn(style.group)}>
      <div className={style.groupTitle}>类别</div>
      <div className={csn(style.box, "flex a-center j-center")}>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>部位</div>
          <div className={style.input}>
            <Input size="large" disabled value="默认标签" />
          </div>
          <div className={style.unit}></div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>模式</div>
          <div className={style.input}>
            <Select size="large" value={mode}
              options={
                [
                  { label: "标准", value: "Normal" },
                  { label: "厚", value: "Fat" },
                  { label: "薄", value: "Thin" },
                ]
              }
              onChange={e => {
                if (scan && scan.scanMode && e) {
                  setMode(e)
                  scan.scanMode.name = e
                  setScan(Object.assign({}, scan))
                }
              }}
            />
          </div>
        </div>
      </div>
    </div>
    <div className={csn(style.group)}>
      <div className={style.groupTitle}>范围</div>
      <div className={csn(style.box, "flex a-center j-center")}>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>长度</div>
          <div className={style.input}>
            <InputNumber size="large" value={scan?.scanLengthMm}
              onChange={e => {
                if (scan && e) {
                  scan.scanLengthMm = e
                  setScan(Object.assign({}, scan))
                }
              }} />
          </div>
          <div className={style.unit}>(cm)</div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>宽度</div>
          <div className={style.input}>
            <InputNumber size="large" value={scan?.scanWidthMm}
              onChange={e => {
                if (scan && e) {
                  scan.scanWidthMm = e
                  setScan(Object.assign({}, scan))
                }
              }} />
          </div>
          <div className={style.unit}>(cm)</div>
        </div>
      </div>
    </div>
    <div className={csn(style.group)}>
      <div className={style.groupTitle}>球管</div>
      <div className={csn(style.box, "flex a-center j-center wrap")}>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>电压</div>
          <div className={style.input}>
            <InputNumber size="large" disabled value={currentMode?.tubeVoltageKv} />
          </div>
          <div className={style.unit}>(kV)</div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>时间</div>
          <div className={style.input}>
            <InputNumber size="large" disabled value={getTime(scan?.scanLengthMm, scan?.scanWidthMm)} />
          </div>
          <div className={style.unit}>(min:sec)</div>
        </div>
        <div className={csn(style.item, style.marginTop24, "flex a-center")}>
          <div className={style.title}>电流</div>
          <div className={style.input}>
            <InputNumber size="large" disabled value={currentMode?.tubeCurrentMa} />
          </div>
          <div className={style.unit}>(mA)</div>
        </div>
        <div className={csn(style.item, style.marginTop24, "flex a-center")}>
          <div className={style.title}>剂量</div>
          <div className={style.input}>
            <InputNumber disabled size="large" value={getDose(currentMode?.tubeVoltageKv, currentMode?.tubeCurrentMa)} />
          </div>
          <div className={style.unit}>(μGy)</div>
        </div>
      </div>
    </div>
  </div>
}