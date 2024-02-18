import { Button, Result } from "antd"
import { FC } from "react"
import { useLocation } from "wouter"
import { navigate } from "wouter/use-browser-location"

export const Page404: FC<{}> = () => {
  const [location, setLocation] = useLocation()
  return (
    <Result
      status="404"
      title="404"
      subTitle="当前页面不存在"
      extra={
        <Button type="primary" onClick={() => navigate("/", { replace: true })}>
          返回首页
        </Button>
      }
    />
  )
}
