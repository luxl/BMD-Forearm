import { FC, useState, useEffect } from "react";
import style from "@styles/pages/report/report.module.scss"
import csn from "classnames"
import { Button, Input, InputNumber, Modal, Select } from "antd"
import PrintingImg from "@assets/imgs/report/print.png"
import PrintBackImg from "@assets/imgs/report/print-back.png"
import PrintFinishImg from "@assets/imgs/report/print-finish.png"
import { match } from "ts-pattern";
import { useLocation } from "wouter";

type PrintStatus = "info" | "printing" | "finished"

export const PrintParams: FC<{}> = () => {
  const [open, setOpen] = useState(false)
  const [printStatus, setPrintStatus] = useState<PrintStatus>("info")

  const cancelPrintStatus = () => {
    setPrintStatus("info")
  }
  const finishPrintStatus = () => {
    setPrintStatus("finished")
  }
  const onPrint = () => {
    // setPrintStatus("printing")
    window.print()
  }

  return <div className={csn(style.printParams, "flex column j-between")}>
    <div className={style.theme}>打印设置</div>
    <div className={style.list}>
      <div className={csn(style.item)}>
        <div className={style.title}>打印机</div>
        <Select className={style.select} defaultValue={"1"} size="large"
          options={[
            { label: "Adobe PDF 1", value: "1" },
            { label: "Adobe PDF 2", value: "2" },
          ]} />
      </div>
      <div className={csn(style.item)}>
        <div className={style.title}>型号</div>
        <Select className={style.select} defaultValue={"1"} size="large"
          options={[
            { label: "Adobe pdf converter 1", value: "1" },
            { label: "Adobe pdf converter 2", value: "2" },
          ]} />
      </div>
      <div className={csn(style.item)}>
        <div className={style.title}>颜色</div>
        <Select className={style.select} defaultValue={"1"} size="large"
          options={[
            { label: "彩色", value: "1" },
            { label: "黑白", value: "2" },
          ]} />
      </div>
      <div className={csn(style.item)}>
        <div className={style.title}>打印份数</div>
        <InputNumber className={style.input} size="large" defaultValue={1} addonAfter="份" />
      </div>
      <div className={csn(style.item)}>
        <div className={style.title}>速度</div>
        <div className={style.desc}>400  ppm</div>
      </div>
      <div className={csn(style.item)}>
        <div className={style.title}>最大分辨率</div>
        <div className={style.desc} >4000 dpi</div>
      </div>
    </div>
    <div className={csn(style.btns, "flex a-center j-end")}>
      <Button className={csn(style.btn, style.cancel)} size="large" type="primary"
        onClick={() => setOpen(true)}
      >取消</Button>
      <Button className={style.btn} size="large" type="primary"
        onClick={() => onPrint()}
      >打印</Button>
    </div>
    <Modal open={open} centered
      onCancel={() => setOpen(false)}
      footer={null} className={style.modal}
    >
      <PrintBack cancel={() => setOpen(false)} />
    </Modal>
    <Printing printStatus={printStatus} finish={finishPrintStatus} />
    <PrintFinish printStatus={printStatus} cancel={cancelPrintStatus} onPrint={() => onPrint()} />
  </div>
}
const Printing: FC<{ printStatus: PrintStatus, finish: () => void }> = ({ printStatus, finish }) => {
  let [slider, setSlider] = useState(0)

  useEffect(() => {
    match(printStatus === "printing").with(true, () => {
      let timer = setInterval(() => {
        setSlider(slider += 1)
        if (slider === 100) {
          clearInterval(timer)
          setSlider(0)
          finish()
        }
      }, 50)
    })
      .otherwise(() => { })
  }, [printStatus])

  return <div className={printStatus === "printing" ? style.printing : "hidden"}>
    <img src={PrintingImg} />
    <div className={style.title}>正在打印：{slider}%</div>
  </div>
}
const PrintBack: FC<{ cancel: () => void }> = ({ cancel }) => {
  const [location, setLocation] = useLocation()

  return <div className={csn(style.printBack, "flex a-center j-center column")}>
    <img src={PrintBackImg} />
    <div className={style.title}>您的报告未完成，是否退出</div>
    <div className={csn(style.btns, "flex a-center")}>
      <Button className={csn(style.btn, style.cancel)} size="large" type="primary"
        onClick={() => cancel()}>取消</Button>
      <Button className={style.btn} size="large" type="primary"
        onClick={() => setLocation("/patient-list")}>确认</Button>
    </div>
  </div>
}
const PrintFinish: FC<{
  printStatus: PrintStatus,
  cancel: () => void,
  onPrint: () => void,
}> = ({ printStatus, cancel, onPrint }) => {
  return <div className={printStatus === "finished" ? style.printing : "hidden"}>
    <img src={PrintFinishImg} />
    <div className={style.title}>打印完成</div>
    <div className={csn(style.btns, "flex a-center")}>
      <Button className={csn(style.btn, style.cancel)} size="large" type="primary"
        onClick={() => onPrint()}
      >再次打印</Button>
      <Button className={style.btn} size="large" type="primary"
        onClick={cancel}
      >确认</Button>
    </div>
  </div>
}