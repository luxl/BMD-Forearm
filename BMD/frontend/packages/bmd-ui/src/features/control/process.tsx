import {
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  QuestionCircleOutlined,
} from "@ant-design/icons"
import { qaApiClient } from "@api/qa-api"
import QaImg from "@assets/imgs/control/qa.jpg"
import {
  CurrentQaListAtom,
  CurrentQaTypeAtom,
  QaStatusAtom,
  resetControlAtom,
} from "@atoms/control/qa-atom"
import { A, D, pipe } from "@mobily/ts-belt"
import { QaResultStatus } from "@schema/control/control-result-schema"
import style from "@styles/pages/control/control.module.scss"
import { Button, Modal, Progress } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { v4 as uuidv4 } from "uuid"
import { useLocation } from "wouter"

export const ControlProcess: FC<{}> = () => {
  const [qaStatus, setQaStatus] = useAtom(QaStatusAtom)
  const [location, setLocation] = useLocation()
  const [open, setOpen] = useState(false)
  const [qaOpen, setQaOpen] = useState(false)
  const [qaType, setCurrentType] = useAtom(CurrentQaTypeAtom)
  const reset = useSetAtom(resetControlAtom)
  const [qaId, setQaId] = useState(uuidv4())

  useEffect(() => {
    if (qaType === "") {
      reset()
    }
  }, [qaType])

  const onConfirm = () => {
    setQaStatus("firing")
    setQaOpen(true)
  }
  const onBack = () => {
    setLocation("/")
  }
  const onEnd = () => {
    setOpen(true)
  }
  const onFinish = () => {
    setQaStatus("finished")
    setCurrentType("")
    reset()
  }

  const endCurrent = () => {
    setOpen(false)
    const stop = async () => {
      return await qaApiClient.stopQA(undefined, { params: { qaId } })
    }
    stop()
      .then(() => {
        setQaId(uuidv4())
        setQaStatus("init")
        setCurrentType("")
        reset()
      })
      .catch((err) => {
        console.log(err)
      })
  }

  const onStart = () => {
    setQaOpen(false)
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
        <FiringComponent onEnd={onEnd} onFinish={onFinish} />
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
}> = ({ onEnd, onFinish }) => {
  const [controlStatus, setControlStatus] = useAtom(QaStatusAtom)
  const currentControlList = useAtomValue(CurrentQaListAtom)
  const [percent, setPercent] = useState(0)

  useEffect(() => {
    let pre = pipe(
      currentControlList,
      D.values,
      A.flatMap((s) => s.percent),
      A.reduce(0, (s) => s),
      (s) => parseFloat((s / 5).toFixed(2)),
    )
    if (pre === 100) {
      setControlStatus("finished")
    }
    setPercent(pre)
  }, [currentControlList])

  return (
    <div className={csn("flex  column")}>
      <div className={csn(style.process, "")}>
        <Progress
          percent={percent}
          size={20}
          status={percent === 100 ? "success" : "active"}
        />
      </div>
      {controlStatus === "fired" ? (
        <div className={csn(style.btns, "flex a-center j-end")}>
          <Button
            className={csn(style.btn, style.cancel)}
            type="primary"
            size="large"
            onClick={() => {}}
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
