import { UserAddOutlined } from "@ant-design/icons"
import { patientApiClient } from "@api/patient-api"
import {
  ActivationStatusAtom,
  IsAdminAtom,
} from "@atoms/maintenance/maintenance-atom"
import { RefreshImageManagementPageAtom } from "@atoms/patient/patient-filter-atoms"
import { HubConnection, HubConnectionBuilder } from "@microsoft/signalr"
import { ActivationStateEnumMap } from "@schema/maintenance/maintenance-schema"
import {
  HisPatientInfo,
  HisPatientInfoSchema,
  HisPatientQueryOk,
  PatientStudyItem,
  RiskFactorItem,
  RiskFactor,
} from "@schema/patient/patient-item-schema"
import style from "@styles/features/management/patient-registration.module.scss"
import {
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  message,
} from "antd"
import { RangePickerProps } from "antd/es/date-picker"
import { CheckboxChangeEvent } from "antd/lib/checkbox"
import { CheckboxValueType } from "antd/lib/checkbox/Group"
import csn from "classnames"
import dayjs from "dayjs"
import { useAtomValue, useSetAtom } from "jotai/react"
import { DateTime } from "luxon"
import { FC, useEffect, useState } from "react"
import { match, P } from "ts-pattern"
import { v4 as uuidv4 } from "uuid"
import { useLocation } from "wouter"
import { useServerEventsR } from "../../signalr/server-events-hook.ts"
import { HipJointAxisLength } from "@schema/analysis/analysis-result-schema.ts"
import { CheckActivation } from "@features/activation/check-activation.ts"
import { useActivationWithDefaultFail } from "@features/activation/activation-hook.ts"
import { useDebounceCallback } from "usehooks-ts"

