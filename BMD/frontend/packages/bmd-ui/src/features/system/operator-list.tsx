import { PlusOutlined, ReloadOutlined } from "@ant-design/icons"
import { SimpleKeyGetter, filter as doFilter } from "@api/db-filter"
import { operatorApiClient } from "@api/operator-api"
import { OperatorFilterAtom, emptyFilter } from "@atoms/system/system-atom"
import { ChangeUserAtom, OperatorAtom } from "@atoms/user-atom"
import { useActivationWithDefaultFail } from "@features/activation/activation-hook.ts"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import {
  OperatorItem,
  operatorItemSchema,
} from "@schema/operator/operator-schema"
import style from "@styles/features/system/operator-list.module.scss"
import {
  Button,
  Form,
  Input,
  Modal,
  Popconfirm,
  Radio,
  Table,
  message,
} from "antd"
import { ColumnsType } from "antd/es/table"
import { SorterResult } from "antd/es/table/interface"
import { TableProps } from "antd/lib"
import { FormInstance } from "antd/lib/form/Form"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai"
import { DateTime } from "luxon"
import { FC, RefObject, useEffect, useRef, useState } from "react"
import { match } from "ts-pattern"
import { useDebounceCallback } from "usehooks-ts"
import * as uuid from "uuid"
import { z } from "zod"

const layout = {
  labelCol: { span: 5 },
  wrapperCol: { span: 16 },
}

type DataType = OperatorItem & {
  key: string
}

