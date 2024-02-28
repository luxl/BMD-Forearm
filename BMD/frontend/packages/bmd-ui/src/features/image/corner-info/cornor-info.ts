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

export interface CornerInfoSPECT extends CornerInfo {
  value: string
  windowWidth: string
  windowLevel: string
  FOV: string
}
export function initCornerInfoCT(): Partial<CornerInfoCT> {
  return {
    equipment: "Poke Ball",
    manufacturer: "Chong Ming",
    softwareVersion: "Pokemon",
    patientPosture: "HFS",
    // modality: "CT",
    // scale: "Scale:1.0",
    // institutionName: "Pitech China",
    // operatorName: "Xiao Zhi",
    // patientName: "Pi Ka Qiu",
    // patientId: "000025",
    // patientBirthday: new Date().toLocaleDateString(),
    // patientSex: "M",
    // patientAge: "25",
    // acquisitionDate: new Date().toLocaleDateString(),
    // acquisitionTime: new Date().toLocaleTimeString(),
    // patientPosture: "HFS",
    // instance: "1/200",
    // current: "30mA",
    // voltage: "120kV",
    // exposureTime: "10 minutes",
    // thickness: "1.25 mm",
    // increment: "1.25 mm",
    // shape: "512 * 512",
    // windowWidth: "width: 379",
    // windowLevel: "level: -125",
    // FOV: "500mm",
  }
}
export function initCornerInfoPET(): Partial<CornerInfoPET> {
  return {
    equipment: "Poke Ball",
    manufacturer: "Chong Ming",
    softwareVersion: "Pokemon",
    modality: "PET",
    scale: "1.0",
  }
}

export function initCornerInfoSPECT() {
  return {
    equipment: "Poke Ball",
    manufacturer: "Chong Ming",
    softwareVersion: "Pokemon",
    modality: "SPECT",
    position: "(0.0,0.0,0.0)",
    // value: "Value:0.00",
    patientPosture: "HFS",
    FOV: "500mm",
  }
}
export function infoFromStudy(): Partial<CornerInfo> {
  return {}
}

export function infoFromProtocol(): Partial<CornerInfo> {
  return {}
}

export function infoFromScanCT(): Partial<CornerInfo> {
  return {}
}
export function infoFromScanPET(): Partial<CornerInfo> {
  return {}
}

export function infoFromReconCT(): Partial<CornerInfo> {
  return {}
}
export function infoFromReconPET(): Partial<CornerInfo> {
  return {}
}
