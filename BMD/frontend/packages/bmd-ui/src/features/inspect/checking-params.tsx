import { AllProtocolTemplateAtom, CurrentScanId } from "@atoms/study/protocol-scan-atom"
import { A, F, O, pipe } from "@mobily/ts-belt"
import { ScanItem } from "@schema/protocol/scan-schema"
import style from "@styles/features/inspect/checking-params.module.scss"
import { useClickAway } from "ahooks"
import { Input, InputNumber, Select } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { FC, useCallback, useEffect, useState } from "react"

export const CheckingParams: FC<{
  protocolId: string, selectViewScanId: string
}> = ({ protocolId, selectViewScanId }) => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanId)
  const protocolList = useAtomValue(AllProtocolTemplateAtom)
  const [scan, setScan] = useState<ScanItem | null>(null)

  useEffect(() => {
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
  }, [currentScanId])

  const changeScan = useCallback(() => {
    // 请求修改scan连接
  }, [scan])

  const getTime = useCallback((height = 0, width = 0) => {
    return height + width + 11;
  }, [scan?.scanLengthMm, scan?.scanWidthMm])

  const getDose = useCallback((voltage = 0, current = 0) => {
    return voltage + current + 1;
  }, [scan?.tubeVoltageKv, scan?.tubeCurrentMa])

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
            <Select size="large" value={scan?.scanParamTemplateName}
              options={
                [
                  { label: "标准", value: "Normal" },
                  { label: "厚", value: "Fat" },
                  { label: "薄", value: "Thin" },
                ]
              }
              onChange={e => {
                if (scan && e) {
                  scan.scanParamTemplateName = e
                  setScan(Object.assign({}, scan))
                  changeScan()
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
                  changeScan()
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
                console.log(e, scan?.scanWidthMm)
                if (scan && e) {
                  scan.scanWidthMm = e
                  setScan(Object.assign({}, scan))
                  changeScan()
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
            <InputNumber size="large" disabled value={scan?.tubeVoltageKv} />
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
            <InputNumber size="large" disabled value={scan?.tubeCurrentMa} />
          </div>
          <div className={style.unit}>(mA)</div>
        </div>
        <div className={csn(style.item, style.marginTop24, "flex a-center")}>
          <div className={style.title}>剂量</div>
          <div className={style.input}>
            <InputNumber disabled size="large" value={getDose(scan?.tubeVoltageKv, scan?.tubeCurrentMa)} />
          </div>
          <div className={style.unit}>(μGy)</div>
        </div>
      </div>
    </div>
  </div>
}