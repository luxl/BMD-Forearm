import { FC, useState } from "react";
import style from "@styles/features/management/patient-registration.module.scss"
import csn from "classnames"
import {
  UserAddOutlined,
} from '@ant-design/icons';
import { Button, Checkbox, DatePicker, Input, InputNumber, Modal, Radio } from "antd";
import { CheckboxValueType } from "antd/lib/checkbox/Group";
import { CheckboxChangeEvent } from "antd/lib/checkbox";

const CheckboxGroup = Checkbox.Group;

export const PatientRegistration: FC<{}> = () => {
  const [open, setOpen] = useState(false);
  const [checkedList, setCheckedList] = useState<CheckboxValueType[]>([])
  const [indeterminate, setIndeterminate] = useState(false) //半选
  const [checkAll, setCheckAll] = useState(false)

  const handleOk = (e: React.MouseEvent<HTMLElement>) => {
    setOpen(false);
  };

  const handleCancel = (e: React.MouseEvent<HTMLElement>) => {
    setOpen(false);
  };
  const onChange = (list: CheckboxValueType[]) => {
    setCheckedList(list);
    setIndeterminate(!!list.length && list.length < fragilityFractures.length);
    setCheckAll(list.length === fragilityFractures.length);
  };

  const onCheckAllChange = (e: CheckboxChangeEvent) => {
    const list: string[] = []
    if (e.target.checked) {
      fragilityFractures.map(v => {
        list.push(v.value)
      })
    }
    setCheckedList(list);
    setIndeterminate(false);
    setCheckAll(e.target.checked);
  };
  return <div className={style.main}>
    <Button className={style.btn} type="primary" size="large" onClick={() => setOpen(true)}><UserAddOutlined />患者登记</Button>
    <Modal
      width={"96rem"}
      title={"患者登记"}
      open={open}
      centered
      onOk={handleOk}
      onCancel={handleCancel}
    >
      <div className={"patient-registration"}>
        <div className={csn("list flex a-center wrap")}>
          <div className={csn("item line flex")}>
            <div className={"title"}>PID</div>
            <div className={"detail"}>
              <Input disabled className={"input"} value={"20230625652"} />
            </div>
          </div>
          <div className={csn("item flex")}>
            <div className={csn("title flex a-center")}>
              <div className={"name"}>姓名</div>
              <div className={"tips"}>*</div></div>
            <div className={"detail"}>
              <Input className={"input"} placeholder="请输入姓名" />
            </div>
          </div>
          <div className={csn("item flex")}>
            <div className={csn("title flex a-center")}>
              <div className={"name"}>日期</div>
              <div className={"tips"}>*</div>
            </div>
            <div className={"detail"}>
              <DatePicker className={"input"} />
            </div>
          </div>
          <div className={csn("item flex")}>
            <div className={csn("title flex a-center")}>
              <div className={"name"}>身高</div>
              <div className={"tips"}>*</div></div>
            <div className={"detail"}>
              <InputNumber className={"input"} placeholder="请输入身高" />
            </div>
            <div className={"unit"}>cm</div>
          </div>
          <div className={csn("item flex")}>
            <div className={csn("title flex a-center")}>
              <div className={"name"}>体重</div>
              <div className={"tips"}>*</div></div>
            <div className={"detail"}>
              <InputNumber className={"input"} placeholder="请输入身高" />
            </div>
            <div className={"unit"}>kg</div>
          </div>
          <div className={csn("item radio flex")}>
            <div className={csn("title flex a-center")}>
              <div className={"name"}>性别</div>
              <div className={"tips"}>*</div></div>
            <div className={"detail"}>
              <Radio.Group >
                <Radio value={"male"}>男</Radio>
                <Radio value={"female"}>女</Radio>
                <Radio value={"other"}>其他</Radio>
              </Radio.Group>
            </div>
          </div>
          <div className={csn("item radio flex")}>
            <div className={csn("title flex a-center")}>
              <div className={"name"}>族裔</div>
              <div className={"tips"}>*</div></div>
            <div className={"detail"}>
              <Radio.Group >
                <Radio value={"asia"}>黄种人</Radio>
                <Radio value={"europe"}>白种人</Radio>
                <Radio value={"africa"}>黑种人</Radio>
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
              > 是否发生脆性骨折 </Checkbox>
              <div className={csn("group flex a-center")}>
                <div className={"title"}>脆性骨折发生部位</div>
                <CheckboxGroup options={fragilityFractures} value={checkedList} onChange={onChange} />
              </div>
            </div>
            {risk.map((v, k) => {
              return <div className={"item"} key={k}>
                <Checkbox> {v.label} </Checkbox>
              </div>
            })}
          </div>
        </div>
      </div>
    </Modal>
  </div>
}
const fragilityFractures: { value: string, label: string }[] = [
  {
    value: "lumbar-vertebra",
    label: "腰椎"
  },
  {
    value: "hip-joint",
    label: "髋关节"
  },
  {
    value: "forearm",
    label: "前臂"
  },
]
const risk: { value: string, label: string }[] = [
  {
    value: "smoking",
    label: "超量吸烟（超过20支/天）"
  },
  {
    value: "drank",
    label: "长期酗酒"
  },
  {
    value: "carbonated-beverages",
    label: "经常喝碳酸饮料"
  },
  {
    value: "stay-to-late",
    label: "经常熬夜"
  },
  {
    value: "menopause",
    label: "绝经期女性"
  },
  {
    value: "exercise",
    label: "经常锻炼身体"
  },
  {
    value: "cafe",
    label: "长期大量摄入咖啡"
  },
  {
    value: "hormonal-drugs",
    label: "使用激素类药物"
  },
]