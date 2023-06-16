import { FC } from "react"
import style from "@styles/features/management/disk.module.scss"
import csn from "classnames"
import { Button, Progress } from "antd"
import DiskIcon from "@assets/icons/management/disk.svg"
import { useSetAtom } from "jotai/react"
import { RefreshImageManagementPageAtom } from "@atoms/management/patient-filter-atoms"

export const Disk: FC<{}> = () => {
  const refresh = useSetAtom(RefreshImageManagementPageAtom);

  return <div className={csn(style.main, "flex column")}>
    <div className={style.theme}>选择数据库</div>
    <div className={style.list}>
      {[1, 2].map((v, i) => {
        return <div className={csn(style.item, v === 1 ? style.active : "", "flex a-center")} key={i}>
          <div className={style.icon}>
            <DiskIcon />
          </div>
          <div className={csn(style.box)}>
            <div className={style.title}>磁盘：锐伽医疗库</div>
            <div className={style.slider} >
              <Progress strokeLinecap="butt" percent={50} format={() => ""} />
            </div>
            <div className={style.detail}>128G/256G</div>
          </div>
        </div>
      })}

      <div className={style.add}>
        <Button className={style.btn}>添加新的数据库</Button>
      </div>
    </div>
    <div className={csn(style.btns, "flex a-center j-between")}>
      <Button className={style.btn} onClick={() => refresh()}>数据刷新</Button>
      <Button className={style.btn}>数据导出</Button>
    </div>
  </div>
}