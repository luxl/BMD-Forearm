import { operatorApiClient } from "@api/operator-api"
import { OperatorListAtom } from "@atoms/user-atom"
import style from "@styles/pages/system/system.module.scss"
import { Button, Form, Input, message } from "antd"
import { FormInstance } from "antd/lib/form/Form"
import { useAtom } from "jotai"
import { FC, useRef } from "react"
import * as uuid from "uuid"

const layout = {
  labelCol: { span: 8 },
  wrapperCol: { span: 16 },
}

const tailLayout = {
  wrapperCol: { offset: 8, span: 16 },
}

export const AddOperator: FC<{}> = () => {
  const formRef = useRef<FormInstance>(null)
  const [operatorList, setOperatorList] = useAtom(OperatorListAtom)

  const onFinish = (values: any) => {
    values.id = uuid.v4()
    if (values.detail === undefined) {
      values.detail = ""
    }
    const register = async () => {
      return await operatorApiClient.addOperator(values)
    }
    register()
      .then(() => {
        message.success("添加成功")
        getOperators()
        formRef.current?.resetFields()
      })
      .catch((err) => {
        console.log(err)
        message.error("添加失败：" + err.response.data)
      })
  }
  const getOperators = () => {
    if (operatorList.length > 0) return
    // 获取医师列表
    const getOperatorList = async () => {
      return await operatorApiClient.getOperatorList()
    }
    getOperatorList()
      .then(setOperatorList)
      .catch((err) => console.log(err.message))
  }
  const onReset = () => {
    formRef.current?.resetFields()
  }

  return (
    <div className={style.addAdmin}>
      <div className={style.theme}>添加医师</div>
      <div className={style.list}>
        <Form
          {...layout}
          ref={formRef}
          name="add-admin"
          onFinish={onFinish}
          style={{ maxWidth: 600 }}
        >
          <Form.Item name="workId" label="工作号" rules={[{ required: true }]}>
            <Input size="large" placeholder="请输入" />
          </Form.Item>
          <Form.Item name="name" label="用户名" rules={[{ required: true }]}>
            <Input size="large" placeholder="请输入" />
          </Form.Item>
          <Form.Item name="detail" label="详情">
            <Input.TextArea size="large" placeholder="请输入" />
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
