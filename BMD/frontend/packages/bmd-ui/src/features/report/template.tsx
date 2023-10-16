import { FC, useState } from "react"
import style from "@styles/pages/report/report.module.scss"
import csn from "classnames"
import Search from "antd/es/input/Search"
import { Menu, MenuProps } from "antd"
import CommonIcon from "@assets/icons/report/common.svg"
import BoneMineralDensityIcon from "@assets/icons/report/bone-mineral-density.svg"

type MenuItem = Required<MenuProps>["items"][number]

export const Template: FC<{ type: string }> = ({ type }) => {
  const [openKeys, setOpenKeys] = useState("common1")
  const items: MenuItem[] = [
    getItem("常用模板", "common", <CommonIcon />, [
      getItem("（正位脊柱 + 左侧股骨）骨密度检查报告", "OrthostaticSpine"),
      getItem("（左侧股骨 + 左侧股骨）骨密度检查报告", "BiFemur"),
    ]),
    getItem(
      "正位脊柱骨密度检查报告",
      "OrthostaticSpine-par",
      <BoneMineralDensityIcon />,
      [getItem("正位脊柱骨密度检查报告", "OrthostaticSpine")],
    ),
    getItem(
      "侧位脊柱骨密度检查报告",
      "LateralSpine-par",
      <BoneMineralDensityIcon />,
      [getItem("侧位脊柱骨密度检查报告", "LateralSpine")],
    ),
    getItem(
      "左侧股骨骨密度检查报告",
      "LeftFemur-par",
      <BoneMineralDensityIcon />,
      [getItem("左侧股骨骨密度检查报告", "LeftFemur")],
    ),
    getItem(
      "右侧股骨骨密度检查报告",
      "RightFemur-par",
      <BoneMineralDensityIcon />,
      [getItem("右侧股骨骨密度检查报告", "RightFemur")],
    ),
    getItem("前臂骨密度检查报告", "Forearm-par", <BoneMineralDensityIcon />, [
      getItem("前臂骨密度检查报告", "Forearm"),
    ]),
    getItem("全身骨密度检查报告", "FullBody-par", <BoneMineralDensityIcon />, [
      getItem("全身骨密度检查报告", "FullBody"),
    ]),
    getItem("手臂骨密度检查报告", "Hand-par", <BoneMineralDensityIcon />, [
      getItem("手臂骨密度检查报告", "Hand"),
    ]),
    getItem(
      "矫形髋骨密度检查报告",
      "OrthopedicHip-par",
      <BoneMineralDensityIcon />,
      [getItem("矫形髋骨密度检查报告", "OrthopedicHip")],
    ),
    getItem(
      "矫形膝骨密度检查报告",
      "OrthopedicKnee-par",
      <BoneMineralDensityIcon />,
      [getItem("矫形膝骨密度检查报告", "OrthopedicKnee")],
    ),
    getItem(
      "非典型股骨骨密度检查报告",
      "AtypicalFemurFracture-par",
      <BoneMineralDensityIcon />,
      [getItem("非典型股骨骨密度检查报告", "AtypicalFemurFracture")],
    ),
    getItem("儿童骨密度检查报告", "Kid-par", <BoneMineralDensityIcon />, [
      getItem("儿童骨密度检查报告", "Kid"),
    ]),
    getItem(
      "小动物骨密度检查报告",
      "SmallAnimal-par",
      <BoneMineralDensityIcon />,
      [getItem("小动物骨密度检查报告", "SmallAnimal")],
    ),
  ]

  return (
    <div className={style.template}>
      <div className={style.search}>
        <Search
          className={style.input}
          placeholder="搜索"
          allowClear
          size="large"
          onSearch={(e) => console.log(e)}
        />
      </div>
      <Menu
        defaultOpenKeys={["common"]}
        selectedKeys={[openKeys]}
        onClick={(e) => setOpenKeys(e.key)}
        mode="inline"
        items={items}
      />
    </div>
  )
}

function getItem(
  label: React.ReactNode,
  key?: React.Key | null,
  icon?: React.ReactNode,
  children?: MenuItem[],
  type?: "group",
): MenuItem {
  return {
    key,
    icon,
    children,
    label,
    type,
  } as MenuItem
}
