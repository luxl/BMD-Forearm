import {
  getProtocolDetailFromResult,
  ProtocolDetailsAtom,
  scanModesAtom,
  ScanStatusAtom,
  SelectedScanIdAtom,
  UpdateProtocolByScanAtom,
} from "@atoms/study/protocol-scan-atom"
import { A, D, O, pipe } from "@mobily/ts-belt"
import style from "@styles/features/inspect/checking-params.module.scss"
import { Input, InputNumber, Select } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useCallback, useMemo, useState } from "react"
import { match } from "ts-pattern"

export const ScanParams: FC<{}> = () => {
  const selectedScanId = useAtomValue(SelectedScanIdAtom)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)
  const updateProtocolByScan = useSetAtom(UpdateProtocolByScanAtom)
  const [scanModes, setScanModes] = useAtom(scanModesAtom)
  const scanStatus = useAtomValue(ScanStatusAtom)

  const scan = useMemo(
    () =>
      pipe(
        getProtocolDetailFromResult(protocolDetails),
        O.flatMap((p) =>
          pipe(
            p.scans,
            A.find((s) => s.scan.id === selectedScanId),
            O.map((s) => s.scan),
          ),
        ),
      ),
    [protocolDetails, selectedScanId],
  )

  const getTime = useCallback(() => {
    const width = scan?.scanWidthMm || 0
    const height = scan?.scanLengthMm || 0
    const speed = scan?.scanMode?.scanSpeedMmPerSec || 0
    const date = (0.5 + width / speed) * Math.ceil(height / 12) + height / 100
    return (
      Math.floor(date / 60) + ":" + ((date % 60) / 100).toFixed(2).slice(-2)
    )
  }, [scan?.scanLengthMm, scan?.scanWidthMm, scan])

  const isLocating = useMemo(() => {
    return match(scanStatus[selectedScanId])
      .with("relocating", "waiting-locating", "waiting-scanning", () => {
        return true
      })
      .otherwise(() => false)
  }, [scanStatus, selectedScanId])

  const scanType = useMemo(
    () =>
      pipe(
        getProtocolDetailFromResult(protocolDetails),
        O.flatMap((p) =>
          pipe(
            p.scans,
            A.find((s) => s.scan.id === selectedScanId),
            O.flatMap((s) => s.scan.scanType),
          ),
        ),
      ),
    [protocolDetails, selectedScanId],
  )

  const modeOptions:
    | {
        label: string
        value: string
      }[]
    | undefined = useMemo(() => {
    return pipe(
      scanModes,
      D.get(selectedScanId),
      O.flatMap((s) =>
        s.flatMap((v) => ({
          // 小动物
          label: match(scanType)
            .with("SmallAnimal", () => {
              return match(v.name)
                .with("Fat", () => "大")
                .with("Thin", () => "小")
                .otherwise(() => "中")
            })
            .otherwise(() => {
              return match(v.name)
                .with("Fat", () => "厚")
                .with("Thin", () => "薄")
                .with("Normal", () => "标准")
                .with("QuickView", () => "快速预览")
                .otherwise(() => "未知模式")
            }),
          value: v.name || "Normal",
        })),
      ),
      O.toUndefined,
    )
  }, [scanModes, selectedScanId, scanType])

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
                options={modeOptions}
                onChange={(e) => {
                  const mode = pipe(
                    scanModes,
                    D.get(selectedScanId),
                    O.flatMap(A.find((m) => m.name === e)),
                    O.toNullable,
                  )
                  if (scan) {
                    scan.scanMode = mode
                    match(scan.scanType)
                      .with("SmallAnimal", () => {
                        match(scan.scanMode?.name)
                          .with("Thin", () => {
                            scan.scanLengthMm = 75.8
                            scan.scanWidthMm = 25.0
                          })
                          .with("Normal", () => {
                            scan.scanLengthMm = 101.1
                            scan.scanWidthMm = 40.0
                          })
                          .with("Fat", () => {
                            scan.scanLengthMm = 184.7
                            scan.scanWidthMm = 65.3
                          })
                          .otherwise(() => "")
                      })
                      .otherwise(() => {})
                    updateProtocolByScan({ ...scan })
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
                max={195}
                value={
                  scan && scan.scanLengthMm
                    ? parseFloat((scan.scanLengthMm / 10).toFixed(2))
                    : 0
                }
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
                max={65}
                value={
                  scan && scan.scanWidthMm
                    ? parseFloat((scan.scanWidthMm / 10).toFixed(2))
                    : 0
                }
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
        <div className={csn(style.box, "flex a-center  wrap")}>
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
              <Input disabled value={getTime()} size="large" />
            </div>
            <div className={style.unit}>(min:sec)</div>
          </div>
          <div className={csn(style.item, style.marginTop24, "flex a-center ")}>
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
          {/* <div className={csn(style.item, style.marginTop24, "flex a-center")}>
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
          </div> */}
        </div>
      </div>
    </div>
  )
}
