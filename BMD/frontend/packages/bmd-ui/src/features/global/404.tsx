import { Button, Result } from "antd"
import { FC } from "react"
import { useLocation } from "wouter"

export const Page404: FC<{}> = () => {
  const [location, setLocation] = useLocation()
  return (
    <Result
      status="404"
      title="404"
      subTitle="当前页面不存在"
      extra={
        <Button type="primary" onClick={() => setLocation("")}>
          返回首页
        </Button>
      }
    />
  )
}
