import { ExclamationCircleOutlined } from "@ant-design/icons"
import { userApiClient } from "@api/user-api"
import DeviceIcon from "@assets/icons/home/device.svg"
import InspectIcon from "@assets/icons/home/inspect.svg"
import MaintenanceIcon from "@assets/icons/home/maintenance.svg"
import SystemIcon from "@assets/icons/home/system.svg"
import { OperatorAtom, PwdUpdatedAtAtom } from "@atoms/user-atom"
import { D, pipe } from "@mobily/ts-belt"
import style from "@styles/pages/home.module.scss"
import { Button, Form, Input, Modal, Popover, Space, message } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, ReactNode, useEffect, useState } from "react"
import { set } from "ts-pattern/dist/patterns"
import { useDebounceCallback } from "usehooks-ts"
import { useLocation } from "wouter"

const formItemLayout = {
  labelCol: {
    span: 6,
  },
  wrapperCol: {
    span: 18,
  },
}

interface Item {
  key: string
  icon: ReactNode
  name: string
  detail: string
  disabled: boolean
  hasFault: boolean //发生故障
  url: string
}

const initList: Item[] = [
  {
    key: "device",
    icon: <DeviceIcon />,
    name: "设备校准",
    detail: "机械测试、X射线检测、模体校准",
    disabled: false,
    hasFault: false,
    url: "/control",
  },
  {
    key: "patient-inspect",
    icon: <MaintenanceIcon />,
    name: "患者检查",
    detail: "数据管理、检查扫描、影像分析",
    disabled: false,
    hasFault: false,
    url: "/patient-list",
  },
  {
    key: "inspect",
    icon: <InspectIcon />,
    name: "维护检查",
    detail: "事件日志、设备维护、故障维修",
    disabled: true,
    hasFault: false,
    url: "/maintenance/software",
  },
  {
    key: "system",
    icon: <SystemIcon />,
    name: "系统设置",
    detail: "用户管理、功能选项、偏好设置",
    disabled: false,
    hasFault: false,
    url: "/system/operate-list",
  },
]

export const Home: FC<{}> = () => {
  const [list, setList] = useState(initList)
  const [_, setLocation] = useLocation()
  const operator = useAtomValue(OperatorAtom)
  const [form] = Form.useForm()
  const [open, setOpen] = useState(false)
  const [pwdUpdatedAt, setPwdUpdatedAt] = useAtom(PwdUpdatedAtAtom)

  useEffect(() => {
    // 判断是否为管理员，设置权限
    const checkAdmin = async () => {
      return userApiClient.checkAdmin(undefined)
    }
    checkAdmin()
      .then(() => {
        list[2]!.disabled = false
        setList([...list])
      })
      .catch((err) => {
        // console.log("您不是管理员")
        list[2]!.disabled = true
        setList([...list])
      })
    return () => {
      message.destroy()
    }
  }, [])

  useEffect(() => {
    const dateToCheck = pwdUpdatedAt
      ? DateTime.fromISO(pwdUpdatedAt.toString())
      : null
    const currentDate = DateTime.now()
    const sixMonthsAgo = currentDate.minus({ months: 6 })
    if (dateToCheck && dateToCheck < sixMonthsAgo) {
      console.log("密码修改日期超过半年了。")
      setOpen(true)
    }
  }, [pwdUpdatedAt])

  const onReset = () => {
    form.resetFields()
  }

  const onFinish = (values: any) => {
    const oldPassword = values.initPassword
    const newPassword = values.newPassword
    userApiClient
      .changePassword({ oldPassword, newPassword })
      .then(() => {
        message.success({ key: "changePassword", content: "密码修改成功" })
        setOpen(false)

        setPwdUpdatedAt(DateTime.now())
      })
      .catch((e) => {
        console.log(e)
        message.error({
          key: "changePassword",
          content: "密码修改失败: " + e.response.data,
          duration: 5,
        })
      })
  }

  const onFinishDebounced = useDebounceCallback(onFinish, 300)

  return (
    <div className={style.main}>
      <div className={csn(style.list, "flex a-center wrap")}>
        {list.map((v) => {
          return (
            <div className={csn(style.item)} key={v.key}>
              <Popover
                title={
                  v.disabled ? (
                    <div style={{ textAlign: "center" }}>您没有权限</div>
                  ) : (
                    ""
                  )
                }
              >
                <div className={v.disabled ? style.mask : "hidden"}></div>
              </Popover>
              <div
                className={csn(style.box, v.disabled ? style.disabled : "")}
                onClick={() => {
                  if (v.disabled) return
                  if (v.key === "patient-inspect" && operator === null) {
                    message.info({
                      content: "请点击右上角用户图标选择医生",
                      duration: 5,
                    })
                  } else {
                    setLocation(v.url)
                  }
                }}
              >
                <div className={style.icon}>{v.icon}</div>
                <div className={style.title}>{v.name}</div>
                {v.hasFault ? (
                  <div className={style.detail}>
                    <div className={csn("flex a-center", style.failed)}>
                      <ExclamationCircleOutlined />
                      <div className={style.desc}>
                        请联系售后工程师进行设备检测
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={style.detail}>{v.detail}</div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <Modal
        className={style.resetPwd}
        width={"500px"}
        title={"修改密码"}
        open={open}
        centered={true}
        footer={null}
        maskClosable={false}
        closeIcon={null}
      >
        <div className={style.tips}>由于您半年未修改密码，请及时修改！</div>
        <Form
          className={style.form}
          {...formItemLayout}
          form={form}
          onFinish={onFinishDebounced}
          name="reset-pwd"
          size="large"
        >
          <Form.Item
            name="initPassword"
            label="旧密码"
            rules={[
              {
                required: true,
                whitespace: true,
                message: "请输入旧密码！",
              },
            ]}
          >
            <Input.Password autoComplete="off" placeholder="请输入旧密码" />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label="新密码"
            dependencies={["initPassword"]}
            rules={[
              {
                required: true,
                whitespace: true,
                message: "由8~20位大小写字母+数字组成",
              },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (value && getFieldValue("initPassword") === value) {
                    return Promise.reject(
                      new Error("设置的新密码与旧密码一致，请重新设置新密码"),
                    )
                  }
                  if (
                    value &&
                    value.match(
                      /^(?=.*[a-zA-Z])(?=.*\d)[a-zA-Z\d\W_]{8,20}$/,
                    ) === null
                  ) {
                    return Promise.reject(new Error("输入密码格式不正确"))
                  }
                  return Promise.resolve()
                },
              }),
            ]}
          >
            <Input.Password
              autoComplete="off"
              placeholder="由8~20位大小写字母+数字组成"
            />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="确认密码"
            dependencies={["newPassword"]}
            rules={[
              {
                required: true,
                whitespace: true,
                message: "请输入确认密码",
              },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("newPassword") === value) {
                    return Promise.resolve()
                  }
                  return Promise.reject(new Error("两次密码不一致！"))
                },
              }),
            ]}
          >
            <Input.Password autoComplete="off" placeholder="请输入确认密码" />
          </Form.Item>
          <Form.Item wrapperCol={{ offset: 8 }}>
            <Space size="large">
              <Button type="primary" htmlType="submit">
                确定
              </Button>
              <Button htmlType="button" onClick={onReset}>
                重置
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
