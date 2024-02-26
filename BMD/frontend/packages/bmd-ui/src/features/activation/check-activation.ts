import { ActivationStatus } from "@schema/maintenance/maintenance-schema.ts"
import { maintenanceApiClient } from "@api/maintenance-api.ts"
import { match } from "ts-pattern"

export async function CheckActivation(
  onSuccess: (status: ActivationStatus) => void,
  onFail: (status: ActivationStatus) => void,
  setActivationStatus?: (status: ActivationStatus) => void,
) {
  const s = await maintenanceApiClient.getActivationStatus()
  if (setActivationStatus !== undefined) {
    setActivationStatus(s)
  }
  match(s)
    .with({ state: "Activated" }, (ss) => onSuccess(ss))
    .otherwise((v) => onFail(v))
}
