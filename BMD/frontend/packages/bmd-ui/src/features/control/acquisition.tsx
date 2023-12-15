import { FC } from "react"
import csn from "classnames"
import style from "@styles/features/control/acquisition.module.scss"
import { Button } from "antd"
import { Monitor } from "./monitor"

// 图像采集
export const Acquisition: FC<{ selectedKeys: string }> = ({ selectedKeys }) => {
  return (
    <div className={csn(style.main)}>
      <div
        className={csn(
          style.tips,
          selectedKeys === "measurement" ? style.visibility : "",
        )}
      >
        注意：图像采集前请移除前臂体外异物（首饰等）
      </div>
      <div className="flex">
        <div className={style.imageBox}>
          <div className={style.image}>
            <Monitor />
          </div>
          <div className={csn(style.descList, "flex a-center")}>
            <div className={style.desc}>当前点：X-273, Y-548</div>
            <div className={style.desc}>灰度值：00000000</div>
          </div>
        </div>
        <div className={style.info}>
          <div className={style.table}>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>体模名称</div>
              <div className={style.desc}>水模</div>
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>体模规格</div>
              <div className={style.desc}>40*60*80 mm</div>
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>体模材料</div>
              <div className={style.desc}>有机玻璃</div>
            </div>
          </div>
          <div className={style.measurement}>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>体模密度： </div>
              <div className={style.desc}>0.368g/cm²</div>
            </div>
            <div className={csn(style.item, "flex a-center")}>
              <div className={style.label}>计算误差：</div>
              <div className={style.desc}>1%</div>
            </div>
          </div>
          <div className={style.btns}>
            <Button className={csn(style.btn)} type="primary">
              监控摆位
            </Button>
            <Button className={csn(style.btn)} type="default">
              开始采集
            </Button>
            <Button className={csn(style.btn)} type="default">
              停止采集
            </Button>
            <Button className={csn(style.btn)} type="default">
              采集完成
            </Button>
            <Button className={csn(style.btn)} type="default">
              重新质控
            </Button>
            <Button className={csn(style.btn)} type="default">
              质控完成
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
