import { luxonDate } from "@schema/custom-schema";
import { z } from "zod";

export const PatientInfoSchema = z.object({
  patient_id: z.string().uuid(),
  external_id: z.string().nullable(),
  name: z.string().nullable(),
  birthday: luxonDate,
});

export const OperatorInfoSchema = z.object({
  operator_id: z.string().uuid(),
  name: z.string().nullable(),
});

export const StudyInfoSchema = z.object({
  study_id: z.string().uuid(),
  is_anonymous: z.boolean().nullable(),
  patient_height: z.number(),
  patient_weight: z.number(),
  patient_sex: z.string().nullable(),
  summary: z.string().nullable(),
  description: z.string().nullable(),
});

export const ProtocolsInfoSchema = z.object({
  protocol_id: z.string().uuid(),
  region: z.string().nullable(),
  patient_position: z.string().nullable(),
  summary: z.string().nullable(),
  description: z.string().nullable(),
});

export const ScanInfoSchema = z.object({
  scan_id: z.string().uuid(),
  scan_type_name: z.string(),
  modality: z.string(),
});

export const CtReconProcessInfoSchema = z
  .object({
    process_id: z.string().uuid(),
    process_type_name: z.string().nullable(),
    created_at: luxonDate,
    start_time: luxonDate.nullable(),
    end_time: luxonDate.nullable(),
    updated_at: luxonDate,
    is_succeed: z.boolean().nullable(),
  })
  .nullable();

export const CtReconSchema = z
  .object({
    recon_info: z.object({
      recon_id: z.string().uuid(),
      recon_type_name: z.string().nullable(),
    }),
    recon_ct: z.object({
      recon_id: z.string().uuid(),
      summary: z.string().nullable(),
      description: z.string().nullable(),
      image3d_id: z.string().uuid(),
      is_bone_process: z.boolean(),
      is_metal_process: z.boolean(),
      denoise_parameter: z.number().nullable(),
      filter_kernel_name: z.string().nullable(),
    }),
    recon_ct_process_info: z
      .object({
        process_id: z.string().uuid(),
        recon_id: z.string().uuid(),
        anke_uid: z.string().nullable(),
        state: z.string().nullable(),
        image3d_id: z.string().uuid().nullable(),
        preview_image3d_id: z.string().uuid().nullable(),
      })
      .nullable(),
    process_info: CtReconProcessInfoSchema,
  })
  .nullable();

export const ScanSpectInfoSchema = z
  .object({
    scan_id: z.string().uuid(),
    summary: z.string().nullable(),
    description: z.string().nullable(),
    injection_time: luxonDate.nullable(),
    pharmaceutical_name: z.string().nullable(),
    start_position: z.number(),
    end_position: z.number(),
    injection_dose: z.number(),
    protocol_name: z.string().nullable(),
  })
  .nullable();

export const ScanCtProcessInfoSchema = z
  .object({
    process_id: z.string().uuid(),
    scan_id: z.string().uuid(),
    state: z.string(),
    table_vertical_position: z.number(),
    dose: z.number(),
    result: z.number(),
    exposure_start_time: luxonDate,
    exposure_end_time: luxonDate,
    accumulate_exposure_time: luxonDate,
  })
  .nullable();

export const CtSchema = z
  .object({
    scan: z.object({
      scan_info: z
        .object({
          scan_id: z.string().uuid(),
          summary: z.string().nullable(),
          description: z.string().nullable(),
          scan_range: z.string().nullable(),
          tube_voltage: z.number(),
          tube_current: z.number(),
          start_position: z.number(),
          end_position: z.number(),
          // collimator_width: z.number(),
          // bowtie_filter_size: z.string().nullable(),
          // scout_angle: z.number(),
        })
        .nullable(),
      scan_ct_process_info: ScanCtProcessInfoSchema,
      process_info: CtReconProcessInfoSchema,
      scan_type: z.string().nullable(),
    }),
    recon: z.array(CtReconSchema).nullable(),
  })
  .nullable();

export const PetSchema = z
  .object({
    scan: z.object({
      scan_type: z.string().nullable(),
    }),
    recon: z
      .array(
        z.object({
          recon_type: z.string().nullable(),
        })
      )
      .nullable(),
  })
  .nullable();

export const ReconSchema = z
  .array(
    z.object({
      recon_listmod: z.object({
        recon_id: z.string().uuid(),
        recon_type: z.string().nullable(),
        scan_id: z.string().uuid(),
        listmod_blob_id: z.string().uuid(),
      }),
      recon_image: z.object({
        recon_id: z.string().uuid(),
        image_id: z.string().uuid(),
        image_type: z.string().nullable(),
        scan_type: z.string().nullable(),
      }),
    })
  )
  .nullable();

export const ScanSpectSchema = z
  .object({
    scan: z.object({
      scan_info: ScanSpectInfoSchema,
      scan_spect_process_info: z
        .object({
          process_id: z.string().uuid(),
          scan_id: z.string().uuid(),
          state: z.string().nullable(),
        })
        .nullable(),
      process_info: CtReconProcessInfoSchema,
    }),
    image_processes: z
      .array(
        z.object({
          process_id: z.string().uuid(),
          scan_id: z.string().uuid(),
        })
      )
      .nullable(),
    recon: ReconSchema,
  })
  .nullable();

export const ScansSchema = z.object({
  common_scan_info: ScanInfoSchema,
  ct: CtSchema,
  pet: PetSchema,
  scan_spect: ScanSpectSchema,
});

export type Scans = z.infer<typeof ScansSchema>;

export const ProtocolsSchema = z.array(
  z.object({
    protocol_info: ProtocolsInfoSchema,
    scans: z.array(ScansSchema),
  })
);
export type ProtocolsInfo = z.infer<typeof ProtocolsSchema>;

export const StudyProcessInfoSchema = z.object({
  process_id: z.string().uuid(),
  study_id: z.string().uuid(),
  state: z.string().nullable(),
});

export const ProcessInfoSchema = z.object({
  process_id: z.string().uuid(),
  process_type_name: z.string().nullable(),
  created_at: luxonDate,
  start_time: luxonDate.nullable(),
  end_time: luxonDate.nullable(),
  updated_at: luxonDate,
  is_succeed: z.boolean().nullable(),
});

export const ViewingStudyInfoSchema = z.object({
  patient_info: PatientInfoSchema,
  operator_info: OperatorInfoSchema,
  study_info: StudyInfoSchema,
  study_process_info: StudyProcessInfoSchema,
  process_info: ProcessInfoSchema,
  protocols: ProtocolsSchema,
});
export type ViewingStudyInfo = z.infer<typeof ViewingStudyInfoSchema>;
