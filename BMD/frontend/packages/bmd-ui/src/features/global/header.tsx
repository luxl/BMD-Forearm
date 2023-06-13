import { FC } from "react"
import style from "@styles/features/global/header.module.scss"
import csn from "classnames"
import HomeIcon from "@assets/icons/global/home.svg"
import UserIcon from "@assets/icons/global/user.svg"
import { Link } from "wouter"

export const Header: FC<{}> = () => {
  return <div className={csn(style.main, "flex a-center j-between")}>
    <div className={style.home}>
      <Link href="/">
        <HomeIcon />
      </Link>
    </div>
    <div className={style.user}>
      <UserIcon />
    </div>
  </div>
}
