import { QaCurrentPointAtom } from "@atoms/control/forearm-qa-atom"
import { useAtom, useAtomValue } from "jotai"
import { FC } from "react"
import style from "@styles/features/control/acquisition.module.scss"

export const MoveInfo: FC<{}> = () => {
  //   const qaCurrentPotion = useAtomValue(QaCurrentPointAtom)
  const [qaCurrentPotion, setQaCurrentPoint] = useAtom(QaCurrentPointAtom)
  return (
    <>
      <div
        onClick={(e) => {
          setQaCurrentPoint((s) => s)
        }}
        className={style.desc}
      >
        当前点：X {qaCurrentPotion.position[0].toFixed(2)}, Y
        {qaCurrentPotion.position[1].toFixed(2)}
      </div>
      <div className={style.desc}>
        灰度值：
        {!qaCurrentPotion.value || Number.isNaN(qaCurrentPotion.value)
          ? ""
          : qaCurrentPotion.value.toFixed(2)}
        {/* {(Math.random() * 3).toFixed(2)} */}
      </div>
    </>
  )
}
