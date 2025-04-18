import { FC, createElement, useEffect, useState } from "react"
import style from "@styles/features/maintenance/software.module.scss"
import csn from "classnames"
import BlockedIcon from "@assets/icons/maintenance/blocked.svg"
import ActivatedIcon from "@assets/icons/maintenance/activated.svg"
import UnActivatedIcon from "@assets/icons/maintenance/unactivated.svg"
import ExpiredIcon from "@assets/icons/maintenance/expired.svg"
import InvalidTokenIcon from "@assets/icons/maintenance/invalid-token.svg"
import { Button, Input, message } from "antd"
import {
  ActivationStateEnumMap,
  ActivationStatus,
} from "@schema/maintenance/maintenance-schema"
import { D } from "@mobily/ts-belt"
import { maintenanceApiClient } from "@api/maintenance-api"
import { DateTime } from "luxon"
import { match } from "ts-pattern"
import { ActivationStatusAtom } from "@atoms/maintenance/maintenance-atom"
import { useAtom } from "jotai"
import { useDebounceCallback } from "usehooks-ts"

export const Software: FC<{}> = () => {
  const [activationStatus, setActivationStatus] = useAtom(ActivationStatusAtom)
  const [productSerialNumber, setProductSerialNumber] = useState("")
  const [activationNumber, setActivationNumber] = useState("")

  const getActivationStatus = async () => {
    return maintenanceApiClient.getActivationStatus()
  }

  useEffect(() => {
    getActivationStatus()
      .then(setActivationStatus)
      .catch((err) => console.log(err))

    const getProductSerialNumberEve = async () => {
      return maintenanceApiClient.getProductSerialNumber()
    }
    getProductSerialNumberEve()
      .then((v) => {
        match(v)
          .with({ kind: "Success" }, (vv) => setProductSerialNumber(vv.value))
          .with({ kind: "Error" }, (vv) =>
            match(vv.err)
              .with("device-not-connect", () =>
                setProductSerialNumber(
                  "需要与真实骨密度仪设备连接后才能生成特征编码，拥有特征编码才能验证激活状态（此段文字并非特征编码，复制无效）！",
                ),
              )
              .otherwise(() =>
                setProductSerialNumber(
                  "生成特征编码失败："
                    .concat(vv.err)
                    .concat("，请联系管理员或售后"),
                ),
              ),
          )
          .exhaustive()
      })
      .catch((err) => console.log(err))
  }, [])

  const onActivation = () => {
    if (!activationNumber)
      return message.warning({ key: "activation", content: "请输入激活码" })
    const activation = async () => {
      return await maintenanceApiClient.postActivation({
        token: activationNumber,
      })
    }
    activation()
      .then(() => {
        getActivationStatus()
          .then((data) => {
            setActivationStatus(data)
            setActivationNumber("")
            if (data.state === "Activated") {
              message.success({ key: "activation", content: "软件激活成功" })
            } else {
              message.info({
                key: "activation",
                content: ActivationStateEnumMap[data.state],
              })
            }
          })
          .catch((err) => console.log(err))
      })
      .catch((err) => {
        message.error({
          key: "activation",
          content: "激活失败，请检查激活码是否正确",
        })
        console.log(err)
      })
  }
  const onActivationDebounced = useDebounceCallback(onActivation, 300)

  return (
    <div className={style.main}>
      <div className={style.group}>
        <div className={csn(style.titleBox, "flex a-center")}>
          {match(activationStatus.state)
            .with("Activated", () => <ActivatedIcon />)
            .with("Unactivated", () => <UnActivatedIcon />)
            .with("Expired", () => <ExpiredIcon />)
            .with("Blocked", () => <BlockedIcon />)
            .with("InvalidToken", () => <InvalidTokenIcon />)
            .otherwise(() => (
              <UnActivatedIcon />
            ))}
          <div className={style.title}>
            骨密度仪
            {ActivationStateEnumMap[activationStatus.state] || "未激活"}！
          </div>
        </div>
        <div className={style.info}>
          <div className={style.title}>激活码</div>
          {/* <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>签发目标：</div>
            <div className={style.desc}>
              {activationStatus.subject || "**医院"}
            </div>
          </div> */}
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>开始时间：</div>
            <div className={style.desc}>
              {activationStatus.notBeforeTime
                ? DateTime.fromISO(
                    activationStatus.notBeforeTime.toString(),
                  ).toFormat("yyyy/LL/dd")
                : "----/--/--"}
            </div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>过期时间：</div>
            <div className={style.desc}>
              {activationStatus.expirationTime
                ? DateTime.fromISO(
                    activationStatus.expirationTime.toString(),
                  ).toFormat("yyyy/LL/dd")
                : "----/--/--"}
            </div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>激活状态：</div>
            <div className={style.desc}>
              {ActivationStateEnumMap[activationStatus.state]}
            </div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>特征编码：</div>
            <div className={style.desc}>{productSerialNumber}</div>
            <Button
              className={style.btn}
              onClick={() => {
                navigator.clipboard.writeText(productSerialNumber).then(
                  () => {
                    message.success("复制成功")
                  },
                  () => {
                    message.error("复制失败")
                  },
                )
              }}
            >
              复制
            </Button>
          </div>
        </div>
      </div>
      <div className={csn(style.group, style.featureCoding)}>
        <div className={csn(style.item, "flex a-center")}>
          <div className={style.label}>特征编码：</div>
          <Input className={style.input} disabled value={productSerialNumber} />
        </div>
        <div className={csn(style.item, "flex")}>
          <div className={style.label}>激活码：</div>
          <Input.TextArea
            minLength={100}
            className={style.textArea}
            placeholder="请输入"
            value={activationNumber}
            // disabled={activationStatus.state === "Activated"}
            onChange={(e) => {
              setActivationNumber(e.target.value)
            }}
          />
        </div>
        <Button
          className={style.btn}
          type="primary"
          size="large"
          // disabled={activationStatus.state === "Activated"}
          onClick={onActivationDebounced}
        >
          激活
        </Button>
      </div>
      <div className={style.contact}>售后服务热线：4001-866-126</div>
    </div>
  )
}
