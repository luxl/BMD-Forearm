import { atom } from "jotai";

export const InspectReconStatusAtom = atom<"default" | "success" | "failed">("default")