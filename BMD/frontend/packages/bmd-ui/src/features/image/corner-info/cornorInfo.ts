export function initialCtInfo(): Partial<CornerInfoCT> {
  return {
    equipment: "Rui",
    manufacturer: "Ga",
    softwareVersion: "Rui",
    patientPosture: "HFS",
  }
}
export function initialPetInfo(): Partial<CornerInfoPET> {
  return {
    equipment: "Rui",
    manufacturer: "Ga",
    softwareVersion: "Rui",
    modality: "PET",
    scale: "1.0",
  }
}

export function initialSPECTInfo() {
  return {
    equipment: "Rui",
    manufacturer: "Ga",
    softwareVersion: "Rui",
    modality: "SPECT",
    position: "(0.0,0.0,0.0)",
    patientPosture: "HFS",
    FOV: "500mm",
  }
}
export interface CornerInfoSPECT extends CornerInfo {
  value: string
  windowWidth: string
  windowLevel: string
  FOV: string
}

export interface CornerInfoQa extends CornerInfo {
  current: string
  voltage: string
  exposureTime: string
  membraneSize: string
  membraneName: string
}
export interface CornerInfoCT extends CornerInfo {
  current: string
  voltage: string
  exposureTime: string
  thickness: string
  increment: string
  windowWidth: string
  windowLevel: string
  FOV: string
  CTValue: string
}

export interface CornerInfo {
  institutionName: string
  equipment: string
  manufacturer: string
  softwareVersion: string
  modality: string
  operatorName: string
  patientName: string
  patientId: string
  patientBirthday: string
  patientSex: string
  patientAge: string
  acquisitionDate: string
  acquisitionTime: string
  patientPosture: string
  instance: string
  scale: string
  shape: string
  position: string
}

export interface CornerInfoPET extends CornerInfo {
  drug: string
  isotope: string
  singleAcquisitionTime: string // what different
  thickness: string
  // widthLevel: string;
  windowWidth: string
  windowLevel: string
  SUV: string
}