const CheckboxGroup = Checkbox.Group
const defaultRiskFactor: RiskFactor = {
  id: uuidv4(),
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
}
const defaultPatientItem: PatientStudyItem = {
  id: uuidv4(),
  externalId: "",
  name: "",
  address: null,
  birthday: null,
  registerTime: null,
  inspectTime: null,
  currentSex: "Male",
  race: "Yellow",
  currentWeight: 0,
  currentHeight: 0,
  contactPhoneNumber: "",
  updateTime: null,
  riskFactor: Object.assign({}, { ...defaultRiskFactor }),
  studies: null,
}
export const PatientRegistration: FC<{ position?: "inspect" }> = ({
  position,
}) => {
  const [open, setOpen] = useState(false)
  const [checkedList, setCheckedList] = useState<CheckboxValueType[]>([])
  const [indeterminate, setIndeterminate] = useState(false) //半选
  const [checkAll, setCheckAll] = useState(false)
  const [formData, setFormData] = useState<PatientStudyItem>(
    Object.assign({}, defaultPatientItem),
  )
  const refresh = useSetAtom(RefreshImageManagementPageAtom)
  const activationStatus = useAtomValue(ActivationStatusAtom)
  const [location, setLocation] = useLocation()
  const isAdmin = useAtomValue(IsAdminAtom)
  // const [connection, setConnection] = useState<null | HubConnection>(null)
  const [hasHis, setHasHis] = useState(false)

  const hisPatientInfo$ = useServerEventsR("patient.his", HisPatientInfoSchema)

  const activateStatusHandler = useActivationWithDefaultFail()

  useEffect(() => {
    const s = hisPatientInfo$.subscribe({
      next(v) {
        if (!open) return
        match(v)
          .with({ Kind: "Error" }, (vv) => {
            message.error({
              key: "his-query",
              content: "病人信息获取失败：" + (vv.Error.ErrorCode ?? " "),
            }),
              setData(null)
          })
          .with({ Kind: "Finding" }, (vv) => {
            message.loading({ key: "his-query", content: "病人信息获取中" })
          })
          .with({ Kind: "Successful" }, (vv) => {
            message.success({ key: "his-query", content: "病人信息获取成功" })
            setData(vv)
          })
          .exhaustive()
      },
    })
    return () => {
      s.unsubscribe()
    }
  }, [hisPatientInfo$, open])

  useEffect(() => {
    return () => {
      message.destroy("his-query")
    }
  }, [])

  const onChange = (list: CheckboxValueType[]) => {
    setCheckedList(list)
    setCheckedList(list)
    setFormData({
      ...formData,
      riskFactor: {
        ...formData.riskFactor,
        lumbarSpineFracture: list.includes("lumbarSpineFracture")
          ? true
          : false,
        hipJointFracture: list.includes("hipJointFracture") ? true : false,
        forearmFracture: list.includes("forearmFracture") ? true : false,
      } as RiskFactor,
    })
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
    if (!formData.name) return message.info("请输入姓名")
    if (!formData.birthday) return message.info("请选择出生日期")
    if (!formData.currentHeight) return message.info("请输入身高")
    if (!formData.currentWeight) return message.info("请输入体重")
    if (formData.currentHeight > 300) return message.error("身高限制300cm以下")
    if (formData.currentWeight > 500) return message.error("体重限制500kg以下")
    const register = async () => {
      // @ts-ignore
      return await patientApiClient.registerPatient(formData)
    }

    const change = async () => {
      // @ts-ignore
      return await patientApiClient.changePatient(formData)
    }
    if (hasHis) {
      change()
        .then((e) => {
          message.success("修改成功")
          refresh()
          handleCancel(e)
        })
        .catch((err) => {
          console.log(err)
          message.error("修改失败")
        })
    } else {
      register()
        .then((e) => {
          message.success("登记成功")
          refresh()
          handleCancel(e)
        })
        .catch((err) => {
          console.log(err)
          message.error("登记失败，请检查ID是否重复")
        })
    }
  }

  const handleOkDebounced = useDebounceCallback(handleOk, 300)

  useEffect(() => {
    if (open) {
      defaultPatientItem.id = uuidv4()
      defaultRiskFactor.id = uuidv4()
      setFormData(
        Object.assign(
          {
            ...defaultPatientItem,
            riskFactor: Object.assign({}, defaultRiskFactor),
          },
          { externalId: formData.externalId },
        ),
      )
    }
  }, [open])

  const handleCancel = (e: React.MouseEvent<HTMLElement>) => {
    defaultPatientItem.id = uuidv4()
    defaultRiskFactor.id = uuidv4()
    setFormData(
      Object.assign(
        {},
        {
          ...defaultPatientItem,
          riskFactor: Object.assign({}, defaultRiskFactor),
        },
      ),
    )
    setHasHis(false)
    setCheckAll(false)
    setIndeterminate(false)
    setCheckedList([])
    setOpen(false)
  }

  const disabledDate: RangePickerProps["disabledDate"] = (current: any) => {
    // Can not select days before today and today
    return current && current > dayjs().endOf("day")
  }

  const onSearchHis = () => {
    if (!formData.externalId) return message.info("ID不能为空")
    const search = async () => {
      return await patientApiClient.getPatientHis({
        params: { externalId: formData.externalId || "" },
      })
    }
    search()
      .then((data) => {
        if (data) {
          setData(data)
        }
      })
      .catch((err) => {
        console.log(err)
      })
  }
  const onSearchHisDebounced = useDebounceCallback(onSearchHis, 300)

  const setData = (data: HisPatientQueryOk | null) => {
    if (data) {
      if (data.Id) setHasHis(true)
      if (data.Id) formData.id = data.Id
      if (data.ExternalId) formData.externalId = data.ExternalId
      if (data.Name) formData.name = data.Name
      if (data.Birthday) formData.birthday = DateTime.fromJSDate(data.Birthday)
      if (data.CurrentSex) formData.currentSex = data.CurrentSex || "Male"
      if (data.CurrentHeight) formData.currentHeight = data.CurrentHeight
      if (data.CurrentWeight) formData.currentWeight = data.CurrentWeight
      if (data.InspectTime) formData.inspectTime = data.InspectTime
      if (data.Race) formData.race = data.Race || "Yellow"
      if (data.ContactPhoneNumber)
        formData.contactPhoneNumber = data.ContactPhoneNumber
      if (data.Address) formData.address = data.Address
      if (data.RiskFactor) {
        formData.riskFactor = {
          id: data.RiskFactor.Id || "",
          reportDate: data.RiskFactor.ReportDate,
          lumbarSpineFracture: data.RiskFactor.LumbarSpineFracture || false,
          hipJointFracture: data.RiskFactor.HipJointFracture || false,
          forearmFracture: data.RiskFactor.ForearmFracture || false,
          excessiveSmoking: data.RiskFactor.ExcessiveSmoking || false,
          chronicAlcoholism: data.RiskFactor.ChronicAlcoholism || false,
          frequentCarbonatedDrinks:
            data.RiskFactor.FrequentCarbonatedDrinks || false,
          oftenStayUpLate: data.RiskFactor.OftenStayUpLate || false,
          menopausalWomen: data.RiskFactor.MenopausalWomen || false,
          exerciseRegularly: data.RiskFactor.ExerciseRegularly || false,
          longTermCoffeeIntake: data.RiskFactor.LongTermCoffeeIntake || false,
          useHormoneDrugs: data.RiskFactor.UseHormoneDrugs || false,
        }
      } else {
        formData.riskFactor = Object.assign({}, defaultRiskFactor)
      }
      setFormData({ ...formData })
      match(data.RiskFactor?.LumbarSpineFracture)
        .with(true, () => {
          setIndeterminate(true)
        })
        .otherwise(() => {})
      match(data.RiskFactor?.HipJointFracture)
        .with(true, () => {
          setIndeterminate(true)
        })
        .otherwise(() => {})
      match(data.RiskFactor?.ForearmFracture)
        .with(true, () => {
          setIndeterminate(true)
        })
        .otherwise(() => {})
      match([
        data.RiskFactor?.LumbarSpineFracture,
        data.RiskFactor?.HipJointFracture,
        data.RiskFactor?.ForearmFracture,
      ])
        .with([true, true, true], () => {
          checkedList.push("lumbarSpineFracture")
          checkedList.push("hipJointFracture")
          checkedList.push("forearmFracture")
          setCheckedList([...checkedList])
          setCheckAll(true)
          setIndeterminate(false)
        })
        .with([true, P._, P._], [P._, true, P._], [P._, P._, true], () => {
          setIndeterminate(true)
          setCheckAll(false)
          match(data.RiskFactor?.LumbarSpineFracture)
            .with(true, () => {
              checkedList.push("lumbarSpineFracture")
            })
            .otherwise(() => {})
          match(data.RiskFactor?.HipJointFracture)
            .with(true, () => {
              checkedList.push("hipJointFracture")
            })
            .otherwise(() => {})
          match(data.RiskFactor?.ForearmFracture)
            .with(true, () => {
              checkedList.push("forearmFracture")
            })
            .otherwise(() => {})
        })
        .otherwise(() => {
          setIndeterminate(false)
          setCheckAll(false)
        })
    } else {
      setCheckAll(false)
      setIndeterminate(false)
      setCheckedList([])
      setFormData(
        Object.assign(
          {
            ...defaultPatientItem,
            riskFactor: Object.assign({}, defaultRiskFactor),
          },
          { externalId: formData.externalId },
        ),
      )
    }
  }

  useEffect(() => {
    return () => {
      message.destroy()
    }
  }, [])

  return (
    <div className={style.main}>
      <Button
        className={csn(style.btn, position ? "add-patient-btn" : "")}
        type="primary"
        size="large"
        onClick={() => {
          activateStatusHandler((v) => setOpen(true)).catch(console.error)
        }}
      >
        <UserAddOutlined className={style.icon} />
        患者登记
      </Button>
      <Modal
        className={position ? "add-patient-modal" : ""}
        width={position ? "calc(100vw - 110.5rem)" : "96rem"}
        title={"患者登记"}
        open={open}
        centered={position ? false : true}
        mask={position ? false : true}
        onOk={handleOkDebounced}
        onCancel={handleCancel}
        maskClosable={false}
      >
        {/* 测试his */}
        {/* <Button
          onClick={async () => {
            await patientApiClient.testPatientHis(undefined)
          }}
        >
          test
        </Button> */}
        <div className={"patient-registration"}>
          <div className={csn("list flex a-center wrap")}>
            <div className={csn("item line flex")}>
              <div className={"title"}>ID</div>
              <div className={"detail"}>
                <Input
                  placeholder="请输入ID"
                  className={"input"}
                  value={formData?.externalId || ""}
                  onChange={(e) => {
                    setFormData({ ...formData, externalId: e.target.value })
                  }}
                />
              </div>
              <Button
                className="btn"
                type="primary"
                onClick={onSearchHisDebounced}
              >
                查找
              </Button>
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
                  value={formData.name ? formData.name : ""}
                  onChange={(e) => {
                    formData.name = e.target.value
                    setFormData({ ...formData })
                  }}
                />
              </div>
            </div>
            <div className={csn("item flex")}>
              <div className={csn("title flex a-center rightWidth")}>
                <div className={"name"}>出生日期</div>
                <div className={"tips"}>*</div>
              </div>
              <div className={"detail"}>
                <DatePicker
                  className={"input"}
                  format={["YYYY-MM-DD", "YYYY/MM/DD", "YYYYMMDD"]}
                  disabledDate={disabledDate}
                  value={
                    formData.birthday
                      ? dayjs(formData.birthday.toString())
                      : null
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
                  className={csn(
                    formData.currentHeight > 300 ? "validation-error" : "",
                    "input",
                  )}
                  precision={2}
                  min={0}
                  placeholder="请输入身高 （300cm以下）"
                  value={formData.currentHeight || null}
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
              <div className={csn("title flex a-center rightWidth")}>
                <div className={"name"}>体重</div>
                <div className={"tips"}>*</div>
              </div>
              <div className={"detail"}>
                <InputNumber
                  className={csn(
                    formData.currentWeight > 500 ? "validation-error" : "",
                    "input",
                  )}
                  precision={2}
                  min={0}
                  value={formData.currentWeight || null}
                  placeholder="请输入体重 （500kg以下）"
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
                  defaultValue={"Male"}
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
              <div className={csn("title flex a-center rightWidth")}>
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
                  是否发生脆性骨折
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
                      {v.label}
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