export const OperatorList: FC<{}> = () => {
  const [data, setData] = useState<DataType[]>([])
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<"add" | "edit">("add")
  const formRef = useRef<FormInstance>(null)
  const [selectedOperate, setSelectedOperate] = useState<DataType>(
    D.makeEmpty(),
  )
  const [operatorFilter, setOperatorFilter] = useAtom(OperatorFilterAtom)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [totalCount, setTotalCount] = useState(1)
  const [totalPage, setTotalPage] = useState(1)
  const [operator, setOperator] = useAtom(OperatorAtom)
  const activateStatusHandler = useActivationWithDefaultFail()
  const changeUser = useSetAtom(ChangeUserAtom)

  useEffect(() => {
    getOperators()
  }, [operatorFilter])

  const setRowClassName = (record: DataType) => {
    return selectedOperate.id === record.key ? "selectedRow" : ""
  }

  const onClickRow = (record: DataType) => {
    return {
      onClick: () => {
        if (record.key === selectedOperate.id) return
        setSelectedOperate(record)
      },
    }
  }

  //增删改
  const getOperators = () => {
    const getOperatorList = async () => {
      const filter = doFilter(operatorItemSchema)
        .IfNotEmpty(operatorFilter.name, (nameFilter, f) =>
          f.Fuzzy((op) => op.name, nameFilter),
        )
        .IfNotEmpty(operatorFilter.workId, (nameFilter, f) =>
          f.Fuzzy((op) => op.workId, nameFilter),
        )
        .IfNotEmpty(operatorFilter.order, (order, f) => {
          let orderName = (
            k: SimpleKeyGetter<z.infer<typeof operatorItemSchema>>,
          ) => k.name
          match(order.name)
            .with("workId", () => {
              orderName = (
                k: SimpleKeyGetter<z.infer<typeof operatorItemSchema>>,
              ) => k.workId
            })
            .with("name", () => {
              orderName = (
                k: SimpleKeyGetter<z.infer<typeof operatorItemSchema>>,
              ) => k.name
            })
            .with("department", () => {
              orderName = (
                k: SimpleKeyGetter<z.infer<typeof operatorItemSchema>>,
              ) => k.department
            })
            .with("registeredAt", () => {
              // @ts-ignore
              orderName = (
                k: SimpleKeyGetter<z.infer<typeof operatorItemSchema>>,
              ) => k.registeredAt
            })
            .otherwise(() => {})

          if (order.sort == "asc" || order.sort == "default") {
            return f.OrderBy(orderName)
          } else {
            return f.OrderByDesc(orderName)
          }
        })
        .Done({
          PageIndex: operatorFilter.current_page,
          PageSize: operatorFilter.page_size,
        })

      return await operatorApiClient.filterOperator(filter)
    }
    getOperatorList()
      .then((data) => {
        const list = pipe(
          data.value,
          O.map(A.map((s) => ({ key: s.id, ...s }))),
          F.toMutable,
        )
        list && setData(list)
        setCurrentPage(operatorFilter.current_page)
        setTotalCount(data.totalCount)
        setTotalPage(data.totalPage)
        const currentOperator = list?.find((v) => v.id === selectedOperate.id)
        currentOperator && setOperator(currentOperator)
      })
      .catch((err) => console.log(err.message))
  }

  const onChange: TableProps<DataType>["onChange"] = (
    pagination,
    filters,
    sorter,
  ) => {
    if (pagination.current) {
      setCurrentPage(pagination.current)
    }
    if (
      (sorter as SorterResult<DataType>).order &&
      (sorter as SorterResult<DataType>).field
    ) {
      operatorFilter.order = {
        name: (sorter as SorterResult<DataType>).field + "" || "",
        sort: (sorter as SorterResult<DataType>).order
          ? (sorter as SorterResult<DataType>).order!.includes("desc")
            ? "desc"
            : "asc"
          : "default",
      }
    } else {
      operatorFilter.order = null
    }

    if (pagination.current) operatorFilter.current_page = pagination.current
    operatorFilter.page_size = pageSize
    setOperatorFilter(Object.assign({}, operatorFilter))
  }

  const onFinish = (values: any) => {
    if (type === "add") {
      let data: OperatorItem = {
        id: uuid.v4(),
        activeState: values.activeState === "true" ? true : false,
        department: values.department,
        detail: values.detail || "",
        name: values.name,
        workId: values.workId,
        registeredAt: DateTime.now(),
      }
      const register = async () => {
        // @ts-ignore
        return await operatorApiClient.addOperator(data)
      }
      register()
        .then(() => {
          changeUser((prev) => prev + 1)
          message.success("添加成功")
          getOperators()
          onReset()
          formRef.current?.resetFields()
        })
        .catch((err) => {
          console.log(err)
          message.error("添加失败，请检查工号是否重复")
        })
    } else {
      let data: OperatorItem = {
        id: selectedOperate.id,
        activeState: values.activeState === "true" ? true : false,
        department: values.department,
        detail: values.detail || "",
        name: values.name,
        workId: values.workId,
        registeredAt: selectedOperate.registeredAt,
      }
      const edit = async () => {
        // @ts-ignore
        return await operatorApiClient.editOperator(data)
      }
      edit()
        .then(() => {
          changeUser((prev) => prev + 1)
          message.success("修改成功")
          onReset()
          getOperators()
          if (values.activeState === "false" && operator) {
            setOperator(D.makeEmpty())
          }
        })
        .catch((err) => {
          console.log(err)
          message.error("修改失败")
        })
    }
  }
  const onFinishDebounced = useDebounceCallback(onFinish, 300)

  const onReset = () => {
    formRef.current?.resetFields()
    setOpen(false)
  }

  const onDelete = (id: string) => {
    const register = async () => {
      return await operatorApiClient.deleteOperator(undefined, {
        params: { id },
      })
    }
    register()
      .then(() => {
        message.success("删除成功")
        changeUser((prev) => prev + 1)
        let nextPage =
          Math.ceil((totalCount - 1) / operatorFilter.page_size) >=
          operatorFilter.current_page
            ? operatorFilter.current_page
            : operatorFilter.current_page - 1 > 1
              ? operatorFilter.current_page - 1
              : 1
        setOperatorFilter((prev) => pipe(prev, D.set("current_page", nextPage)))
        getOperators()
      })
      .catch((err) => {
        console.log(err)
        message.error("删除失败")
      })
  }

  const columns: ColumnsType<DataType> = [
    {
      title: "工号",
      dataIndex: "workId",
      sorter: true,
      width: "17%",
    },
    {
      title: "姓名",
      dataIndex: "name",
      sorter: true,
      width: "17%",
    },
    {
      title: "科室",
      dataIndex: "department",
      sorter: true,
      width: "17%",
    },
    {
      title: "状态",
      dataIndex: "activeState",
      width: "17%",
      render: (activeState) => {
        return (
          <div
            className={csn(style.isEffective, activeState ? style.active : "")}
          >
            {activeState ? "有效" : "无效"}
          </div>
        )
      },
    },
    {
      title: "注册时间",
      dataIndex: "registeredAt",
      sorter: true,
      width: "17%",
      render: (time) => {
        return (
          <div>{DateTime.fromISO(time).toFormat("yyyy-LL-dd hh:mm:ss")}</div>
        )
      },
    },
    {
      title: "操作",
      dataIndex: "control",
      width: "15%",
      render: (_, record) => {
        return (
          <div className={csn(style.control, "flex a-center")}>
            <Button
              type="link"
              onClick={() => {
                setType("edit")
                setOpen(true)
                setTimeout(() => {
                  formRef.current?.setFieldsValue({
                    name: record.name,
                    workId: record.workId,
                    department: record.department,
                    activeState: record.activeState ? "true" : "false",
                    detail: record.detail,
                  })
                }, 100)
              }}
            >
              修改
            </Button>
            {/* <Popconfirm
              title="是否删除该医生？"
              onConfirm={() => onDelete(record.id)}
              onCancel={() => {}}
              okText="确认"
              cancelText="取消"
            >
              <Button type="link">删除</Button>
            </Popconfirm> */}
          </div>
        )
      },
    },
  ]

  return (
    <div className={style.main}>
      <div className={style.tableBox}>
        <div className={csn(style.filter, "flex a-center")}>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>姓名</div>
            <Input
              className={style.input}
              placeholder="请输入姓名"
              value={operatorFilter.name || ""}
              onChange={(e) => {
                operatorFilter.name = e.target.value
                operatorFilter.current_page = 1
                setOperatorFilter({ ...operatorFilter })
              }}
            />
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>工号</div>
            <Input
              className={style.input}
              placeholder="请输入工号"
              value={operatorFilter.workId || ""}
              onChange={(e) => {
                operatorFilter.workId = e.target.value
                operatorFilter.current_page = 1
                setOperatorFilter({ ...operatorFilter })
              }}
            />
          </div>
        </div>
        <div className={style.table}>
          <div className={csn(style.header, "flex a-center j-between")}>
            <div className={style.title}>医生列表</div>
            <div className={csn(style.add, "flex a-center")}>
              <Button
                className={style.addBtn}
                type="primary"
                onClick={() => {
                  activateStatusHandler((v) => {
                    setType("add")
                    setOpen(true)
                  }).catch(console.error)
                }}
              >
                <PlusOutlined /> 添加医生
              </Button>
              <Button
                className={style.addBtn}
                type="text"
                onClick={() => {
                  setOperatorFilter(emptyFilter())
                  message.success("刷新成功")
                }}
              >
                <ReloadOutlined />
              </Button>
            </div>
          </div>
          <Table
            columns={columns}
            dataSource={data}
            onChange={onChange}
            onRow={onClickRow}
            rowClassName={setRowClassName}
            pagination={{
              position: ["bottomRight"],
              size: "default",
              total: totalPage * pageSize,
              current: currentPage,
              pageSize: pageSize,
              showTotal: (total, range) => `共 ${totalCount} 项数据`,
            }}
          />
        </div>
      </div>
      <AddEditOperator
        type={type}
        open={open}
        formRef={formRef}
        onFinish={onFinishDebounced}
        onReset={onReset}
      />
    </div>
  )
}
const AddEditOperator: FC<{
  type: "edit" | "add"
  open: boolean
  formRef: RefObject<FormInstance<any>>
  onFinish: (values: any) => void
  onReset: () => void
}> = ({ type, open, formRef, onFinish, onReset }) => {
  return (
    <Modal
      centered
      open={open}
      onCancel={onReset}
      maskClosable={false}
      title={type === "add" ? "添加医生" : "编辑医生"}
      footer={false}
    >
      <Form
        {...layout}
        ref={formRef}
        name="add-admin"
        onFinish={onFinish}
        style={{ maxWidth: 600 }}
        initialValues={{
          activeState: "true",
        }}
      >
        <Form.Item name="workId" label="工作号" rules={[{ required: true }]}>
          <Input size="large" placeholder="请输入" disabled={type === "edit"} />
        </Form.Item>
        <Form.Item name="name" label="用户名" rules={[{ required: true }]}>
          <Input size="large" placeholder="请输入" />
        </Form.Item>
        <Form.Item name="department" label="科室" rules={[{ required: true }]}>
          <Input size="large" placeholder="请输入" />
        </Form.Item>
        <Form.Item name="detail" label="描述">
          <Input.TextArea size="large" placeholder="请输入" />
        </Form.Item>
        <Form.Item name="activeState" label="状态">
          <Radio.Group>
            <Radio value="true">有效</Radio>
            <Radio value="false">停用</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item wrapperCol={{ span: 12, offset: 7 }}>
          <Button
            type="primary"
            htmlType="submit"
            style={{ marginRight: "2.4rem" }}
          >
            提交
          </Button>
          {type === "add" ? (
            <Button htmlType="reset">重置</Button>
          ) : (
            <Button onClick={onReset}>取消</Button>
          )}
        </Form.Item>
      </Form>
    </Modal>
  )
}
