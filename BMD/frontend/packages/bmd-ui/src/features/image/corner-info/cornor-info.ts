import { S$, schema$, string$ } from "@chongming/schemable";

// TODO:
const CornerInfoSchema = S$.struct({
  institutionName: S$.string,
  equipment: S$.string,
  manufacturer: S$.string,
  softwareVersion: S$.string,
  modality: S$.string,
  operatorName: S$.string,
  patientName: S$.string,
  patientId: S$.uuid,
  patientBirthday: S$.birthday,
  patientSex: S$.string,
  patientAge: S$.age,
  acquisitionDate: S$.datetime,
  acquisitionTime: S$.datetime,
  patientPosture: S$.string,
  instance: S$.integer,
  scale: S$.natural,
  shape: S$.struct({ x: S$.integer, y: S$.integer, z: S$.integer }),
  position: S$.string,
});

type CornerInfo2 = schema$.TypeOf<typeof CornerInfoSchema>;

const CornerInfoCTSchema = S$.struct({
  current: S$.number,
  voltage: S$.string,
  exposureTime: S$.datetime,
  thickness: S$.number,
  increment: S$.number,
  windowWidth: S$.number,
  windowLevel: S$.number,
  FOV: S$.number,
  CTValue: S$.number,
});
export interface CornerInfoCT2 extends CornerInfo2 {
  current: number;
  voltage: number;
  exposureTime: Date;
  thickness: number;
  increment: number;
  windowWidth: number;
  windowLevel: number;
  FOV: number;
  CTValue: number;
}

export interface CornerInfoPET2 extends CornerInfo2 {
  drug: string;
  isotope: string;
  singleAcquisitionTime: Date; // what different
  thickness: number;
  // widthLevel: string;
  windowWidth: number;
  windowLevel: number;
  SUV: number;
}

export interface CornerInfo {
  institutionName: string;
  equipment: string;
  manufacturer: string;
  softwareVersion: string;
  modality: string;
  operatorName: string;
  patientName: string;
  patientId: string;
  patientBirthday: string;
  patientSex: string;
  patientAge: string;
  acquisitionDate: string;
  acquisitionTime: string;
  patientPosture: string;
  instance: string;
  scale: string;
  shape: string;
  position: string;
}

export interface CornerInfoCT extends CornerInfo {
  current: string;
  voltage: string;
  exposureTime: string;
  thickness: string;
  increment: string;
  windowWidth: string;
  windowLevel: string;
  FOV: string;
  CTValue: string;
}

export interface CornerInfoPET extends CornerInfo {
  drug: string;
  isotope: string;
  singleAcquisitionTime: string; // what different
  thickness: string;
  // widthLevel: string;
  windowWidth: string;
  windowLevel: string;
  SUV: string;
}

export interface CornerInfoSPECT extends CornerInfo {
  value: string;
  windowWidth: string;
  windowLevel: string;
  FOV: string;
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
  };
}
export function initCornerInfoPET(): Partial<CornerInfoPET> {
  return {
    equipment: "Poke Ball",
    manufacturer: "Chong Ming",
    softwareVersion: "Pokemon",
    modality: "PET",
    scale: "1.0",
  };
}

export function initCornerInfoSPECT() {
  return {
    equipment: "Poke Ball",
    manufacturer: "Chong Ming",
    softwareVersion: "Pokemon",
    modality: "SPECT",
    position: "(0.0,0.0,0.0)",
    value: "Value:0.00",
    patientPosture: "HFS",
    FOV: "500mm",
  };
}
export function infoFromStudy(): Partial<CornerInfo> {
  return {};
}

export function infoFromProtocol(): Partial<CornerInfo> {
  return {};
}

export function infoFromScanCT(): Partial<CornerInfo> {
  return {};
}
export function infoFromScanPET(): Partial<CornerInfo> {
  return {};
}

export function infoFromReconCT(): Partial<CornerInfo> {
  return {};
}
export function infoFromReconPET(): Partial<CornerInfo> {
  return {};
}
