import {FC, ReactNode, useEffect, useState} from "react";
import {useLocation, useRoute} from "wouter";
import {userApiClient} from "@api/user-api.ts";
import {match} from "ts-pattern";
import {message} from "antd";

export const AuthRoute: FC<{path: string, authMethod: () => Promise<any>, children?: ReactNode | ((params: any) => ReactNode) }> = ({path, authMethod, children}) => {
  const [location, setLocation] = useLocation()
  const [matchRoute, params] = useRoute(path)
  const [nodes, setNodes] = useState<typeof children>(null)

  // useEffect(() => {
  //   setLocation(path)
  // }, [])

  useEffect(() => {
    console.log("auth checking...")
    authMethod()
      .then(s => {
        setNodes(children)
        console.log("auth ok")
      })
      .catch(() => {
        console.log("auth check failed..., redirect to login page")
        setLocation("/login", {replace: false})
      })
  }, [authMethod, children, setLocation])

  return <>
    {
      match(matchRoute)
        .with(true, () => <>
          {
            typeof nodes === "function" ? nodes(params) : nodes
          }
        </>)
        .otherwise(() => null)
    }
  </>
}