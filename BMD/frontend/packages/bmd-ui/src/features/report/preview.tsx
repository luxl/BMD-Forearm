import { QuestionCircleOutlined } from "@ant-design/icons"
import { reportApiClient } from "@api/report-api"
import { SelectedPatientStudyAtom } from "@atoms/patient/patient-atom"
import { SettingOtherAtom } from "@atoms/system/system-atom"
import { OperatorAtom } from "@atoms/user-atom"
import style from "@styles/pages/report/report.module.scss"
import { Button, Input, InputRef, Modal, Slider, message } from "antd"
import csn from "classnames"
import html2canvas from "html2canvas"
import { useAtomValue } from "jotai"
import jsPDF from "jspdf"
import { FC, useEffect, useMemo, useRef, useState } from "react"
import { useReactToPrint } from "react-to-print"
import { P, match } from "ts-pattern"
import { useDebounceCallback } from "usehooks-ts"
import { useLocation } from "wouter"
import { ReportTemplate } from "./print"
import { systemApiClient } from "@api/dicom-api"
import { encode } from "@msgpack/msgpack"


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
  const SettingOther = useAtomValue(SettingOtherAtom)
  const selectedPatientStudy = useAtomValue(SelectedPatientStudyAtom)
  // const [imgs, setImgs] = useState<string[]>([])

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

  const autoSaveReport = async () => {
    if (printRef.current) {
      html2canvas(printRef.current, {
        width: printRef.current.scrollWidth,
        height: printRef.current.scrollHeight,
        useCORS: true,
        scale: window.devicePixelRatio * 2,
        onclone: (doc) => {
          if (
            doc &&
            doc.getElementById("print-parent") &&
            // @ts-ignore
            doc.getElementById("print-parent")?.style.zoom
          ) {
            // @ts-ignore
            doc.getElementById("print-parent")!.style.zoom = "1"
          }
        },
      }).then((x) => {
        let contentWidth = x.width
        let contentHeight = x.height
        let pageHeight = (contentWidth / 595) * 842
        let leftHeight = contentHeight
        let position = 0
        let imgWidth = 595
        let imgHeight = (595 / contentWidth) * contentHeight
        let pageData = x.toDataURL("image/jpeg", 1.0)

        let pdf = new jsPDF("p", "pt", "a4")
        if (leftHeight < pageHeight) {
          pdf.addImage(pageData, "JPEG", 0, 0, imgWidth, imgHeight)
        } else {
          while (leftHeight > 0) {
            pdf.addImage(pageData, "JPEG", 0, position, imgWidth, imgHeight)
            leftHeight -= pageHeight
            position -= 842
            if (leftHeight > 0) {
              pdf.addPage()
            }
          }
        }
        const data = pdf.output("arraybuffer")
        let id = selectedPatientStudy?.protocol_id
        match(id)
          .with(P.nullish, () => message.error("保存失败，请重试"))
          .otherwise((v) => {
            const save = async () => {
              return await reportApiClient.saveReport(data, {
                params: { id: v },
              })
            }
            save().catch((err) => {
              message.error("保存失败，请重试")
              console.log(err)
            })
          })
      })
    }
  }
  const autoSaveReportDebounced = useDebounceCallback(autoSaveReport, 300)

  const createImg = async (s: (v: any) => void, j: (v: any) => void) => {
    if (!printRef.current) return
    let allHeight = printRef.current.scrollHeight
    let contentWidth = printRef.current.scrollWidth
    let pageHeight = (contentWidth / 595) * 842
    let position = 0
    let count = Math.ceil(allHeight / pageHeight)
    let length = Math.ceil(allHeight / pageHeight)
    let list: Uint8Array[] = []
    while (count > 0) {
      await html2canvas(printRef.current, {
        width: printRef.current.scrollWidth,
        height: pageHeight,
        y: position,
        useCORS: true,
        scale: window.devicePixelRatio * 2,
         onclone: (doc) => {
          if (
            doc &&
            doc.getElementById("print-parent") &&
            doc.getElementById("print-parent")?.style.zoom
          ) {
            doc.getElementById("print-parent")!.style.zoom = "1"
          }
        },
      })
        .then((x) => {
          // imgs.push(x.toDataURL("image/png"))
          x.toBlob(async (blob) => {
            if (blob) {
              let data = new Uint8Array(await blob.arrayBuffer())
              list.push(data)
              if (count === 0 && list.length === length) {
                s(list)
                // setImgs([...imgs])
              }
            }
          })
        })
        .catch((err) => j(err))
      count -= 1
      position += pageHeight
    }
  }

  const updatePacs = () => {
    message.loading({ key: "update-pacs", content: "正在上传中", duration: 0 })
    new Promise((s, j) => createImg(s, j))
      .then((data) => {
        if (data) {
          const upload = async () => {
            return await systemApiClient.uploadPacs(encode(data), {
              params: { protocol_id: protocolId },
            })
          }
          upload()
            .then(() => {
              message.destroy("update-pacs")
              message.success("上传成功")
              // setImgs([])
            })
            .catch((err) => {
              uploadFailedMsg()
              console.log(err)
            })
        } else {
          uploadFailedMsg()
        }
      })
      .catch((err) => {
        uploadFailedMsg()
        console.log(err)
      })
  }
  const updatePacsDebounced = useDebounceCallback(updatePacs, 300)

  const uploadFailedMsg = () => {
    message.destroy("update-pacs")
    message.info("上传失败，请重试")
  }

  const isUpdatePacs = useMemo(() => {
    return match([
      SettingOther.dicomSettings?.host !== null ||
        SettingOther.dicomSettings?.host !== "",
      SettingOther.dicomSettings?.port !== null ||
        SettingOther.dicomSettings?.port !== 0,
      SettingOther.dicomSettings?.serverAETitle !== null ||
        SettingOther.dicomSettings?.serverAETitle !== "",
      SettingOther.dicomSettings?.serverName !== null ||
        SettingOther.dicomSettings?.serverName !== "",
    ])
      .with([true, true, true, true], () => false)
      .otherwise(() => true)
  }, [SettingOther])

  useEffect(() => {
    if (operator?.name) {
      let name = operator.name.split("-")[0] || ""
      setSignature(name)
    }
  }, [operator])

  return (
    <>
      {/* <div
        style={{
          position: "absolute",
          left: 0,
          overflow: "auto",
          width: "820px",
          height: "90vh",
          border: "1px solid #000",
          zIndex: 100,
        }}
      >
        {imgs.map((s, k) => {
          return <img style={{ border: "1px solid red" }} key={k} src={s} />
        })}
      </div> */}
      <div className={style.previewComponent}>
        <div className={style.pageBox}>
          <div className={style.page} style={{ zoom: zoom }} id="print-parent">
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
            onClick={() => {
              if (IsMobileDevice()) {
                message.warning({
                  key: "print",
                  content: "移动端不支持打印功能，请在客户端打印",
                })
              } else {
                autoSaveReportDebounced()
                handlePrint()
              }
            }}
          >
            打印
          </Button>
          <Button
            type="primary"
            size="large"
            disabled={isUpdatePacs}
            className={csn(style.btn)}
            onClick={updatePacsDebounced}
          >
            上传PACS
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

export const IsMobileDevice = () => {
  var userAgent = navigator.userAgent
  if (
    /Mobile|Android|iP(ad|hone|od)|BlackBerry|IEMobile|Kindle|NetFront|Silk - Accel|(hpw|web)OS|Fennec|Minimo|Opera M(obi|ini)|Blazer|Dolfin|Dolphin|Skyfire|Zune/gi.test(
      userAgent,
    )
  ) {
    // console.log("移动端")
    return true
  } else {
    return false
  }
}
