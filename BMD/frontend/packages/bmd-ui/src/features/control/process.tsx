import {
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  QuestionCircleOutlined,
} from "@ant-design/icons"
import { qaApiClient } from "@api/qa-api"
import { systemApiClient } from "@api/system-api"
import QaImg from "@assets/imgs/control/qa.jpg"
import {
  CurrentQaListAtom,
  CurrentQaTypeAtom,
  QaStatusAtom,
  resetControlAtom,
} from "@atoms/control/qa-atom"
import { SettingOtherAtom } from "@atoms/system/system-atom"
import { A, D, pipe } from "@mobily/ts-belt"
import { QaResultStatus } from "@schema/control/control-result-schema"
import style from "@styles/pages/control/control.module.scss"
import { Button, Modal, Progress } from "antd"
import csn from "classnames"
import html2canvas from "html2canvas"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"
import { v4 as uuidv4 } from "uuid"
import { useLocation } from "wouter"
import { jsPDF } from "jspdf"
import { useReactToPrint } from "react-to-print"
import { DateTime } from "luxon"

export const ControlProcess: FC<{
  element: HTMLDivElement | null
  handlePrint: () => void
}> = ({ element, handlePrint }) => {
  const [qaStatus, setQaStatus] = useAtom(QaStatusAtom)
  const [location, setLocation] = useLocation()
  const [open, setOpen] = useState(false)
  const [qaOpen, setQaOpen] = useState(false)
  const [qaType, setCurrentType] = useAtom(CurrentQaTypeAtom)
  const reset = useSetAtom(resetControlAtom)
  const [settingOther, setSettingOther] = useAtom(SettingOtherAtom)
  const [qaId, setQaId] = useState(uuidv4())

  useEffect(() => {
    const getSetting = async () => {
      return await systemApiClient.getSettingOther()
    }
    getSetting()
      .then((data) => {
        setSettingOther(data)
      })
      .catch((err) => console.log(err))
  }, [])

  useEffect(() => {
    if (qaStatus === "finished") {
      reset()
    }
  }, [qaStatus])

  const onConfirm = () => {
    setQaOpen(true)
  }
  const onBack = () => {
    setLocation("/")
  }
  const onEnd = () => {
    setOpen(true)
  }

  const createPdf = () => {
    if (element) {
      html2canvas(element, {
        width: element.scrollWidth,
        height: element.scrollHeight,
        useCORS: true,
      }).then((x) => {
        const img = x.toDataURL()
        const PDF = new jsPDF("p", "pt", "a4")
        PDF.addImage(img, "JPEG", 0, 0, 585, 842)
        const blob = PDF.output("arraybuffer")
        if (settingOther.systemParameters.autoQaLogSave) {
          const save = async () => {
            return await qaApiClient.saveQA(blob)
          }
          save().catch((err) => console.log(err))
        } else {
          const saveFilePicker = async () => {
            const fileHandles = await window.showSaveFilePicker({
              suggestedName:
                DateTime.now().toFormat("yyyy-LL-dd-HHmmss") + ".pdf",
              types: [
                {
                  description: "qa report",
                  accept: {
                    "application/pdf": [".pdf"],
                  },
                },
              ],
              excludeAcceptAllOption: true,
            })
            const writable = await fileHandles.createWritable()
            await writable.write(blob)
            await writable.close()
          }
          saveFilePicker()
        }
      })
    }
    if (settingOther.systemParameters.autoQaReportPrint) {
      if (element) {
        handlePrint()
      }
    }
  }

  const onFinish = () => {
    createPdf()
    setQaStatus("finished")
    setCurrentType("")
    reset()
  }
  const onCancelFinish = () => {
    setQaStatus("init")
  }
  const endCurrent = () => {
    setQaStatus("finished")
    setOpen(false)
    const stop = async () => {
      return await qaApiClient.stopQA(undefined, { params: { qaId } })
    }
    stop()
      .then(() => {
        setQaId(uuidv4())
        setCurrentType("")
        reset()
      })
      .catch((err) => {
        console.log(err)
      })
  }

  const onStart = () => {
    setQaOpen(false)
    setQaStatus("firing")
    setCurrentType("Base")
    const start = async () => {
      return await qaApiClient.startQA(undefined, { params: { qaId } })
    }
    start().catch((err) => {
      console.log(err)
    })
  }

  return (
    <div className={csn(style.controlProcess, "flex  column")}>
      {qaStatus === "init" || qaStatus === "finished" ? (
        <InfoComponent onBack={onBack} onConfirm={onConfirm} />
      ) : (
        <FiringComponent
          onEnd={onEnd}
          onFinish={onFinish}
          onCancelFinish={onCancelFinish}
        />
      )}
      {/* 终止 */}
      <Modal
        title=""
        className={style.modal}
        open={open}
        centered
        footer={null}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <div className={style.icon}>
            <QuestionCircleOutlined />
          </div>
          <div className={style.title}>本次QA未执行完成，是否退出</div>
          <div className={csn(style.btns, "flex a-center j-center")}>
            <Button className={style.btn} onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button className={style.btn} type="primary" onClick={endCurrent}>
              确认
            </Button>
          </div>
        </div>
      </Modal>
      {/* qa提示 */}
      <Modal
        title=""
        width={560}
        className={csn(style.modal, style.qaModal)}
        open={qaOpen}
        centered
        closeIcon={false}
        cancelText={null}
        footer={[
          <Button
            key="ok"
            className={style.btn}
            type="primary"
            onClick={onStart}
          >
            确认
          </Button>,
        ]}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <div className={style.img}>
            <img src={QaImg} />
          </div>
          <div className={style.desc}>确认校准块位置是否放置正确</div>
        </div>
      </Modal>
    </div>
  )
}
const InfoComponent: FC<{ onConfirm: () => void; onBack: () => void }> = ({
  onConfirm,
  onBack,
}) => {
  const [systemState, setSystemState] = useState<QaResultStatus>("normal")

  return (
    <div className={csn("flex  column")}>
      {systemState === "normal" ? (
        <div className={csn(style.systemDesc, "flex a-center")}>
          <CheckCircleOutlined className={style.processIcon} />
          <div className={style.title}>系统状态：系统已准备好测量患者</div>
        </div>
      ) : (
        ""
      )}
      {systemState === "error" ? (
        <div className={csn(style.systemDesc, "flex a-center ")}>
          <ExclamationCircleOutlined
            className={csn(style.processIcon, style.warning)}
          />
          <div className={style.title}>
            系统状态：系统可能存在影响程序进行的问题
          </div>
        </div>
      ) : (
        ""
      )}
      <div className={csn(style.btns, "flex a-center j-end")}>
        <Button
          className={csn(style.btn, style.cancel)}
          type="primary"
          size="large"
          onClick={onBack}
        >
          退出
        </Button>
        <Button
          className={style.btn}
          type="primary"
          size="large"
          onClick={onConfirm}
        >
          开始
        </Button>
      </div>
    </div>
  )
}

