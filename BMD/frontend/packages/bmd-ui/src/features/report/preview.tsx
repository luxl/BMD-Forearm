import style from "@styles/pages/report/report.module.scss"
import { Button, Input, InputRef } from "antd"
import csn from "classnames"
import { FC, useRef, useState } from "react"
import { Print } from "./print"

export const Preview: FC<{}> = () => {
  const [remarks, setRemarks] = useState("")
  const [signature, setSignature] = useState("")
  const inputRef = useRef<InputRef>(null)
  const [open, setOpen] = useState(false)

  return (
    <div className={style.previewComponent}>
      <div className={style.page}>
        <div className={style.pageContent}>
          <Print
            open={open}
            onCancel={() => setOpen(false)}
            params={{ remarks, signature }}
          />
        </div>
        <div className={csn(style.part)}>
          <div className={csn(style.partItem, "flex a-center")}>
            <div className={style.title}>备注：</div>
            <Input
              className={style.input}
              ref={!remarks ? inputRef : null}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>
          <div className={csn(style.partItem, "flex a-center")}>
            <div className={style.title}>签名：</div>
            <Input
              className={style.input}
              ref={remarks ? inputRef : null}
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
            />
          </div>
        </div>
      </div>
      <div className={csn(style.btns, "flex a-center j-end")}>
        <Button
          type="primary"
          size="large"
          className={csn(style.btn, style.previewBtn)}
          onClick={() => {
            if (inputRef.current) {
              inputRef.current.focus()
            }
          }}
        >
          编辑
        </Button>
        <Button
          type="primary"
          size="large"
          className={csn(style.btn)}
          onClick={() => setOpen(true)}
        >
          预览
        </Button>
      </div>
    </div>
  )
}
