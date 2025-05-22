import { systemApiClient } from "@api/system-api"
import { Monitor } from "@features/control/monitor"
import { A, D, pipe } from "@mobily/ts-belt"
import { flat } from "@mobily/ts-belt/dist/types/Array"
import {
  CameraParamsTypeMap,
  CameraParamsTypeSmallHump,
  CameraParamsTypeSwitch,
  CameraSettingParams,
  CameraSettingSingleParams,
} from "@schema/system/system-schema"
import style from "@styles/features/system/settings-camera.module.scss"
import { Button, message, Radio, Slider, Switch } from "antd"
import csn from "classnames"
import { FC, useEffect, useState } from "react"
import { concatMap, from } from "rxjs"

export const SettingsCamera: FC<{}> = () => {
  const [cameraSetting, setCameraSetting] =
    useState<CameraSettingParams | null>(null)
  const [led, setLed] = useState(0)

  useEffect(() => {
    systemApiClient
      .getLedParams()
      .then(setLed)
      .catch((err) => {
        console.log(err)
      })
    systemApiClient
      .getCameraProperty()
      .then(setCameraSetting)
      .catch((err) => {
        console.log(err)
      })
    systemApiClient.turnOnLed(undefined).catch((err) => {
      message.error({ content: "打开LED失败", key: "camera" })
      console.log(err)
    })
    return () => {
      systemApiClient.turnOffLed(undefined).catch((err) => {
        message.error({ content: "关闭LED失败", key: "camera" })
        console.log(err)
      })
    }
  }, [])

  const onSetLed = (value: number) => {
    systemApiClient
      .setLedLevel(value, {
        headers: {
          "Content-Type": "application/json",
        },
      })
      .then(() => {
        setLed(value)
      })
      .catch((err) => {
        message.error({ content: "LED亮度设置失败，请重试", key: "camera" })
        console.log(err)
      })
  }

  const onSetProperty = (
    key: CameraParamsTypeSmallHump,
    value: CameraSettingSingleParams,
  ) => {
    const v = value
    if (v.flag === 1 && v.range?.default) {
      v.value = v.range.default || 0
    }
    systemApiClient
      .setCameraProperty(v, {
        params: { property: CameraParamsTypeSwitch[key] },
      })
      .then(() => {
        setCameraSetting(
          (prev) =>
            prev && {
              ...prev,
              [key]: v,
            },
        )
      })
      .catch((err) => {
        if (v.flag === 0) return
        message.error({
          content: CameraParamsTypeMap[key] + "设置失败，请重试",
          key: "camera",
        })
        console.log(err)
      })
  }

  const onResetProperty = async (key: CameraParamsTypeSmallHump) => {
    if (cameraSetting === null) return
    let value = cameraSetting[key]
    if (value.flag === 2) {
      value.value = value.range?.default || 0
    }
    return await systemApiClient
      .setCameraProperty(value, {
        params: { property: CameraParamsTypeSwitch[key] },
      })
      .then(() => {
        setCameraSetting(
          (prev) =>
            prev && {
              ...prev,
              [key]: value,
            },
        )
      })
      .catch((err) => {
        if (value.flag === 0) return
        message.error({
          content: CameraParamsTypeMap[key] + "设置失败，请重试",
          key: "camera",
        })
        console.log(err)
      })
  }

  const onResetCamera = () => {
    if (!cameraSetting)
      return message.warning({ key: "camera", content: "相机参数获取失败" })
    const list = pipe(cameraSetting, D.keys)
    list.map((s) => {
      const value = cameraSetting[s]
      if (value.flag === 2) {
        value.value = value.range?.default || 0
      }
      onSetProperty(s, value)
    })
    const editList = from(list).pipe(concatMap((s) => onResetProperty(s)))
    editList.subscribe({
      next: () => {},
      error: (err) => {
        console.log("相机重置失败：", err)
      },
    })
  }

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={style.left}>
        <Monitor />
      </div>
      <div className={style.right}>
        <div className={style.group}>
          <div className={style.theme}>
            <div>相机参数设置</div>
            <Button type="primary" onClick={onResetCamera}>
              重置
            </Button>
          </div>
          <div className={csn(style.list)}>
            {cameraSetting &&
              pipe(cameraSetting, D.keys).map((k, _) => {
                return (
                  <div className={csn(style.item)} key={k}>
                    <div className={csn(style.title, "flex a-center")}>
                      <div className={style.label}>
                        {CameraParamsTypeMap[k]}
                      </div>
                      <Radio.Group
                        className={style.radio}
                        value={cameraSetting[k].flag}
                        disabled={!cameraSetting[k].isEnabled}
                        onChange={(e) => {
                          onSetProperty(k, {
                            ...cameraSetting[k],
                            flag: e.target.value,
                          })
                        }}
                        options={[
                          { label: "自动", value: 1 },
                          { label: "手动", value: 2 },
                        ]}
                      />
                      <Slider
                        disabled={
                          cameraSetting[k].flag === 1
                            ? true
                            : false || !cameraSetting[k].isEnabled
                        }
                        className={style.slider}
                        min={cameraSetting[k].range?.min || 0}
                        max={cameraSetting[k].range?.max || 1}
                        step={cameraSetting[k].range?.step || 1}
                        value={cameraSetting[k].value}
                        onChange={(v) => {
                          onSetProperty(k, {
                            ...cameraSetting[k],
                            value: v,
                          })
                        }}
                      />
                    </div>
                  </div>
                )
              })}
          </div>
        </div>
        <div className={style.group}>
          <div className={style.theme}>LED参数设置</div>
          <div className={csn(style.list)}>
            <div className={csn(style.item)}>
              <div className={csn(style.title, "flex a-center")}>
                <div className={style.label}>亮度</div>
                <Slider
                  className={style.slider}
                  min={0}
                  max={100}
                  step={1}
                  value={led}
                  onChange={(v) => {
                    onSetLed(v)
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
