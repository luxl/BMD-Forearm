import { BrowseOperation } from "@features/image-viewer/utils/browse-operation";
import { atom } from "jotai/vanilla";

export const BrowseOperationAtom = atom<BrowseOperation>(
  BrowseOperation.browse
);
