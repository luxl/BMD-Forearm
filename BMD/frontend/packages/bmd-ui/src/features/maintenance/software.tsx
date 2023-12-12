import { FC } from "react"
import style from "@styles/features/maintenance/software.module.scss"
import csn from "classnames"
import LockIcon from "@assets/icons/maintenance/lock.svg"
import { Button, Input } from "antd"

export const Software: FC<{}> = () => {
  return (
    <div className={style.main}>
      <div className={style.group}>
        <div className={csn(style.titleBox, "flex a-center")}>
          <LockIcon />
          <div className={style.title}>骨密度仪已锁定！</div>
        </div>
        <div className={style.info}>
          <div className={style.title}>激活码</div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>签发目标：</div>
            <div className={style.desc}>**医院</div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>开始时间：</div>
            <div className={style.desc}>----/--/--</div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>过期时间：</div>
            <div className={style.desc}>----/--/--</div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>激活状态：</div>
            <div className={style.desc}>锁定</div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>特征编码：</div>
            <div className={style.desc}>123456789</div>
          </div>
        </div>
      </div>
      <div className={csn(style.group, style.featureCoding)}>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.label}>特征编码：</div>
          <Input className={style.input} />
        </div>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.label}>激活码：</div>
          <Input className={style.input} />
        </div>
        <Button className={style.btn} type="primary" size="large">
          激活
        </Button>
      </div>
    </div>
  )
}
