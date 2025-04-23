import { systemApiClient } from "@api/system-api"
import { SettingOtherAtom } from "@atoms/system/system-atom"
import { IsMobileDevice } from "@features/report/preview"
import { D, pipe } from "@mobily/ts-belt"
import { SettingOther } from "@schema/system/system-schema"
import style from "@styles/features/system/settings-other.module.scss"
import { Button, Checkbox, Input, InputNumber, message } from "antd"
import csn from "classnames"
import { useAtom } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"
import { useDebounceCallback } from "usehooks-ts"

export const SettingsOther: FC<{}> = () => {
  const [settingOther, setSettingOther] = useAtom(SettingOtherAtom)
  const [data, setData] = useState<SettingOther>(D.makeEmpty())
  const [path, setPath] = useState<"qaAutoPath" | "dicomPath">(D.makeEmpty())

  const getSetting = async () => {
    return await systemApiClient.getSettingOther()
  }
  useEffect(() => {
    getSetting()
      .then((data) => {
        setSettingOther(data)
        setData(data)
      })
      .catch((err) => console.log(err))
  }, [])

  const onSave = () => {
    const addSetting = async () => {
      return await systemApiClient.putSettingOther(data)
    }
    addSetting()
      .then(() => {
        message.success("设置成功")
        getSetting()
          .then((data) => {
            setSettingOther(data)
            setData(data)
          })
          .catch((err) => console.log(err))
      })
      .catch((err) => {
        message.error("设置失败")
        console.log(err)
      })
  }
  const onSaveDebounced = useDebounceCallback(onSave, 300)

  const onCheckPacs = () => {
    if (!data.dicomSettings.host) return message.info("TCP/IP地址不能为空")
    if (!data.dicomSettings.port) return message.info("端口不能为空")
    if (!data.dicomSettings.serverAETitle)
      return message.info("PACS服务端连接AE标题不能为空")
    if (!data.dicomSettings.serverName)
      return message.info("PACS服务端连接名称不能为空")
    const check = async () => {
      return systemApiClient.checkPacsConnection({
        host: data.dicomSettings.host,
        port: data.dicomSettings.port as number,
        serverAETitle: data.dicomSettings.serverAETitle,
        serverName: data.dicomSettings.serverName,
        clientName: data.dicomSettings.clientName || "",
        clientAETitle: data.dicomSettings.clientAETitle || "",
      })
    }
    check()
      .then((data) => {
        if (data) {
          message.success("测试通过")
        } else {
          message.error("测试失败")
        }
      })
      .catch((err) => {
        console.log(err)
      })
  }

  useEffect(() => {
    const handleClick = (event: any) => {
      if (event.data.Tag === "Ok") {
        if (path === "qaAutoPath") {
          setData((prev) =>
            pipe(
              prev,
              D.set("systemParameters", {
                ...data.systemParameters,
                qaLogSavePath: event.data.Result,
              }),
            ),
          )
        } else {
          setData((prev) =>
            pipe(
              prev,
              D.set("dicomSettings", {
                ...data.dicomSettings,
                dicomSavePath: event.data.Result,
              }),
            ),
          )
        }
      } else {
        message.error("选择文件夹失败，请重试")
      }
    }
    if (!IsMobileDevice()) {
      // @ts-ignore
      window.chrome?.webview?.addEventListener("message", handleClick)
    }
    return () => {
      if (!IsMobileDevice()) {
        // @ts-ignore
        window.chrome?.webview?.removeEventListener("message", handleClick)
      }
    }
  }, [path, data])

  return (
    <div className={style.main}>
      <div className={style.group}>
        <div className={style.theme}>系统参数设置</div>
        <div className={csn(style.list, "flex a-center")}>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>医院名称</div>
            <div className={style.desc}>
              <Input
                size="large"
                value={data.systemParameters?.hospitalName || ""}
                onChange={(e) => {
                  setData((prev) =>
                    pipe(
                      prev,
                      D.set("systemParameters", {
                        ...data.systemParameters,
                        hospitalName: e.target.value,
                      }),
                    ),
                  )
                }}
              />
            </div>
          </div>
        </div>
        <div className={csn(style.title, "hidden")}>QA</div>
        <div className={csn(style.list, "hidden")}>
          <div className={csn(style.item, style.qa, "flex a-center")}>
            <Checkbox
              className={style.checkbox}
              checked={data.systemParameters?.autoQaReportPrint}
              onChange={(e) => {
                setData((prev) =>
                  pipe(
                    prev,
                    D.set("systemParameters", {
                      ...data.systemParameters,
                      autoQaReportPrint: e.target.checked,
                    }),
                  ),
                )
              }}
            >
              自动打印QA报告
            </Checkbox>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <Checkbox
              className={style.checkbox}
              checked={data.systemParameters?.autoQaLogSave}
              onChange={(e) => {
                setData((prev) =>
                  pipe(
                    prev,
                    D.set("systemParameters", {
                      ...data.systemParameters,
                      autoQaLogSave: e.target.checked,
                    }),
                  ),
                )
              }}
            >
              自动保存QA日志
            </Checkbox>
            <Input
              disabled={!data.systemParameters?.autoQaLogSave}
              className={style.input}
              size="large"
              value={data.systemParameters?.qaLogSavePath || ""}
              onChange={(e) => {
                setData((prev) =>
                  pipe(
                    prev,
                    D.set("systemParameters", {
                      ...data.systemParameters,
                      qaLogSavePath: e.target.value,
                    }),
                  ),
                )
              }}
            />
            <Button
              type="primary"
              size="large"
              disabled={!data.systemParameters?.autoQaLogSave}
              onClick={() => {
                if (!data.systemParameters?.autoQaLogSave) return
                if (IsMobileDevice())
                  return message.warning({
                    key: "mobile-device",
                    content: "移动端不支持选择文件夹",
                  })
                setPath("qaAutoPath")
                // @ts-ignore
                chrome?.webview.postMessage("directory.picker")
              }}
            >
              选择
            </Button>
          </div>
        </div>
      </div>
      <div className={style.group}>
        <div className={style.theme}>HIS设置</div>
        <div className={csn(style.list, "flex a-center")}>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>连接字符串</div>
            <div className={style.desc}>
              <Input
                className={style.input}
                size="large"
                value={data.hisSettings?.connectionString || ""}
                onChange={(e) => {
                  setData((prev) =>
                    pipe(
                      prev,
                      D.set("hisSettings", {
                        ...data.hisSettings,
                        connectionString: e.target.value,
                      }),
                    ),
                  )
                }}
              />
            </div>
          </div>
        </div>
      </div>
      <div className={style.group}>
        <div className={style.theme}>DICOM设置</div>
        <div className={csn(style.list, "flex a-center")}>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>DICOM保存路径</div>
            <Input
              className={style.input}
              size="large"
              value={data.dicomSettings?.dicomSavePath || ""}
              onChange={(e) => {
                setData((prev) =>
                  pipe(
                    prev,
                    D.set("dicomSettings", {
                      ...data.dicomSettings,
                      dicomSavePath: e.target.value,
                    }),
                  ),
                )
              }}
            />
            <Button
              type="primary"
              size="large"
              onClick={() => {
                if (IsMobileDevice())
                  return message.warning({
                    key: "mobile-device",
                    content: "移动端不支持选择文件夹",
                  })
                setPath("dicomPath")
                // @ts-ignore
                chrome?.webview.postMessage("directory.picker")
              }}
            >
              选择
            </Button>
          </div>
        </div>
        <div className={csn(style.list)}>
          <div className={style.title}>PACS服务端连接设置</div>
          <div className={csn(style.item, "flex a-center wrap")}>
            <div className={csn(style.trim, "flex a-center")}>
              <div className={style.label}>AE标题</div>
              <Input
                className={style.input}
                size="large"
                value={data.dicomSettings?.serverAETitle || ""}
                onChange={(e) => {
                  setData((prev) =>
                    pipe(
                      prev,
                      D.set("dicomSettings", {
                        ...data.dicomSettings,
                        serverAETitle: e.target.value,
                      }),
                    ),
                  )
                }}
              />
            </div>
            <div className={csn(style.trim, "flex a-center")}>
              <div className={style.label}>名称</div>
              <Input
                className={style.input}
                size="large"
                value={data.dicomSettings?.serverName || ""}
                onChange={(e) => {
                  setData((prev) =>
                    pipe(
                      prev,
                      D.set("dicomSettings", {
                        ...data.dicomSettings,
                        serverName: e.target.value,
                      }),
                    ),
                  )
                }}
              />
            </div>
            <div className={csn(style.trim, "flex a-center")}>
              <div className={style.label}>端口</div>
              <InputNumber
                className={style.input}
                size="large"
                value={data.dicomSettings?.port || ""}
                onChange={(e) => {
                  setData((prev) =>
                    pipe(
                      prev,
                      D.set("dicomSettings", {
                        ...data.dicomSettings,
                        port: e,
                      }),
                    ),
                  )
                }}
              />
            </div>
            <div className={csn(style.trim, "flex a-center")}>
              <div className={style.label}>TCP/IP地址</div>
              <Input
                className={style.input}
                size="large"
                value={data.dicomSettings?.host || ""}
                onChange={(e) => {
                  setData((prev) =>
                    pipe(
                      prev,
                      D.set("dicomSettings", {
                        ...data.dicomSettings,
                        host: e.target.value,
                      }),
                    ),
                  )
                }}
              />
              <Button type="primary" size="large" onClick={onCheckPacs}>
                测试链接
              </Button>
            </div>
          </div>
        </div>
        <div className={csn(style.list)}>
          <div className={style.title}>PACS本机设置</div>
          <div className={csn(style.item, "flex a-center wrap")}>
            <div className={csn(style.trim, "flex a-center")}>
              <div className={style.label}>AE标题</div>
              <Input
                className={style.input}
                size="large"
                value={data.dicomSettings?.clientAETitle || ""}
                onChange={(e) => {
                  setData((prev) =>
                    pipe(
                      prev,
                      D.set("dicomSettings", {
                        ...data.dicomSettings,
                        clientAETitle: e.target.value,
                      }),
                    ),
                  )
                }}
              />
            </div>
            <div className={csn(style.trim, "flex a-center")}>
              <div className={style.label}>名称</div>
              <Input
                className={style.input}
                size="large"
                value={data.dicomSettings?.clientName || ""}
                onChange={(e) => {
                  setData((prev) =>
                    pipe(
                      prev,
                      D.set("dicomSettings", {
                        ...data.dicomSettings,
                        clientName: e.target.value,
                      }),
                    ),
                  )
                }}
              />
            </div>
          </div>
        </div>
      </div>
      <div className={csn(style.btns, "flex a-center j-end")}>
        <Button
          type="default"
          size="large"
          className={style.btn}
          onClick={() => setData(settingOther)}
        >
          重置
        </Button>
        <Button
          type="primary"
          size="large"
          className={style.btn}
          onClick={onSaveDebounced}
        >
          确认
        </Button>
      </div>
    </div>
  )
}
