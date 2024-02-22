import { D } from "@mobily/ts-belt";
import { ProtocolItem } from "@schema/protocol/protocol-schema";
import { OperatorFilter } from "@schema/system/system-operate-schema";
import { Function, FunctionalSettings, ProtocolTemplatesSetting, ReportTemplate, SettingOther, SettingTemplate } from "@schema/system/system-schema";
import { atom } from "jotai";
import { RESET, atomWithReset } from "jotai/utils";
import { z } from "zod";

export const BoneDensityNotContainTZ = [
  "LeftHand",
  "RightHand",
  "LeftOrthopedicKnee",
  "RightOrthopedicKnee",
  "LeftOrthopedicHip",
  "RightOrthopedicHip",
  "LateralSpine"
]

export const RefreshAtom = atom(0)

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

export const FunctionAtom = atomWithReset<Function>(D.makeEmpty())

export const ProtocolTemplateAtom = atomWithReset<ProtocolTemplatesSetting[]>([])

export const AddSettingTemplateAtom = atomWithReset<SettingTemplate>(D.makeEmpty())

export const AddReportTemplateAtom = atomWithReset<ReportTemplate>(D.makeEmpty())

export const SettingOtherAtom = atomWithReset<SettingOther>(D.makeEmpty())

export const QaFunctionsSettings = atomWithReset<FunctionalSettings>(D.makeEmpty())


export const resetScanAtom = atom(null, (get, set) => {
  set(FunctionAtom, RESET)
  set(ProtocolTemplateAtom, RESET)
  set(AddSettingTemplateAtom, RESET)
  set(AddReportTemplateAtom, RESET)

})