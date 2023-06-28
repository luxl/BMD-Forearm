import { FC, useState, useEffect } from "react"
import style from "@styles/features/inspect/checking-params.module.scss"
import csn from "classnames"
import { Input, InputNumber, Select, TimePicker, } from "antd"
import { AllProtocolTemplateAtom, CurrentScanId } from "@atoms/study/protocol-scan-atom"
import { useAtom, useAtomValue } from "jotai"
import { ScanItem } from "@schema/protocol/protocol-scan-schema"
import { O, pipe } from "@mobily/ts-belt"

export const CheckingParams: FC<{
  protocolId: string, selectViewScanId: string
}> = ({ protocolId, selectViewScanId }) => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanId)
  const protocolList = useAtomValue(AllProtocolTemplateAtom)
  const [scan, setScan] = useState<ScanItem>(null)

  useEffect(() => {
    const scan = pipe(
      protocolList,
      O.fromNullable,
      O.map(s => s.filter(v => v.id === protocolId)),
      O.map(s => s.map(v => v.scans?.filter(scan => scan.scan?.id === currentScanId))),
    )
    console.log(scan)
  }, [])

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
            <Select size="large" defaultValue={"Normal"} options={
              [
                { label: "标准", value: "Normal" },
                { label: "厚", value: "Fat" },
                { label: "薄", value: "Thin" },
              ]
            } />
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
            <InputNumber size="large" value={888} />
          </div>
          <div className={style.unit}>(cm)</div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>宽度</div>
          <div className={style.input}>
            <InputNumber size="large" value={888} />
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
            <Input size="large" value={100} />
          </div>
          <div className={style.unit}>(kV)</div>
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.title}>时间</div>
          <div className={style.input}>
            <TimePicker size="large" format={"mm:ss"} />
          </div>
          <div className={style.unit}>(min:sec)</div>
        </div>
        <div className={csn(style.item, style.marginTop24, "flex a-center")}>
          <div className={style.title}>电流</div>
          <div className={style.input}>
            <InputNumber size="large" value={2.500} />
          </div>
          <div className={style.unit}>(mA)</div>
        </div>
        <div className={csn(style.item, style.marginTop24, "flex a-center")}>
          <div className={style.title}>剂量</div>
          <div className={style.input}>
            <InputNumber size="large" value={888} />
          </div>
          <div className={style.unit}>(μGy)</div>
        </div>
      </div>
    </div>
  </div>
}