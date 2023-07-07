import { FC, useState } from "react";
import style from "@styles/pages/report/report.module.scss"
import csn from "classnames"
import { Input } from "antd";

export const Preview: FC<{}> = () => {

  return <div className={style.previewComponent}>
    <div className={style.page}>
      <div className={style.pageContent}>A4</div>
      <div className={csn(style.part, "flex a-center")}>
        <div className={csn(style.partItem, "flex a-center")}>
          <div className={style.title}>备注：</div>
          <Input />
        </div>
        <div className={csn(style.partItem, "flex a-center")}>
          <div className={style.title}>签名：</div>
          <Input />
        </div>
      </div>
    </div>
  </div>
}