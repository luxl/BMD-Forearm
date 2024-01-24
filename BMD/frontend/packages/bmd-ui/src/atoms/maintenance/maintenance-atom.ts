import { D } from "@mobily/ts-belt";
import { ActivationStatus } from "@schema/maintenance/maintenance-schema";
import { atom } from "jotai"
import { atomWithStorage } from "jotai/utils";
import { DateTime } from "luxon";

export const ActivationStatusAtom = atom<ActivationStatus>({
  subject: null,
  serialNumber: null,
  state: "Unactivated",
  notBeforeTime: null,
  expirationTime: null,
  advanceFunctionalities: []
})

export const IsAdminAtom = atom(false)

export const ExecuteQaDateAtom = atomWithStorage<DateTime | null>("qa", null)