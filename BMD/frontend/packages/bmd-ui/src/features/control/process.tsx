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
import { Button, Modal, Progress, message } from "antd"
import csn from "classnames"
import html2canvas from "html2canvas"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { jsPDF } from "jspdf"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo, useState } from "react"
import { useDebounceCallback } from "usehooks-ts"
import { v4 as uuidv4 } from "uuid"
import { useLocation } from "wouter"

export const ControlProcess: FC<{
  element: HTMLDivElement | null
  handlePrint: () => void
  qaId: string
  setQaId: (id: string) => void
}> = ({ element, handlePrint, qaId, setQaId }) => {
  const [qaStatus, setQaStatus] = useAtom(QaStatusAtom)
  const [location, setLocation] = useLocation()
  const [pauseOpen, setPauseOpen] = useState(false)
  const [qaOpen, setQaOpen] = useState(false)
  const [isStartQa, setIsStartQa] = useState(true)
  const [qaType, setCurrentType] = useAtom(CurrentQaTypeAtom)
  const reset = useSetAtom(resetControlAtom)
  const [settingOther, setSettingOther] = useAtom(SettingOtherAtom)

  useEffect(() => {
    return () => {
      // setQaId(uuidv4())
    }
  }, [])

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

  // 开始前移动机械臂
  const onPreparationQa = () => {
    setQaOpen(true)
    message.loading({
      content: "机械臂移动中",
      key: "prepareTable-loading",
      duration: 0,
    })
    const prepare = async () => {
      return qaApiClient.prepareTable(undefined)
    }
    prepare()
      .then(() => {
        message.destroy("prepareTable-loading")
        setIsStartQa(false)
      })
      .catch((err) => console.log(err))
  }
  const onPreparationQaDebounced = useDebounceCallback(onPreparationQa, 300)

  // 开始qa
  const onStart = () => {
    setQaOpen(false)
    setIsStartQa(true)
    setQaStatus("firing")
    setCurrentType("Base")
    const id = uuidv4()
    const start = async () => {
      return await qaApiClient.startQA(undefined, {
        params: { qaId: id },
      })
    }
    start()
      .then(() => setQaId(id))
      .catch((err) => {
        console.log(err)
      })
  }
  const onStartDebounced = useDebounceCallback(onStart, 300)

  // 退出
  const onBack = () => {
    setLocation("/")
  }

  const createPdf = () => {
    if (element) {
      html2canvas(element, {
        width: element.scrollWidth,
        height: element.scrollHeight,
        useCORS: true,
        scale: window.devicePixelRatio * 2,
      }).then((x) => {
        const img = x.toDataURL()
        const PDF = new jsPDF("p", "pt", "a4")
        PDF.addImage(img, "JPEG", 0, 0, 585, 842)
        const blob = PDF.output("arraybuffer")
        if (settingOther.systemParameters.autoQaLogSave) {
          const save = async () => {
            return await qaApiClient.saveQA(blob)
          }
          save()
            .then(() => message.success("QA报告自动保存成功"))
            .catch((err) => console.log(err))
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
  // 完成
  const onFinish = () => {
    createPdf()
    setQaStatus("finished")
    setCurrentType("")
    reset()
  }

  // 校准完成，不保存报告退出
  const onCancelFinish = () => {
    setQaStatus("init")
  }

  // 是否终止停止
  const onPausePrompt = () => {
    setPauseOpen(true)
  }

  // 终止
  const onPause = () => {
    setQaStatus("finished")
    setPauseOpen(false)
    const stop = async () => {
      return await qaApiClient.stopQA(undefined, { params: { qaId } })
    }
    stop()
      .then(() => {
        setCurrentType("")
        reset()
      })
      .catch((err) => {
        console.log(err)
      })
  }
  const onPauseDebounced = useDebounceCallback(onPause, 300)

  return (
    <div className={csn(style.controlProcess, "flex  column")}>
      {qaStatus === "init" || qaStatus === "finished" ? (
        <InfoComponent
          onBack={onBack}
          onPreparationQa={onPreparationQaDebounced}
        />
      ) : (
        <FiringComponent
          onPausePrompt={onPausePrompt}
          onFinish={onFinish}
          onCancelFinish={onCancelFinish}
        />
      )}
      {/* 终止 */}
      <Modal
        title=""
        className={style.modal}
        open={pauseOpen}
        centered
        footer={null}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <div className={style.icon}>
            <QuestionCircleOutlined />
          </div>
          <div className={style.title}>本次QA未执行完成，是否退出</div>
          <div className={csn(style.btns, "flex a-center j-center")}>
            <Button className={style.btn} onClick={() => setPauseOpen(false)}>
              取消
            </Button>
            <Button
              className={style.btn}
              type="primary"
              onClick={onPauseDebounced}
            >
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
            disabled={isStartQa}
            key="ok"
            className={style.btn}
            type="primary"
            onClick={onStartDebounced}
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

const InfoComponent: FC<{
  onPreparationQa: () => void
  onBack: () => void
}> = ({ onPreparationQa, onBack }) => {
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
          onClick={onPreparationQa}
        >
          开始
        </Button>
      </div>
    </div>
  )
}

const FiringComponent: FC<{
  onPausePrompt: () => void
  onFinish: () => void
  onCancelFinish: () => void
}> = ({ onPausePrompt, onFinish, onCancelFinish }) => {
  const [controlStatus, setControlStatus] = useAtom(QaStatusAtom)
  const qaList = useAtomValue(CurrentQaListAtom)
  const [reportOpen, setReportOpen] = useState(false)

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
            onClick={() => setReportOpen(true)}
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
            onClick={onPausePrompt}
          >
            终止
          </Button>
        </div>
      ) : (
        ""
      )}
      {/* 保存报告提示 */}
      <Modal
        title=""
        className={style.modal}
        open={reportOpen}
        centered
        footer={null}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <div className={csn(style.icon, style.warningIcon)}>
            <ExclamationCircleOutlined />
          </div>
          <div className={style.title}>报告未保存，是否直接退出</div>
          <div className={csn(style.btns, "flex a-center j-center")}>
            <Button className={style.btn} onClick={() => setReportOpen(false)}>
              取消
            </Button>
            <Button
              className={style.btn}
              type="primary"
              onClick={onCancelFinish}
            >
              确认
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
