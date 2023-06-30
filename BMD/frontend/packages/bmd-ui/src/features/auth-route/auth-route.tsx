import {FC, ReactNode, useEffect, useState} from "react";
import {useLocation, useRoute} from "wouter";
import {userApiClient} from "@api/user-api.ts";
import {match} from "ts-pattern";
import {message} from "antd";

export const AuthRoute: FC<{path: string, authMethod: Promise<unknown>, children?: ReactNode}> = ({path, authMethod, children}) => {
  const [location, setLocation] = useLocation()
  const [matchRoute, params] = useRoute(path)

  useEffect(() => {
    console.log("checking...")
    authMethod
      .then(() => {
        console.log("auth ok, redirecting....")
      })
      .catch(() => {
        setLocation("/login")
      })
  })

  return <>
    {
      match(matchRoute)
        .with(true, () => <>
          {children}
        </>)
        .otherwise(() => null)
    }
  </>
}