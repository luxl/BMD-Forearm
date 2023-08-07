import { FC, useRef } from "react"
import style from "@styles/pages/system/system.module.scss"
import csn from "classnames"
import { Button, Form, Input, Space, Tooltip, Typography, message } from "antd"
import { FormInstance } from "antd/lib/form/Form"
import { userApiClient } from "@api/user-api"

const layout = {
  labelCol: { span: 8 },
  wrapperCol: { span: 16 },
}

const tailLayout = {
  wrapperCol: { offset: 8, span: 16 },
}

export const AddAdmin: FC<{}> = () => {
  const formRef = useRef<FormInstance>(null)

  const onFinish = (values: any) => {
    const register = async () => {
      return await userApiClient.userRegister(values)
    }
    register()
      .then(() => {
        message.success("添加成功")
        formRef.current?.resetFields()
      })
      .catch((err) => {
        console.log(err)
        message.error("添加失败：" + err.response.data)
      })
  }

  const onReset = () => {
    formRef.current?.resetFields()
  }

  return (
    <div className={style.addAdmin}>
      <div className={style.theme}>添加管理员</div>
      <div className={style.list}>
        <Form
          {...layout}
          ref={formRef}
          name="add-admin"
          onFinish={onFinish}
          style={{ maxWidth: 600 }}
        >
          <Form.Item
            name="userName"
            label="用户名"
            rules={[{ required: true }]}
          >
            <Input size="large" placeholder="请输入" />
          </Form.Item>
          <Form.Item
            name="password"
            label="密码"
            rules={[
              { required: true },
              {
                pattern: /^(?=.*\d)(?=.*[a-zA-Z])(?=.*[^\da-zA-Z\s]).{8,}$/,
                message: "至少8个字符，含大写字母、小写字母和数字，含特殊符号",
              },
            ]}
          >
            <div className="flex a-center">
              <Input.Password
                size="large"
                placeholder="请输入"
                className={style.password}
              />
              <Tooltip title="至少8个字符，含大写字母、小写字母和数字，含特殊符号">
                <Typography.Link href="#API">Need Help?</Typography.Link>
              </Tooltip>
            </div>
          </Form.Item>
          <Form.Item
            noStyle
            shouldUpdate={(prevValues, currentValues) =>
              prevValues.gender !== currentValues.gender
            }
          >
            {({ getFieldValue }) =>
              getFieldValue("gender") === "other" ? (
                <Form.Item
                  name="customizeGender"
                  label="Customize Gender"
                  rules={[{ required: true }]}
                >
                  <Input />
                </Form.Item>
              ) : null
            }
          </Form.Item>
          <Form.Item {...tailLayout}>
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              style={{ marginRight: "2.4rem" }}
            >
              提交
            </Button>
            <Button htmlType="button" onClick={onReset} size="large">
              重置
            </Button>
          </Form.Item>
        </Form>
      </div>
    </div>
  )
}
