import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  QuestionCircleOutlined,
} from "@ant-design/icons"
import {
  ControlStatusAtom,
  CurrentControlItemAtom,
  CurrentControlListAtom,
  SystemStateAtom,
  TimerListAtom,
  resetControlAtom,
} from "@atoms/control/control-atom"
import { A, N, pipe } from "@mobily/ts-belt"
import style from "@styles/pages/control/control.module.scss"
import { Button, Modal, Progress } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useState } from "react"
import { match } from "ts-pattern"
import { useLocation } from "wouter"

export const ControlProcess: FC<{}> = () => {
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)
  const [location, setLocation] = useLocation()
  const [open, setOpen] = useState(false)
  const [errorOpen, setErrorOpen] = useState(false)
  const [currentItem, setCurrentItem] = useAtom(CurrentControlItemAtom)
  const reset = useSetAtom(resetControlAtom)
  const [timerList, setTimerList] = useAtom(TimerListAtom)
  const [timerNum, setTimerNum] = useState(0)

  const onStart = () => {
    setControlStatus("firing")
    setCurrentItem("start")
  }
  const onBack = () => {
    setLocation("/")
  }
  const onEnd = () => {
    setOpen(true)
  }
  const onFinish = () => {
    setControlStatus("finished")
    setCurrentItem("")
    setTimerList([])
    setTimerNum(0)
    reset()
  }
  useEffect(() => {
    if (timerNum === timerList.length) {
      reset()
      setTimerList([])
      setTimerNum(0)
    }
  }, [timerNum])

  const onPause = () => {
    timerList.map((v) => {
      clearInterval(v)
    })
  }

  const endCurrent = () => {
    setControlStatus("init")
    setCurrentItem("")
    setOpen(false)
    setErrorOpen(false)
    timerList.map((v) => {
      setTimerNum((v) => (v += 1))
      clearInterval(v)
    })
  }

  return (
    <div className={csn(style.controlProcess, "flex  column")}>
      {controlStatus === "init" || controlStatus === "finished" ? (
        <InfoComponent onBack={onBack} onStart={onStart} />
      ) : (
        <FiringComponent onEnd={onEnd} onFinish={onFinish} onPause={onPause} />
      )}
      <Modal
        title=""
        className={style.modal}
        open={open}
        centered
        onCancel={() => setOpen(false)}
        onOk={() => endCurrent()}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <div className={style.icon}>
            <QuestionCircleOutlined />
          </div>
          <div className={style.title}>本次QA未执行完成，是否退出</div>
        </div>
      </Modal>
      <Modal
        title=""
        className={style.modal}
        open={errorOpen}
        centered
        closeIcon={false}
        cancelText={null}
        onOk={() => endCurrent()}
      >
        <div className={csn(style.modalBox, "flex a-center column")}>
          <div className={style.icon}>
            <QuestionCircleOutlined />
          </div>
          <div className={style.title}>本次QA未执行完成，是否退出</div>
        </div>
      </Modal>
    </div>
  )
}
const InfoComponent: FC<{ onStart: () => void; onBack: () => void }> = ({
  onStart,
  onBack,
}) => {
  const [systemState, setSystemState] = useAtom(SystemStateAtom)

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
  onPause: () => void
}> = ({ onEnd, onFinish, onPause }) => {
  const currentControlItem = useAtomValue(CurrentControlItemAtom)
  const [controlStatus, setControlStatus] = useAtom(ControlStatusAtom)
  const currentControlList = useAtomValue(CurrentControlListAtom)
  const [percent, setPercent] = useState(0)

  useEffect(() => {
    if (controlStatus === "finished") return
    match(currentControlItem)
      .with("start", () => changePercent(100 / 5))
      .with("mechanical", () => changePercent(percent + 100 / 5))
      .with("X-ray/detector", () => changePercent(percent + 100 / 5))
      .with("calibration", () => changePercent(percent + 100 / 5))
      .with("model", () => changePercent(100))
      .with("completed", () => () => {})
      .otherwise(() => {})
  }, [currentControlItem, controlStatus])

  const changePercent = (total: number) => {
    let num = percent
    let timer = setInterval(() => {
      num += 1
      setPercent(num)
      if (num >= total) {
        clearInterval(timer)
      }
    }, 250)
  }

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
