import { UserAddOutlined } from "@ant-design/icons"
import { patientApiClient } from "@api/patient-api"
import { RefreshImageManagementPageAtom } from "@atoms/patient/patient-filter-atoms"
import {
  PatientStudyItem,
  RiskFactorItem,
} from "@schema/patient/patient-item-schema"
import style from "@styles/features/management/patient-registration.module.scss"
import {
  Button,
  Checkbox,
  DatePicker,
  Input,
  InputNumber,
  Modal,
  Radio,
  message,
} from "antd"
import { CheckboxChangeEvent } from "antd/lib/checkbox"
import { CheckboxValueType } from "antd/lib/checkbox/Group"
import csn from "classnames"
import dayjs from "dayjs"
import { useSetAtom } from "jotai/react"
import { DateTime } from "luxon"
import { FC, useEffect, useState } from "react"
import { match } from "ts-pattern"
import { v4 as uuidv4 } from "uuid"

const CheckboxGroup = Checkbox.Group
const defaultPatientItem: PatientStudyItem = {
  id: "",
  name: null,
  address: null,
  birthday: null,
  registerTime: null,
  inspectTime: null,
  currentSex: "Male",
  race: "Yellow",
  currentWeight: 0,
  currentHeight: 0,
  contactPhoneNumber: "",
  externalId: "",
  updateTime: null,
  studies: null,
  riskFactor: {
    id: "",
    reportDate: null,
    lumbarSpineFracture: false,
    hipJointFracture: false,
    forearmFracture: false,
    excessiveSmoking: false,
    chronicAlcoholism: false,
    frequentCarbonatedDrinks: false,
    oftenStayUpLate: false,
    menopausalWomen: false,
    exerciseRegularly: false,
    longTermCoffeeIntake: false,
    useHormoneDrugs: false,
  },
}
// 患者修改
export const PatientChange: FC<{
  id: string
  open: boolean
  setOpen: (isShow: boolean) => void
  setChangeId: (id: string) => void
}> = ({ id, open, setOpen, setChangeId }) => {
  const [checkedList, setCheckedList] = useState<CheckboxValueType[]>([])
  const [indeterminate, setIndeterminate] = useState(false) //半选
  const [checkAll, setCheckAll] = useState(false)
  const [formData, setFormData] = useState<PatientStudyItem>(defaultPatientItem)
  const refresh = useSetAtom(RefreshImageManagementPageAtom)

  useEffect(() => {
    if (!id) return
    const data = async () => {
      return await patientApiClient.getPatient({ params: { id } })
    }
    data()
      .then((data) => {
        setFormData(data)
        match(data.riskFactor?.lumbarSpineFracture)
          .with(true, () => {
            setIndeterminate(true)
          })
          .otherwise(() => {})
        match(data.riskFactor?.hipJointFracture)
          .with(true, () => {
            setIndeterminate(true)
          })
          .otherwise(() => {})
        match(data.riskFactor?.forearmFracture)
          .with(true, () => {
            setIndeterminate(true)
          })
          .otherwise(() => {})
        match([
          data.riskFactor?.lumbarSpineFracture,
          data.riskFactor?.hipJointFracture,
          data.riskFactor?.forearmFracture,
        ])
          .with([true, true, true], () => {
            checkedList.push("lumbarSpineFracture")
            checkedList.push("hipJointFracture")
            checkedList.push("forearmFracture")
            setCheckedList([...checkedList])
            setCheckAll(true)
            setIndeterminate(false)
          })
          .with([false, false, false], () => {
            setIndeterminate(false)
          })
          .otherwise(() => {
            setCheckAll(false)
          })
      })
      .catch((err) => {
        console.log(err)
      })
    return () => {
      setCheckAll(false)
      setIndeterminate(false)
      setCheckedList([])
    }
  }, [id])
  const onChange = (list: CheckboxValueType[]) => {
    setCheckedList(list)
    setIndeterminate(!!list.length && list.length < fragilityFractures.length)
    setCheckAll(list.length === fragilityFractures.length)
  }

  const onCheckAllChange = (e: CheckboxChangeEvent) => {
    const list: string[] = []
    if (e.target.checked) {
      fragilityFractures.map((v) => {
        list.push(v.value)
      })
      formData.riskFactor!.lumbarSpineFracture = true
      formData.riskFactor!.hipJointFracture = true
      formData.riskFactor!.forearmFracture = true
    } else {
      formData.riskFactor!.lumbarSpineFracture = false
      formData.riskFactor!.hipJointFracture = false
      formData.riskFactor!.forearmFracture = false
    }
    setFormData({ ...formData })
    setCheckedList(list)
    setIndeterminate(false)
    setCheckAll(e.target.checked)
  }
  const handleOk = () => {
    if (!formData.name) return message.info("请输入姓名！")
    if (!formData.birthday) return message.info("请选择出生日期！")
    if (!formData.currentHeight) return message.info("请输入身高！")
    if (!formData.currentWeight) return message.info("请输入体重！")
    const register = async () => {
      // @ts-ignore
      return await patientApiClient.changePatient(formData)
    }
    register()
      .then((e) => {
        message.success("修改成功")
        setOpen(false)
        refresh()
      })
      .catch((err) => {
        console.log(err)
        message.error("修改失败")
      })
  }
  const handleCancel = (e: React.MouseEvent<HTMLElement>) => {
    setOpen(false)
    setChangeId("")
  }
  return (
    <div className={style.main}>
      <Modal
        width={"96rem"}
        title={"患者编辑"}
        open={open}
        centered
        onOk={handleOk}
        onCancel={handleCancel}
        maskClosable={false}
      >
        <div className={"patient-registration"}>
          <div className={csn("list flex a-center wrap")}>
            <div className={csn("item line flex")}>
              <div className={"title"}>ID</div>
              <div className={"detail"}>
                <Input
                  disabled
                  className={"input"}
                  value={formData.externalId || ""}
                />
              </div>
            </div>
            <div className={csn("item flex")}>
              <div className={csn("title flex a-center")}>
                <div className={"name"}>姓名</div>
                <div className={"tips"}>*</div>
              </div>
              <div className={"detail"}>
                <Input
                  className={"input"}
                  placeholder="请输入姓名"
                  value={formData.name || ""}
                  onChange={(e) => {
                    formData.name = e.target.value
                    setFormData({ ...formData })
                  }}
                />
              </div>
            </div>
            <div className={csn("item flex")}>
              <div className={csn("title flex a-center")}>
                <div className={"name"}>出生日期</div>
                <div className={"tips"}>*</div>
              </div>
              <div className={"detail"}>
                <DatePicker
                  className={"input"}
                  format={["YYYY-MM-DD", "YYYY/MM/DD", "YYYYMMDD"]}
                  value={
                    formData.birthday ? dayjs(formData.birthday as any) : null
                  }
                  onChange={(e) => {
                    if (e) {
                      formData.birthday = DateTime.fromISO(
                        dayjs(e).format("YYYY-MM-DD"),
                      )
                      setFormData({ ...formData })
                    }
                  }}
                />
              </div>
            </div>
            <div className={csn("item flex")}>
              <div className={csn("title flex a-center")}>
                <div className={"name"}>身高</div>
                <div className={"tips"}>*</div>
              </div>
              <div className={"detail"}>
                <InputNumber
                  className={"input"}
                  min={0}
                  placeholder="请输入身高"
                  value={formData.currentHeight}
                  onChange={(e) => {
                    if (!e) return
                    formData.currentHeight = e
                    setFormData({ ...formData })
                  }}
                />
              </div>
              <div className={"unit"}>cm</div>
            </div>
            <div className={csn("item flex")}>
              <div className={csn("title flex a-center")}>
                <div className={"name"}>体重</div>
                <div className={"tips"}>*</div>
              </div>
              <div className={"detail"}>
                <InputNumber
                  className={"input"}
                  value={formData.currentWeight}
                  min={0}
                  placeholder="请输入身高"
                  onChange={(e) => {
                    if (!e) return
                    formData.currentWeight = e
                    setFormData({ ...formData })
                  }}
                />
              </div>
              <div className={"unit"}>kg</div>
            </div>
            <div className={csn("item radio flex")}>
              <div className={csn("title flex a-center")}>
                <div className={"name"}>性别</div>
                <div className={"tips"}>*</div>
              </div>
              <div className={"detail"}>
                <Radio.Group
                  value={formData.currentSex}
                  onChange={(e) => {
                    formData.currentSex = e.target.value
                    setFormData({ ...formData })
                  }}
                >
                  <Radio value={"Male"}>男</Radio>
                  <Radio value={"Female"}>女</Radio>
                  <Radio value={"Other"}>其他</Radio>
                </Radio.Group>
              </div>
            </div>
            <div className={csn("item radio flex")}>
              <div className={csn("title flex a-center")}>
                <div className={"name"}>族裔</div>
                <div className={"tips"}>*</div>
              </div>
              <div className={"detail"}>
                <Radio.Group
                  defaultValue={"Yellow"}
                  value={formData.race}
                  onChange={(e) => {
                    formData.race = e.target.value
                    setFormData({ ...formData })
                  }}
                >
                  <Radio value={"Yellow"}>亚洲</Radio>
                  <Radio value={"White"}>欧洲</Radio>
                  <Radio value={"Black"}>非洲</Radio>
                </Radio.Group>
              </div>
            </div>
          </div>
          <div className={"risk"}>
            <div className={"theme"}>风险因素（多选项）</div>
            <div className={csn("riskList")}>
              <div className={"item"}>
                <Checkbox
                  indeterminate={indeterminate}
                  onChange={onCheckAllChange}
                  checked={checkAll}
                >
                  {" "}
                  是否发生脆性骨折{" "}
                </Checkbox>
                <div className={csn("group flex a-center")}>
                  <div className={"title"}>脆性骨折发生部位</div>
                  <CheckboxGroup
                    options={fragilityFractures}
                    value={checkedList}
                    onChange={onChange}
                  />
                </div>
              </div>
              {risk.map((v, k) => {
                return (
                  <div className={"item"} key={k}>
                    <Checkbox
                      checked={
                        formData.riskFactor
                          ? formData.riskFactor[v.value]
                          : false
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          if (formData.riskFactor) {
                            formData.riskFactor[v.value] = true
                          }
                        } else {
                          if (formData.riskFactor) {
                            formData.riskFactor[v.value] = false
                          }
                        }
                        setFormData({ ...formData })
                      }}
                    >
                      {" "}
                      {v.label}{" "}
                    </Checkbox>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
const fragilityFractures: { value: RiskFactorItem; label: string }[] = [
  {
    value: "lumbarSpineFracture",
    label: "腰椎",
  },
  {
    value: "hipJointFracture",
    label: "髋关节",
  },
  {
    value: "forearmFracture",
    label: "前臂",
  },
]
const risk: { value: RiskFactorItem; label: string }[] = [
  {
    value: "excessiveSmoking",
    label: "超量吸烟(超过20支/天)",
  },
  {
    value: "chronicAlcoholism",
    label: "长期酗酒",
  },
  {
    value: "frequentCarbonatedDrinks",
    label: "经常喝碳酸饮料",
  },
  {
    value: "oftenStayUpLate",
    label: "经常熬夜",
  },
  {
    value: "menopausalWomen",
    label: "绝经期女性",
  },
  {
    value: "exerciseRegularly",
    label: "经常锻炼身体",
  },
  {
    value: "longTermCoffeeIntake",
    label: "长期大量摄入咖啡",
  },
  {
    value: "useHormoneDrugs",
    label: "使用激素类药物",
  },
]
