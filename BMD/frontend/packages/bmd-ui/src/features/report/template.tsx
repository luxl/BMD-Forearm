import { FC, useState } from "react";
import style from "@styles/pages/report/report.module.scss"
import csn from "classnames"
import Search from "antd/es/input/Search";
import { Menu, MenuProps } from "antd";
import CommonIcon from "@assets/icons/report/common.svg"
import BoneMineralDensityIcon from "@assets/icons/report/bone-mineral-density.svg"

type MenuItem = Required<MenuProps>['items'][number];

export const Template: FC<{}> = () => {
  const [openKeys, setOpenKeys] = useState('common1');
  const items: MenuItem[] = [
    getItem('常用模板', 'common', <CommonIcon />, [
      getItem('股骨骨密度检查报告', 'common1'),
      getItem('脊柱骨密度检查报告', 'common2'),
    ]),

    getItem('股骨骨密度检查报告', 'femur', <BoneMineralDensityIcon />, [
      getItem('股骨骨密度检查报告', 'femur1'),
      getItem('脊柱骨密度检查报告', 'femur2'),
    ]),

    getItem('脊柱骨密度检查报告', 'spinal-bone', <BoneMineralDensityIcon />, [
      getItem('股骨骨密度检查报告', 'spinal-bone1'),
      getItem('脊柱骨密度检查报告', 'spinal-bone2'),
    ]),
  ]

  return <div className={style.template}>
    <div className={style.search}>
      <Search className={style.input} placeholder="搜索" allowClear size="large"
        onSearch={e => console.log(e)} />
    </div>
    <Menu
      defaultOpenKeys={["common"]}
      selectedKeys={[openKeys]}
      onClick={e => setOpenKeys(e.key)}
      mode="inline"
      items={items}
    />
  </div>
}

function getItem(
  label: React.ReactNode,
  key?: React.Key | null,
  icon?: React.ReactNode,
  children?: MenuItem[],
  type?: 'group',
): MenuItem {
  return {
    key,
    icon,
    children,
    label,
    type,
  } as MenuItem;
}