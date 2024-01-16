import { QuestionCircleOutlined } from "@ant-design/icons"
import style from "@styles/pages/report/report.module.scss"
import { Button, Input, InputRef, Modal, Slider, message } from "antd"
import csn from "classnames"
import { FC, useEffect, useRef, useState } from "react"
import { useReactToPrint } from "react-to-print"
import { useLocation } from "wouter"
import { ReportTemplate } from "./print"
import { OperatorAtom } from "@atoms/user-atom"
import { useAtomValue } from "jotai"

export const Preview: FC<{ studyId: string; protocolId: string }> = ({
  studyId,
  protocolId,
}) => {
  const [remarks, setRemarks] = useState("")
  const [signature, setSignature] = useState("")
  const inputRef = useRef<InputRef>(null)
  const [_, setLocation] = useLocation()
  const [loading, setLoading] = useState(false)
  const printRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(0.69)
  const [open, setOpen] = useState(false)
  const operator = useAtomValue(OperatorAtom)

  const handlePrint = useReactToPrint({
    onBeforePrint: () => {
      setLoading(true)
    },
    content: () => printRef.current,
    onAfterPrint: () => {
      setLoading(false)
    },
    onPrintError: (e) => {
      message.info("打印错误，尝试再次打印")
      console.log(e)
    },
  })
  useEffect(() => {
    if (operator?.name) {
      let name = operator.name.split("-")[0] || ""
      setSignature(name)
    }
  }, [operator])

  return (
    <>
      <div className={style.previewComponent}>
        <div className={style.pageBox}>
          <div className={style.page} style={{ zoom: zoom }}>
            <div className={style.pageContent}>
              <ReportTemplate
                studyId={studyId}
                loading={loading}
                printRef={printRef}
                protocolId={protocolId}
                params={{ remarks, signature }}
              />
            </div>
            <div className={csn(style.part)}>
              <div className={csn(style.partItem, "flex a-center")}>
                <div className={style.title}>备注：</div>
                <Input
                  placeholder="不超过50个文字"
                  className={style.input}
                  ref={!remarks ? inputRef : null}
                  value={remarks}
                  maxLength={50}
                  showCount={true}
                  onChange={(e) => {
                    setRemarks(e.target.value)
                  }}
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
        <div className={csn(style.sliderBox, "flex a-center")}>
          <div className={style.title}>比例</div>
          <div className={style.desc}>{((zoom - 0.69) * 100).toFixed(0)}%</div>
          <Slider
            className={style.slider}
            value={zoom}
            max={1.69}
            min={0.69}
            step={0.01}
            tooltip={{ formatter: null }}
            onChange={(e) => setZoom(e)}
          />
          <Button
            className={style.btn}
            type="primary"
            onClick={() => setZoom(0.69)}
          >
            重置
          </Button>
        </div>
        <div className={csn(style.btns, "flex a-center j-end")}>
          <Button
            type="primary"
            size="large"
            className={csn(style.btn, style.previewBtn)}
            onClick={() => {
              setLocation("/patient-list")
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
