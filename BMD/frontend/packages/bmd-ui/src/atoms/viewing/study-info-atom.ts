import { O, pipe, A, F } from "@mobily/ts-belt";
import { atom } from "jotai";
import { match } from "ts-pattern";
import { ViewingStudyInfo } from "./study-info-schema";
import { Modality } from "@features/image/utils";

export const ViewingStudyInfoAtom = atom<ViewingStudyInfo | null>(null);
export type ImageStruct = {
  imageId: string | null;
  summary: string | null;
};
export type SingleScanStruct = {
  scanId: string;
  summary: string | null | undefined;
  scanType: string;
  modality: Modality;
  images: ImageStruct[];
};

export type SingleProtocolStruct = {
  protocolId: string;
  summary: string | null;
  scans: SingleScanStruct[];
};

export type StudyImageDataStruct = {
  protocols: SingleProtocolStruct[];
};

export const StudyImageDataStructAtom = atom((get) => {
  const xx = get(ViewingStudyInfoAtom);
  const x = pipe(
    get(ViewingStudyInfoAtom),
    O.fromNullable,
    O.map((s) => {
      const protocols = s.protocols;
      const n = pipe(
        protocols,
        A.map((p) => {
          const scans = p.scans.map((ss) => {
            // ct
            const imagesCt = match(ss.ct && ss.ct.recon !== null)
              .with(true, () => {
                return pipe(
                  ss.ct?.recon,
                  O.fromNullable,
                  O.map((a) =>
                    a.filter((l) => l?.recon_ct_process_info !== null)
                  ),
                  O.map((a) =>
                    a.map((l) => {
                      return {
                        imageId: l?.recon_ct_process_info?.image3d_id,
                        summary: l?.recon_ct.summary,
                      };
                    })
                  ),
                  O.toNullable
                );
              })
              .otherwise(() => {
                return [];
              });
            // spect
            const imagesSpet = match(
              ss.scan_spect !== null &&
                ss.scan_spect.recon !== null &&
                ss.scan_spect.recon.length > 0
            )
              .with(true, () => {
                return pipe(
                  ss.scan_spect?.recon,
                  O.fromNullable,
                  O.map((a) =>
                    a.map((l) => {
                      return {
                        imageId: l.recon_image.image_id,
                        summary: match(l.recon_image.image_type)
                          .with("FullDose", () => "满针")
                          .with("PerfusionDose", () => "灌注相")
                          .with("FunctionalDose", () => "功能相")
                          .with("EmptyDose", () => "空针")
                          .otherwise(() => ""),
                      };
                    })
                  ),
                  O.toNullable
                );
              })
              .otherwise(() => {
                return [];
              });
            // pet
            const imagesPet: ImageStruct[] = [];
            const images = imagesCt?.concat(
              imagesPet,
              imagesSpet ? imagesSpet : []
            );
            return {
              scanId: ss.common_scan_info.scan_id,
              summary: [
                ss.ct?.scan?.scan_info?.summary,
                ss.scan_spect?.scan?.scan_info?.summary,
              ].find((x) => typeof x === "string"),
              images: images,
              modality: ss.ct
                ? "ct"
                : ss.pet
                ? "pet"
                : ss.scan_spect
                ? "spect"
                : "unknown",
              scanType:
                ss.ct?.scan.scan_type ||
                ss.scan_spect?.scan.process_info?.process_type_name ||
                ss.pet?.scan.scan_type,
            } as SingleScanStruct;
          });
          return {
            protocolId: p.protocol_info.protocol_id,
            summary: p.protocol_info.summary,
            scans: pipe(
              scans,
              A.filter((s) => s.images.length > 0)
            ),
          } as SingleProtocolStruct;
        })
      );
      return n;
    })
  );
  return pipe(
    x,
    O.map((s) => s.filter((a) => a.scans.length > 0)),
    O.map((t) => ({ protocols: t }))
  );
});
