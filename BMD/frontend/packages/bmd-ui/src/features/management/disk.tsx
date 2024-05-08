import { diskApiClient } from "@api/disk-api"
import DiskIcon from "@assets/icons/management/disk.svg"
import { SelectedPatientStudyAtom } from "@atoms/patient/patient-atom"
import {
  PatientFilterAtom,
  RefreshImageManagementPageAtom,
  emptyFilter,
} from "@atoms/patient/patient-filter-atoms"
import { SelectedPatientPageAtom } from "@atoms/study/patient-study-page-atom"
import { D } from "@mobily/ts-belt"
import { DiskInfo } from "@schema/disk-schema"
import style from "@styles/features/management/disk.module.scss"
import { Button, Progress } from "antd"
import csn from "classnames"
import { useSetAtom } from "jotai/react"
import { FC, useEffect, useState } from "react"
import { useDebounceCallback } from "usehooks-ts"

export const Disk: FC<{}> = () => {
  const refresh = useSetAtom(RefreshImageManagementPageAtom)
  const setFilter = useSetAtom(PatientFilterAtom)
  const [disk, setDisk] = useState<DiskInfo | null>(null)
  const setCurrentPage = useSetAtom(SelectedPatientPageAtom)
  const setSelectedPatientIds = useSetAtom(SelectedPatientStudyAtom)

  useEffect(() => {
    const result = async () => {
      return await diskApiClient.getDiskInfo()
    }
    result()
      .then(setDisk)
      .catch((err) => console.log(err.message))
  }, [])

  const refreshDebounced = useDebounceCallback(() => {
    setFilter(emptyFilter())
    refresh()
    setCurrentPage(1)
    setSelectedPatientIds(D.makeEmpty())
  }, 300)

  return (
    <div className={csn(style.main, "flex column")}>
      <div className={style.theme}>选择数据来源</div>
      <div className={style.list}>
        <div
          className={csn(
            style.item,
            disk?.isReady ? style.active : "",
            "flex a-center",
          )}
        >
          <div className={style.icon}>
            <DiskIcon />
          </div>
          <div className={csn(style.box)}>
            <div className={style.title}>
              磁盘：{disk ? disk.rootDirectory?.slice(0, 1) : "锐伽医疗库"}
            </div>
            <div className={style.slider}>
              <Progress
                strokeLinecap="butt"
                percent={
                  disk
                    ? Math.floor(
                        ((disk.totalSize - disk.totalFreeSpace) /
                          disk.totalSize) *
                          100,
                      )
                    : 20
                }
                format={() => ""}
              />
            </div>
            <div className={style.detail}>
              {disk
                ? Math.floor(
                    (disk.totalSize - disk.totalFreeSpace) / 1024 / 1024 / 1024,
                  )
                : "0"}
              G/
              {disk ? Math.floor(disk.totalSize / 1024 / 1024 / 1024) : "0"}G
            </div>
          </div>
        </div>
        <div className={style.add}>
          <Button className={style.btn}>添加新的数据来源</Button>
        </div>
      </div>
      <div className={csn(style.btns, "flex a-center j-center")}>
        <Button className={style.btn} onClick={refreshDebounced}>
          数据刷新
        </Button>
        {/* <Button className={style.btn}>数据导出</Button> */}
      </div>
    </div>
  )
}
