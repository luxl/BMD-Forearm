import { patientApiClient } from "@api/patient-api"
import { protocolApiClient } from "@api/protocol-api"
import { studyApiClient } from "@api/study-api"
import { SelectedPatientStudyAtom } from "@atoms/patient/patient-atom"
import { RefreshImageManagementPageAtom } from "@atoms/patient/patient-filter-atoms"
import {
  IsResetCheckAtom,
  ProtocolTemplateIdMap,
  ProtocolType,
} from "@atoms/study/protocol-scan-atom"
import { OperatorAtom } from "@atoms/user-atom"
import {
  PatientStudyItem,
  RiskFactor,
  RiskFactorItem,
} from "@schema/patient/patient-item-schema"
import style from "@styles/features/management/patient-registration.module.scss"
import {
  Checkbox,
  DatePicker,
  Input,
  InputNumber,
  Modal,
  Radio,
  Select,
  message,
} from "antd"
import { CheckboxChangeEvent } from "antd/lib/checkbox"
import { CheckboxValueType } from "antd/lib/checkbox/Group"
import csn from "classnames"
import dayjs from "dayjs"
import { useAtom, useSetAtom } from "jotai/react"
import { DateTime } from "luxon"
import { FC, useEffect, useState } from "react"
import { match } from "ts-pattern"
import { v4 as uuidv4 } from "uuid"
import { useLocation } from "wouter"
import { risk } from "./patient-registration"

