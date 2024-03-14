import BoneMineralDensityIcon from "@assets/icons/report/bone-mineral-density.svg"
import CommonIcon from "@assets/icons/report/common.svg"
import { ProtocolType, ProtocolTypeZh } from "@atoms/study/protocol-scan-atom"
import style from "@styles/pages/report/report.module.scss"
import { Menu, MenuProps } from "antd"
import Search from "antd/es/input/Search"
import { FC, useEffect, useState } from "react"
import { match } from "ts-pattern"

type MenuItem = Required<MenuProps>["items"][number]

export const ForearmTemplate: FC<{ type: string; protocolNames: string }> = ({
  type,
  protocolNames,
}) => {
  const [selectedKeys, setSelectedKeys] = useState(type)
  const [items, setItems] = useState<MenuItem[]>([])

  useEffect(() => {
    let lists: MenuItem[] = [
      getItem("常用模板", "common-par", <CommonIcon />, [
        getItem(`前臂检查报告`, "common-1"),
        // getItem(`前臂检查报告2`, "common-2"),
      ]),
    ]
    setItems(lists)
    setSelectedKeys("common-1")
  }, [type])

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
        openKeys={["common-par"]}
        selectedKeys={[selectedKeys]}
        onClick={(e) => setSelectedKeys(e.key)}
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
