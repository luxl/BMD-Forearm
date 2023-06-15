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

const plainOptions = ['Apple', 'Pear', 'Orange'];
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
    setIndeterminate(!!list.length && list.length < plainOptions.length);
    setCheckAll(list.length === plainOptions.length);
  };

  const onCheckAllChange = (e: CheckboxChangeEvent) => {
    setCheckedList(e.target.checked ? plainOptions : []);
    setIndeterminate(false);
    setCheckAll(e.target.checked);
  };
  return <div className={style.main}>
    <Button className={style.btn} type="primary" size="large" onClick={() => setOpen(true)}><UserAddOutlined />患者登记</Button>
    <Modal
      title={"患者登记"}
      open={open}
      onOk={handleOk}
      onCancel={handleCancel}
    >
      <div className={style.modal}>
        <div className={csn(style.list, "flex a-center wrap")}>
          <div className={csn(style.item, style.line, "flex")}>
            <div className={style.title}>PID</div>
            <div className={style.detail}>
              <Input className={style.input} placeholder="请输入pid" />
            </div>
          </div>
          <div className={csn(style.item, "flex")}>
            <div className={csn(style.title, "flex a-center")}>
              <div className={style.name}>姓名</div>
              <div className={style.tips}>*</div></div>
            <div className={style.detail}>
              <Input className={style.input} placeholder="请输入姓名" />
            </div>
          </div>
          <div className={csn(style.item, "flex")}>
            <div className={csn(style.title, "flex a-center")}>
              <div className={style.name}>日期</div>
              <div className={style.tips}>*</div></div>
            <div className={style.detail}>
              <DatePicker className={style.date} />
            </div>
          </div>
          <div className={csn(style.item, "flex")}>
            <div className={csn(style.title, "flex a-center")}>
              <div className={style.name}>身高</div>
              <div className={style.tips}>*</div></div>
            <div className={style.detail}>
              <InputNumber className={style.input} placeholder="请输入身高" />
            </div>
            <div className={style.unit}>cm</div>
          </div>
          <div className={csn(style.item, "flex")}>
            <div className={csn(style.title, "flex a-center")}>
              <div className={style.name}>体重</div>
              <div className={style.tips}>*</div></div>
            <div className={style.detail}>
              <InputNumber className={style.input} placeholder="请输入身高" />
            </div>
            <div className={style.unit}>kg</div>
          </div>
          <div className={csn(style.item, "flex")}>
            <div className={csn(style.title, "flex a-center")}>
              <div className={style.name}>性别</div>
              <div className={style.tips}>*</div></div>
            <div className={style.detail}>
              <Radio.Group >
                <Radio value={1}>A</Radio>
                <Radio value={2}>B</Radio>
                <Radio value={3}>C</Radio>
                <Radio value={4}>D</Radio>
              </Radio.Group>
            </div>
          </div>
          <div className={csn(style.item, "flex")}>
            <div className={csn(style.title, "flex a-center")}>
              <div className={style.name}>族裔</div>
              <div className={style.tips}>*</div></div>
            <div className={style.detail}>
              <Radio.Group >
                <Radio value={1}>A</Radio>
                <Radio value={2}>B</Radio>
                <Radio value={3}>C</Radio>
                <Radio value={4}>D</Radio>
              </Radio.Group>
            </div>
          </div>
        </div>
        <div className={style.risk}>
          <div className={style.title}>风险因素（多选项）</div>
          <div className={csn(style.riskList, "flex wrap")}>
            <div className={style.item}>
              <Checkbox indeterminate={indeterminate} onChange={onCheckAllChange} checked={checkAll} > 是否发生脆性骨折 </Checkbox>
              <div className={csn(style.group, "flex a-center")}>
                <div className={style.title}>脆性骨折发生部位</div>
                <CheckboxGroup options={plainOptions} value={checkedList} onChange={onChange} />
              </div>
            </div>
            <div className={style.item}>
              <Checkbox> 长期酗酒 </Checkbox>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  </div>
}