const defaultRiskFactor: RiskFactor = {
  id: "",
  reportDate: null,
  riskFactors: {
    chronicAlcoholism: false,
    currentSmoking: false,
    glucocorticoids: false,
    Kind: "DbRiskFactorsV1",
    parentFracturedHip: false,
    previousFracture: false,
    rheumatoidArthritis: false,
    secondaryOsteoporosis: false,
  },
}
const defaultPatientItem: PatientStudyItem = {
  id: "",
  name: null,
  address: null,
  birthday: null,
  registerTime: null,
  inspectTime: null,
  currentSex: "Male",
  race: "Yellow",
  currentWeight: null,
  currentHeight: null,
  contactPhoneNumber: "",
  externalId: "",
  updateTime: null,
  studies: null,
  currentArmLength: null,
  riskFactor: Object.assign({}, { ...defaultRiskFactor }),
}
// 患者修改
export const PatientChange: FC<{
  id: string
  open: boolean
  type: "edit" | "add-inspect"
  setOpen: (isShow: boolean) => void
  setChangeId: (id: string) => void
}> = ({ id, open, setOpen, setChangeId, type }) => {
  const [location, setLocation] = useLocation()
  const [checkedList, setCheckedList] = useState<CheckboxValueType[]>([])
  const [indeterminate, setIndeterminate] = useState(false) //半选
  const [checkAll, setCheckAll] = useState(false)
  const [formData, setFormData] = useState<PatientStudyItem>(
    Object.assign({}, defaultPatientItem),
  )
  const refresh = useSetAtom(RefreshImageManagementPageAtom)
  const [inspectType, setInspectType] = useState<ProtocolType>("LeftForearm")
  const [isEditPatientInfo, setIsEditPatientInfo] = useState(false)
  const [selectedPatientIds] = useAtom(SelectedPatientStudyAtom)
  const [isResetCheck, setIsResetCheck] = useAtom(IsResetCheckAtom)

  const [operator] = useAtom(OperatorAtom)

  useEffect(() => {
    if (!id) return
    if (!open) return
    const data = async () => {
      return await patientApiClient.getPatient({ params: { id } })
    }
    data()
      .then((data) => {
        setFormData({
          ...data,
        })
        // const list: string[] = []
        // match(data.riskFactor?.lumbarSpineFracture)
        //   .with(true, () => {
        //     setIndeterminate(true)
        //     list.push("lumbarSpineFracture")
        //   })
        //   .otherwise(() => {})
        // match(data.riskFactor?.hipJointFracture)
        //   .with(true, () => {
        //     list.push("hipJointFracture")
        //     setIndeterminate(true)
        //   })
        //   .otherwise(() => {})
        // match(data.riskFactor?.forearmFracture)
        //   .with(true, () => {
        //     list.push("forearmFracture")
        //     setIndeterminate(true)
        //   })
        //   .otherwise(() => {})
        // match([
        //   data.riskFactor?.lumbarSpineFracture,
        //   data.riskFactor?.hipJointFracture,
        //   data.riskFactor?.forearmFracture,
        // ])
        //   .with([true, true, true], () => {
        //     setCheckAll(true)
        //     setIndeterminate(false)
        //   })
        //   .otherwise(() => {
        //     setCheckAll(false)
        //   })
        // setCheckedList(list)
      })
      .catch((err) => {
        console.log(err)
      })
    return () => {
      defaultPatientItem.id = ""
      defaultRiskFactor.id = ""
      setFormData(
        Object.assign(
          {},
          {
            ...defaultPatientItem,
            riskFactor: Object.assign({}, defaultRiskFactor),
          },
        ),
      )
      setCheckAll(false)
      setIndeterminate(false)
      setCheckedList([])
    }
  }, [id, open])

  const onChange = (list: CheckboxValueType[]) => {
    setIsEditPatientInfo(true)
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
    // setIndeterminate(!!list.length && list.length < fragilityFractures.length)
    // setCheckAll(list.length === fragilityFractures.length)
  }

  const onCheckAllChange = (e: CheckboxChangeEvent) => {
    const list: string[] = []
    // if (e.target.checked) {
    //   fragilityFractures.map((v) => {
    //     list.push(v.value)
    //   })
    //   formData.riskFactor!.lumbarSpineFracture = true
    //   formData.riskFactor!.hipJointFracture = true
    //   formData.riskFactor!.forearmFracture = true
    // } else {
    //   formData.riskFactor!.lumbarSpineFracture = false
    //   formData.riskFactor!.hipJointFracture = false
    //   formData.riskFactor!.forearmFracture = false
    // }
    setIsEditPatientInfo(true)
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
      return await patientApiClient.changePatient(formData)
    }
    if (type === "add-inspect") {
      if (isEditPatientInfo) {
        register()
          .then((e) => {
            message.success("修改成功")
            refresh()
          })
          .catch((err) => {
            console.log(err)
            message.error("修改失败")
          })
      }
      createInspect()
    } else {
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
    setIsResetCheck(false)
  }
  const createInspect = () => {
    const studyId = uuidv4()
    const patientId = selectedPatientIds?.patient_id
    const protocolId = ProtocolTemplateIdMap[inspectType]
    if (!operator?.id) return message.info("请选择医师")
    if (!patientId) return message.info("请选择患者")
    const addStudy = async () => {
      return await studyApiClient.addStudyInspect({
        id: studyId,
        operatorId: operator.id,
        patientId,
      })
    }
    addStudy()
      .then(async () => {
        await protocolApiClient
          .bindProtocolAndStudy(undefined, {
            params: { id: studyId, protocolId },
          })
          .then((p) => {
            handleCancel()
            setLocation(
              "/inspect/patient/" +
                patientId +
                "/study/" +
                studyId +
                "/protocol/" +
                p.id,
            )
          })
          .catch((err) => {
            console.log(err.message)
            message.error("绑定失败协议失败，请重试")
          })
      })
      .catch((err) => {
        console.log(err.message)
        message.error("创建检查失败，请重试")
      })
  }

  const handleCancel = () => {
    setOpen(false)
    setChangeId("")
    setIsResetCheck(false)
    defaultPatientItem.id = ""
    defaultRiskFactor.id = ""
    setFormData(
      Object.assign(
        {},
        {
          ...defaultPatientItem,
          riskFactor: Object.assign({}, { ...defaultRiskFactor }),
        },
      ),
    )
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
          <div className={csn("list flex a-center wrap ")}>
            <div className={csn("item flex")}>
              <div
                className={csn(
                  "title flex a-center ",
                  type === "add-inspect" ? "rightWidth" : "",
                )}
              >
                <div className={"name"}>ID</div>
                <div className={"tips"}>*</div>
              </div>
              <div className={"detail"}>
                <Input
                  disabled
                  className={"input"}
                  value={formData.externalId || ""}
                />
              </div>
            </div>
            <div className={csn("item flex")}>
              <div
                className={csn(
                  "title flex a-center ",
                  type === "add-inspect" ? "" : "rightWidth",
                )}
              >
                <div className={"name"}>臂长</div>
                <div className={"tips"}>*</div>
              </div>
              <div className={"detail"}>
                <InputNumber
                  className={"input"}
                  min={5}
                  max={40}
                  placeholder="请输入臂长"
                  value={formData.currentArmLength}
                  onChange={(e) => {
                    setIsEditPatientInfo(true)
                    formData.currentArmLength = e
                    setFormData({ ...formData })
                  }}
                />
              </div>
              <div className={"unit"}>cm</div>
            </div>
            {type === "add-inspect" ? (
              <div className={csn("item flex")}>
                <div className={csn("title flex a-center")}>
                  <div className={"name"}>检查部位</div>
                  <div className={"tips"}>*</div>
                </div>
                <div className={"detail"}>
                  <Select
                    value={inspectType}
                    className={"input"}
                    onChange={(e) => setInspectType(e)}
                    placeholder="请选择检查部位"
                    options={[
                      { value: "LeftForearm", label: "左前臂" },
                      { value: "RightForearm", label: "右前臂" },
                      // { value: "LeftRightForearm", label: "左右前臂" },
                    ]}
                  />
                </div>
              </div>
            ) : (
              ""
            )}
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
                    setIsEditPatientInfo(true)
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
                  value={
                    formData.birthday ? dayjs(formData.birthday as any) : null
                  }
                  onChange={(e) => {
                    if (e) {
                      setIsEditPatientInfo(true)
                      const startDate = dayjs().subtract(100, "year")
                      if ((e && e > dayjs().endOf("day")) || e < startDate) {
                        message.warning({
                          key: "birthday",
                          content: "出生日期异常，请重新输入",
                        })
                        setFormData({ ...formData, birthday: null })
                      } else {
                        formData.birthday = DateTime.fromISO(
                          dayjs(e).format("YYYY-MM-DD"),
                        )
                        setFormData({ ...formData })
                      }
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
                    setIsEditPatientInfo(true)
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
                  className={"input"}
                  value={formData.currentWeight}
                  min={0}
                  placeholder="请输入身高"
                  onChange={(e) => {
                    setIsEditPatientInfo(true)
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
                    setIsEditPatientInfo(true)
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
                    setIsEditPatientInfo(true)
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
              {/* <div className={"item"}>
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
              </div> */}
              {risk.map((v, k) => {
                return (
                  <div className={"item"} key={k}>
                    <Checkbox
                      checked={
                        formData.riskFactor?.riskFactors
                          ? (formData.riskFactor.riskFactors[
                              v.value
                            ] as boolean)
                          : false
                      }
                      onChange={(e) => {
                        setIsEditPatientInfo(true)
                        if (e.target.checked) {
                          if (formData.riskFactor?.riskFactors) {
                            formData.riskFactor.riskFactors[v.value] = true
                          }
                        } else {
                          if (formData.riskFactor?.riskFactors) {
                            formData.riskFactor.riskFactors[v.value] = false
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
// const fragilityFractures: { value: RiskFactorItem; label: string }[] = [
//   {
//     value: "lumbarSpineFracture",
//     label: "腰椎",
//   },
//   {
//     value: "hipJointFracture",
//     label: "髋关节",
//   },
//   {
//     value: "forearmFracture",
//     label: "前臂",
//   },
// ]
