import { FC, useState, useEffect } from "react";
import style from "@styles/pages/report/report.module.scss"
import csn from "classnames"
import { useAtom } from "jotai"

export const Info: FC<{}> = () => {

  return <div className={style.information}>
    <div className={style.theme}>检查信息</div>
    <div className={csn(style.list, "flex wrap")}>
      <div className={csn(style.item, "flex a-center")}>
        <div className={style.title}>检查技师</div>
        <div className={style.desc}>张三</div>
      </div>
      <div className={csn(style.item, "flex a-center")}>
        <div className={style.title}>检查登记时间</div>
        <div className={style.desc}>2023/05/09 12：30：35</div>
      </div>
      <div className={csn(style.item, "flex a-center")}>
        <div className={style.title}>工号</div>
        <div className={style.desc}>001011</div>
      </div>
      <div className={csn(style.item, "flex a-center")}>
        <div className={style.title}>检查项目名称</div>
        <div className={style.desc}>脊柱骨密度检查</div>
      </div>
      <div className={csn(style.item, "flex a-center")}>
        <div className={style.title}>检查科室</div>
        <div className={style.desc}>骨质疏松症诊疗中心</div>
      </div>
    </div>
  </div>
}