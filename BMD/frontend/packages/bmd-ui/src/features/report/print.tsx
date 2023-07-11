import { FC, useState } from "react";
import style from "@styles/pages/report/report.module.scss"
import csn from "classnames"
import { Modal } from "antd";

export const Print: FC<{
  open: boolean
  onCancel: () => void
  params: { remarks: string, signature: string }
}> = ({ open, onCancel }) => {

  return <div className={style.print}>
    A4
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      width={643}
    >
      <div style={{ width: "595px", height: "842px" }}>A4</div>
    </Modal>
  </div>
}