const FiringComponent: FC<{
  onEnd: () => void
  onFinish: () => void
  onCancelFinish: () => void
}> = ({ onEnd, onFinish, onCancelFinish }) => {
  const [controlStatus, setControlStatus] = useAtom(QaStatusAtom)
  const qaList = useAtomValue(CurrentQaListAtom)

  const pre = useMemo(() => {
    return pipe(
      qaList,
      D.values,
      A.flatMap((s) => s.percent),
      A.reduce(0, (a, b) => a + b),
      (s) => parseFloat((s / 5).toFixed(0)),
    )
  }, [
    qaList,
    qaList.Base.percent,
    qaList.Machinery.percent,
    qaList.Calibration.percent,
    qaList.Model.percent,
    qaList.XRay.percent,
  ])

  return (
    <div className={csn("flex  column")}>
      <div className={csn(style.process, "")}>
        <Progress
          percent={pre}
          size={20}
          status={pre === 100 ? "success" : "active"}
        />
      </div>
      {controlStatus === "fired" ? (
        <div className={csn(style.btns, "flex a-center j-end")}>
          <Button
            className={csn(style.btn, style.cancel)}
            type="primary"
            size="large"
            onClick={onCancelFinish}
          >
            取消
          </Button>
          <Button
            className={style.btn}
            type="primary"
            size="large"
            onClick={onFinish}
          >
            完成
          </Button>
        </div>
      ) : controlStatus === "firing" ? (
        <div className={csn(style.btns, "flex a-center j-end")}>
          <Button
            className={style.btn}
            type="primary"
            size="large"
            onClick={onEnd}
          >
            终止
          </Button>
        </div>
      ) : (
        ""
      )}
    </div>
  )
}
