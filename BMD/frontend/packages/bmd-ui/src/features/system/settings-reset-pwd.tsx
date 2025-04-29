import { userApiClient } from "@api/user-api"
import { PwdUpdatedAtAtom } from "@atoms/user-atom"
import style from "@styles/features/system/settings-reset-pwd.module.scss"
import { Button, Form, Input, message, Space } from "antd"
import { useSetAtom } from "jotai"
import { DateTime } from "luxon"
import { FC, useState } from "react"

const formItemLayout = {
  labelCol: {
    span: 6,
  },
  wrapperCol: {
    span: 18,
  },
}

export const SettingsResetPwd: FC<{}> = () => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const setPwdUpdatedAt = useSetAtom(PwdUpdatedAtAtom)

  const onFinish = (values: any) => {
    setLoading(true)
    const data = {
      oldPassword: values.initPassword,
      newPassword: values.newPassword,
    }
    userApiClient
      .changePassword(data)
      .then(() => {
        message.success({
          key: "reset-pwd",
          content: "密码修改成功",
        })
        setPwdUpdatedAt(DateTime.now())
        setLoading(false)
        form.resetFields()
      })
      .catch((e) => {
        setLoading(false)
        message.error({
          key: "reset-pwd",
          content: "密码修改失败: " + e.response.data,
        })
      })
  }

  return (
    <div className={style.main}>
      <div className={style.group}>
        <div className={style.title}>更改密码</div>
        <Form
          className={style.form}
          {...formItemLayout}
          form={form}
          name="reset-pwd"
          size="large"
          onFinish={onFinish}
        >
          <Form.Item
            name="initPassword"
            label="旧密码"
            help=""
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
          <Form.Item wrapperCol={{ span: 12, offset: 6 }}>
            <Space size={16}>
              <Button type="primary" htmlType="submit" loading={loading}>
                提交
              </Button>
              <Button htmlType="reset">重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </div>
    </div>
  )
}
