import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  QuestionCircleOutlined,
} from "@ant-design/icons"
import {
  ControlStatusAtom,
  CurrentControlListAtom,
  CurrentControlTypeAtom,
  resetControlAtom,
} from "@atoms/control/control-atom"
import { A, D, pipe } from "@mobily/ts-belt"
import { ControlResultStatus } from "@schema/control/control-result-schema"
import style from "@styles/pages/control/control.module.scss"
import { Button, Modal, Progress } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { useLocation } from "wouter"

export const ControlProcess: FC<{}> = () => {
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)
  const [location, setLocation] = useLocation()
  const [open, setOpen] = useState(false)
  const [errorOpen, setErrorOpen] = useState(false)
  const [, setCurrentType] = useAtom(CurrentControlTypeAtom)
  const reset = useSetAtom(resetControlAtom)

  const onStart = () => {
    setControlStatus("firing")
    setCurrentType("Base")
  }
  const onBack = () => {
    setLocation("/")
  }
  const onEnd = () => {
    setOpen(true)
  }
  const onFinish = () => {
    setControlStatus("finished")
    setCurrentType("")
    reset()
  }

  const endCurrent = () => {
    setControlStatus("init")
    setCurrentType("")
    setOpen(false)
    setErrorOpen(false)
  }

  return (
    <div className={csn(style.controlProcess, "flex  column")}>
      {controlStatus === "init" || controlStatus === "finished" ? (
        <InfoComponent onBack={onBack} onStart={onStart} />
      ) : (
        <FiringComponent onEnd={onEnd} onFinish={onFinish} />
      )}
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
      <Modal
        title=""
        width={880}
        className={style.modal}
        open={errorOpen}
        centered
        closeIcon={false}
        cancelText={null}
        footer={[
          <Button
            key="ok"
            className={style.btn}
            type="primary"
            onClick={() => endCurrent()}
          >
            确认
          </Button>,
        ]}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <div className={style.img}></div>
          <div className={style.desc}>发生错误</div>
        </div>
      </Modal>
    </div>
  )
}
const InfoComponent: FC<{ onStart: () => void; onBack: () => void }> = ({
  onStart,
  onBack,
}) => {
  const [systemState, setSystemState] = useState<ControlResultStatus>("normal")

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
      {systemState === "warning" ? (
        <div className={csn(style.systemDesc, "flex a-center")}>
          <CloseCircleOutlined
            className={csn(style.processIcon, style.question)}
          />
          <div className={style.title}>系统状态：系统存在问题需要查看</div>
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
          onClick={onStart}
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
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)
  const currentControlList = useAtomValue(CurrentControlListAtom)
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
