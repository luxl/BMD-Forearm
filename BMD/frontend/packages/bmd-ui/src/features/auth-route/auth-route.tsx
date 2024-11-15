import { FC, ReactNode, useEffect, useState } from "react"
import { useLocation, useRoute } from "wouter"
import { match } from "ts-pattern"
import { message } from "antd"

export const AuthRoute: FC<{
  path: string
  authMethod: () => Promise<any>
  children?: ReactNode | ((params: any) => ReactNode)
}> = ({ path, authMethod, children }) => {
  const [, setLocation] = useLocation()
  const [matchRoute, params] = useRoute(path)
  const [hasAuth, setHasAuth] = useState(false)

  useEffect(() => {
    authMethod()
      .then(() => {
        setHasAuth(true)
      })
      .catch(() => {
        setLocation("/login?auth-failed", { replace: false })
      })
    return () => {
      message.destroy()
    }
  }, [authMethod, children, setLocation])

  return (
    <>
      {match(matchRoute)
        .with(true, () => {
          return (
            <>
              {match(hasAuth)
                .with(true, () =>
                  typeof children === "function" ? children(params) : children,
                )
                .otherwise(() => null)}
            </>
          )
        })
        .otherwise(() => {
          return null
        })}
    </>
  )
}
