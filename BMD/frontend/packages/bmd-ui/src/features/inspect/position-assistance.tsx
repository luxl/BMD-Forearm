import { FC, useState } from "react";
import style from "@styles/features/inspect/position-assistance.module.scss"
import csn from "classnames"
import { Tabs, TabsProps } from "antd";

export const PositionAssistance: FC<{}> = () => {
  const [tabKey, setTabKey] = useState<"image" | "sketchMap">("sketchMap")

  return <div className={style.main}>
    <div className={style.theme}>定位辅助</div>
    <Tabs className={style.tabs}
      onChange={(e) => setTabKey(e as "image" | "sketchMap")}
      type="card"
      defaultValue={tabKey}
      items={items}
    />
  </div>
}
const SketchMap: FC<{}> = () => {
  return <div className={style.sketchMap}>
    示意图
  </div>
}
const Image: FC<{}> = () => {
  return <div className={style.image}>
    图像
  </div>
}
const items: TabsProps['items'] = [
  {
    key: 'sketchMap',
    label: `示意图`,
    children: <SketchMap />,
  },
  {
    key: 'image',
    label: `图像`,
    children: <Image />,
  },
];