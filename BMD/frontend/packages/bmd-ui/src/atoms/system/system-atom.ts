import { OperatorFilter } from "@schema/system/system-operate-schema";
import { atom } from "jotai";
import { RESET, atomWithReset } from "jotai/utils";

export function emptyFilter(): OperatorFilter {
  return {
    workId: null,
    name: null,
    current_page: 1,
    page_size: 10,
    order: null
  }
}
export const OperatorFilterAtom = atom<OperatorFilter>(
  emptyFilter()
)
