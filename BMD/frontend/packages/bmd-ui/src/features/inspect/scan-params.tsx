import { scanApiClient } from "@api/scan-api"
import {
  CurrentScanIdAtom,
  getProtocolDetailFromResult,
  ProtocolDetailsAtom,
  ScanStatusAtom,
  SelectedScanIdAtom,
  UpdateProtocolByScanAtom,
} from "@atoms/study/protocol-scan-atom"
import { A, O, pipe } from "@mobily/ts-belt"
import { ScanMode } from "@schema/protocol/scan-schema"
import style from "@styles/features/inspect/checking-params.module.scss"
import { Input, InputNumber, Select, TimePicker } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { DateTime } from "luxon"
import { FC, useCallback, useEffect, useMemo, useState } from "react"
import { match } from "ts-pattern"
import dayjs from "dayjs"

export const ScanParams: FC<{}> = () => {
  const selectedScanId = useAtomValue(SelectedScanIdAtom)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)
  const updateProtocolByScan = useSetAtom(UpdateProtocolByScanAtom)
  const [scanModes, setScanModes] = useState<ScanMode[]>([])
  const [scanModeId, setScanModeId] = useState("")
  const scanStatus = useAtomValue(ScanStatusAtom)

  const scan = useMemo(() => {
    return pipe(
      getProtocolDetailFromResult(protocolDetails),
      O.flatMap((p) =>
        pipe(
          p.scans,
          A.find((s) => s.scan.id === selectedScanId),
          O.map((s) => s.scan),
        ),
      ),
    )
  }, [selectedScanId, protocolDetails])

  useEffect(() => {
    // do not query mode if selectedScanId is empty
    if (!selectedScanId || selectedScanId === "") return
    const getScanModes = async () => {
      return await scanApiClient.getScanMode({
        params: { scanId: selectedScanId },
      })
    }
    getScanModes()
      .then((data) => {
        setScanModes(data)
      })
      .catch((err) => console.log(err.message))
  }, [selectedScanId])

  useEffect(() => {
    if (scan && scan.scanMode === null && scanModes[0]) {
      setScanModeId(scanModes[0].id)
      scan.scanMode = scanModes[0]
      updateProtocolByScan({ ...scan })
    }
  }, [scanModes, selectedScanId])

  const getTime = useCallback(
    (height = 0, width = 0) => {
      let date = height + width
      let time = date == 0 ? dayjs(0) : dayjs().second(date)
      return time
    },
    [scan?.scanLengthMm, scan?.scanWidthMm],
  )

  const getDose = useCallback(
    (voltage = 0, current = 0) => {
      return voltage + current + 1
    },
    [scanModeId],
  )

  const isLocating = useMemo(() => {
    return match([scanStatus[selectedScanId]])
      .with(["locating"], () => {
        return true
      })
      .otherwise(() => false)
  }, [scanStatus, selectedScanId])

  return (
    <div className={style.main}>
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
              <Select
                size="large"
                value={scan?.scanMode?.name}
                disabled={!isLocating}
                options={[
                  { label: "标准", value: "Normal" },
                  { label: "厚", value: "Fat" },
                  { label: "薄", value: "Thin" },
                ]}
                onChange={(e) => {
                  if (scan && scan.scanMode && e) {
                    let scanMode = scanModes.filter((v) => v.name === e)
                    if (scanMode[0]) {
                      scan.scanMode = scanMode[0]
                    }
                    updateProtocolByScan({
                      ...scan,
                      scanMode: { ...scan.scanMode },
                    })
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
              <InputNumber
                size="large"
                value={scan && scan.scanLengthMm ? scan.scanLengthMm / 10 : 0}
                disabled={!isLocating}
                onChange={(e) => {
                  if (scan && e) {
                    updateProtocolByScan({ ...scan, scanLengthMm: e * 10 })
                  }
                }}
              />
            </div>
            <div className={style.unit}>(cm)</div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.title}>宽度</div>
            <div className={style.input}>
              <InputNumber
                size="large"
                value={scan && scan.scanWidthMm ? scan.scanWidthMm / 10 : 0}
                disabled={!isLocating}
                onChange={(e) => {
                  if (scan && e) {
                    updateProtocolByScan({ ...scan, scanWidthMm: e * 10 })
                  }
                }}
              />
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
              <InputNumber
                size="large"
                disabled
                value={scan?.scanMode?.tubeVoltageKv}
              />
            </div>
            <div className={style.unit}>(kV)</div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.title}>时间</div>
            <div className={style.input}>
              <TimePicker
                format={"mm:ss"}
                disabled
                value={getTime(scan?.scanLengthMm, scan?.scanWidthMm)}
                size="large"
              />
            </div>
            <div className={style.unit}>(min:sec)</div>
          </div>
          <div className={csn(style.item, style.marginTop24, "flex a-center")}>
            <div className={style.title}>电流</div>
            <div className={style.input}>
              <InputNumber
                size="large"
                disabled
                value={scan?.scanMode?.tubeCurrentMa}
              />
            </div>
            <div className={style.unit}>(mA)</div>
          </div>
          <div className={csn(style.item, style.marginTop24, "flex a-center")}>
            <div className={style.title}>剂量</div>
            <div className={style.input}>
              <InputNumber
                disabled
                size="large"
                value={getDose(
                  scan?.scanMode?.tubeVoltageKv,
                  scan?.scanMode?.tubeCurrentMa,
                )}
              />
            </div>
            <div className={style.unit}>(μGy)</div>
          </div>
        </div>
      </div>
    </div>
  )
}
