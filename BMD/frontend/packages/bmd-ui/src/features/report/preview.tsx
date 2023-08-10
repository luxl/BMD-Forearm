import style from "@styles/pages/report/report.module.scss"
import { Button, Input, InputRef, Modal, Slider } from "antd"
import csn from "classnames"
import { FC, useMemo, useRef, useState } from "react"
import { useReactToPrint } from "react-to-print"
import { useLocation } from "wouter"
import { ReportTemplate } from "./print"
import { ZoomInOutlined, QuestionCircleOutlined } from "@ant-design/icons"

export const Preview: FC<{}> = () => {
  const [remarks, setRemarks] = useState("")
  const [signature, setSignature] = useState("")
  const inputRef = useRef<InputRef>(null)
  const [_, setLocation] = useLocation()
  const [loading, setLoading] = useState(false)
  const printRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const [open, setOpen] = useState(false)

  const handlePrint = useReactToPrint({
    onBeforePrint: () => {
      setLoading(true)
    },
    content: () => printRef.current,
    onAfterPrint: () => {
      setLoading(false)
    },
  })

  const width = useMemo(() => {
    let num = (zoom - 1) * 100 + 50
    return num + "%"
  }, [zoom])
  return (
    <>
      <div className={style.previewComponent}>
        <div className={style.pageBox}>
          <div className={style.page} style={{ zoom, width }}>
            <div className={style.pageContent}>
              <ReportTemplate
                loading={loading}
                printRef={printRef}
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
        </div>
        <div className={style.slider}>
          <Slider
            defaultValue={zoom}
            vertical
            max={1.5}
            min={1}
            step={0.1}
            onChange={(e) => setZoom(e)}
          />
          <ZoomInOutlined className={style.icon} title="放大" />
        </div>
        <div className={csn(style.btns, "flex a-center j-end")}>
          <Button
            type="primary"
            size="large"
            className={csn(style.btn, style.previewBtn)}
            onClick={() => {
              setOpen(true)
            }}
          >
            退出
          </Button>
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
            onClick={handlePrint}
          >
            打印
          </Button>
        </div>
      </div>
      <Modal
        title=""
        className={style.modal}
        open={open}
        centered
        onCancel={() => setOpen(false)}
        onOk={() => {
          setLocation("/patient-list")
        }}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <div className={style.icon}>
            <QuestionCircleOutlined />
          </div>
          <div className={style.title}>您的报告未完成，是否退出</div>
        </div>
      </Modal>
    </>
  )
}
