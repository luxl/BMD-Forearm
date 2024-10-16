export enum SettingRouteType {
  Corner = "corner-annotation",
  ProtocolTemplate = "protocol-template",
  Diagnostic = "diagnostic-report",
  Dose = "dose-warning",
  Voice = "voice-box",
  ImageWindow = "image-window",
  User = "user-authority",
  Theme = "theme",
  SoftwareUpdate = "software-update",
  SoftwareAuthority = "software-authority",
  Printer = "printer",
}
export enum CornerBottomCTType {
  Position = "position",
  CTValue = "ct value",
  Direction = "bottom direction",
}
export enum CornerBottomPETType {
  Position = "position",
  SUV = "suv",
  Direction = "bottom direction",
}
export enum CornerBottomSPECTType {
  Position = "position",
  Value = "value",
}

export enum CornerLeftType {
  Direction = "left direction",
}
export enum CornerRightType {
  Direction = "right direction",
}
export enum CornerTopType {
  Direction = "top direction",
}
export enum CornerTopRightType {
  InstitutionName = "institution name",
  Equipment = "equipment",
  Manufacturer = "manufacturer",
  SoftwareVersion = "software version",
  Modality = "modality",
  OperatorName = "operator name",
}
export enum CornerTopLeftType {
  PatientName = "patient name",
  PatientId = "patient id",
  PatientBirthday = "patient birthday",
  PatientSex = "patient sex",
  PatientAge = "patient age",
  AcquiaitionDate = "acquisition date",
  AcquisitionTime = "acquisition time",
  PatientPosture = "patient posture",
  MembraneSize = "membrane size",
  MembraneName = "membrane name",
}
export enum CornerBottomLeftCTType {
  Current = "current",
  Voltage = "voltage",
  ExposureTime = "exposure time",
  Thickness = "thickness",
  Increment = "increment",
  Instance = "instance",
}

export enum CornerBottomLeftPETType {
  Drug = "drug",
  Isotope = "isotope",
  SingleAcquisitionTime = "single acquisition time",
  Thickness = "thickness",
  Instance = "instance",
  // WidthLevel = 'width level',
}
export enum CornerNameType {
  TopLeft = "topLeft",
  TopRight = "topRight",
  BottomLeft = "bottomLeft",
  BottomRight = "bottomRight",
}
export type CornerBottomLeftType =
  | CornerBottomLeftCTType[]
  | CornerBottomLeftPETType[]
export enum CornerBottomRightPETType {
  Scale = "scale",
  Shape = "shape",
  WindowWidth = "window width",
  WindowLevel = "window level",
}
export enum CornerBottomRightCTType {
  Scale = "scale",
  Shape = "shape",
  WindowWidth = "window width",
  WindowLevel = "window level",
  FOV = "fov",
}

export type CornerBottomRightType =
  | CornerBottomRightCTType[]
  | CornerBottomRightPETType[]
export interface CornerSelectedSettings {
  topLeft: CornerTopLeftType[]
  topRight: CornerTopRightType[]
  bottomLeft: CornerBottomLeftType
  bottomRight: CornerBottomRightType
}
export const CornerTopLeftAvailableSettings: CornerItem<CornerTopLeftType>[] = [
  { value: CornerTopLeftType.PatientName, span: 24, label: "patient-name" },
  {
    value: CornerTopLeftType.PatientId,
    span: 24,
    label: "patient-external-id",
  },
  {
    value: CornerTopLeftType.PatientAge,
    span: 8,
    label: "patient-age",
  },
  {
    value: CornerTopLeftType.PatientBirthday,
    span: 8,
    label: "patient-birth-date",
  },
  { value: CornerTopLeftType.PatientSex, span: 8, label: "patient-sex" },
  {
    value: CornerTopLeftType.AcquiaitionDate,
    span: 8,
    label: "acquisition-date",
  },
  {
    value: CornerTopLeftType.AcquisitionTime,
    span: 8,
    label: "acquisition-time",
  },
  {
    value: CornerTopLeftType.PatientPosture,
    span: 24,
    label: "patient-posture",
  },
  {
    value: CornerTopLeftType.MembraneSize,
    span: 24,
    label: "membrane-size",
  },
  {
    value: CornerTopLeftType.MembraneName,
    span: 24,
    label: "membrane-name",
  },
]
export const CornerTopRightAvailableSettings: CornerItem<CornerTopRightType>[] =
  [
    {
      value: CornerTopRightType.InstitutionName,
      span: 24,
      label: "institution-name",
    },
    { value: CornerTopRightType.Manufacturer, span: 8, label: "manufacturer" },
    {
      value: CornerTopRightType.Equipment,
      span: 8,
      label: "manufacturer-model-name",
    },
    {
      value: CornerTopRightType.SoftwareVersion,
      span: 24,
      label: "software-version",
    },
    { value: CornerTopRightType.Modality, span: 24, label: "modality" },
    {
      value: CornerTopRightType.OperatorName,
      span: 24,
      label: "operator-name",
    },
  ]

export const CornerBottomLeftCTAvailableSettings: CornerItem<CornerBottomLeftCTType>[] =
  [
    { value: CornerBottomLeftCTType.Voltage, span: 8, label: "voltage" },
    { value: CornerBottomLeftCTType.Current, span: 8, label: "current" },
    {
      value: CornerBottomLeftCTType.ExposureTime,
      span: 24,
      label: "exposure-time",
    },
    {
      value: CornerBottomLeftCTType.Thickness,
      span: 8,
      label: "slice-thickness",
    },
    { value: CornerBottomLeftCTType.Increment, span: 8, label: "increment" },
    {
      value: CornerBottomLeftCTType.Instance,
      span: 24,
      label: "image-instance",
    },
  ]
export const CornerBottomLeftPETAvailableSettings: CornerItem<CornerBottomLeftPETType>[] =
  [
    { value: CornerBottomLeftPETType.Drug, span: 24, label: "drug" },
    { value: CornerBottomLeftPETType.Isotope, span: 24, label: "isotope" },
    {
      value: CornerBottomLeftPETType.SingleAcquisitionTime,
      span: 24,
      label: "single-acquisition-time",
    },
    {
      value: CornerBottomLeftPETType.Thickness,
      span: 8,
      label: "slice-thickness",
    },
    {
      value: CornerBottomLeftPETType.Instance,
      span: 24,
      label: "image-instance",
    },
    // { value: CornerBottomLeftPETType.WidthLevel, span: 24, label: 'Width/Level' },
  ]
export const CornerBottomRightCTAvailableSettings: CornerItem<CornerBottomRightCTType>[] =
  [
    { value: CornerBottomRightCTType.Scale, span: 24, label: "scale" },
    { value: CornerBottomRightCTType.Shape, span: 24, label: "rows-columns" },
    { value: CornerBottomRightCTType.FOV, span: 24, label: "fov" },
    {
      value: CornerBottomRightCTType.WindowWidth,
      span: 24,
      label: "window-width",
    },
    {
      value: CornerBottomRightCTType.WindowLevel,
      span: 24,
      label: "window-level",
    },
  ]

export const CornerBottomRightPETAvailableSettings: CornerItem<CornerBottomRightPETType>[] =
  [
    { value: CornerBottomRightPETType.Scale, span: 24, label: "scale" },
    { value: CornerBottomRightPETType.Shape, span: 24, label: "rows-columns" },
    {
      value: CornerBottomRightPETType.WindowWidth,
      span: 24,
      label: "window-width",
    },
    {
      value: CornerBottomRightPETType.WindowLevel,
      span: 24,
      label: "window-level",
    },
  ]

export const CornerAvailableSettings = {
  topLeft: CornerTopLeftAvailableSettings,
  topRight: CornerTopRightAvailableSettings,
  bottomLeftCT: CornerBottomLeftCTAvailableSettings,
  bottomLeftPET: CornerBottomLeftPETAvailableSettings,
  bottomRightCT: CornerBottomRightCTAvailableSettings,
  bottomRightPET: CornerBottomRightPETAvailableSettings,
}

export interface CornerItem<T> {
  value: T
  span: number
  label: string
}
export function getCornerValues<T>(x: CornerItem<T>[]): T[] {
  return x.map((item) => item.value)
}
export interface CornerAvailableSettingsType {
  topLeft: CornerItem<CornerTopLeftType>[]
  topRight: CornerItem<CornerTopRightType>[]
  bottomLeft: CornerItem<CornerBottomLeftType>[]
  bottomRight: CornerItem<CornerBottomRightType>[]
}

export interface CornerSelectedSettingsType {
  topLeft: CornerTopLeftType[]
  topRight: CornerTopRightType[]
  bottomLeft: (CornerBottomLeftCTType | CornerBottomLeftCTType[])[]
  bottomRight: (CornerBottomRightCTType | CornerBottomRightCTType[])[]
  bottom: (CornerBottomCTType | CornerBottomPETType | CornerBottomSPECTType)[]
  left: CornerLeftType[]
  right: CornerRightType[]
  top: CornerTopType[]
}

export const CornerSettingTemp: CornerSelectedSettingsType = {
  topLeft: [
    CornerTopLeftType.PatientName,
    CornerTopLeftType.PatientId,
    CornerTopLeftType.PatientBirthday,
    CornerTopLeftType.PatientAge,
    CornerTopLeftType.PatientSex,
    CornerTopLeftType.AcquiaitionDate,
    CornerTopLeftType.AcquisitionTime,
    CornerTopLeftType.PatientPosture,
    CornerTopLeftType.MembraneSize,
    CornerTopLeftType.MembraneName,
  ],
  topRight: [
    CornerTopRightType.InstitutionName,
    CornerTopRightType.Equipment,
    CornerTopRightType.SoftwareVersion,
    CornerTopRightType.Manufacturer,
    CornerTopRightType.Modality,
    CornerTopRightType.OperatorName,
  ],
  bottomLeft: [
    CornerBottomLeftCTType.Instance,
    CornerBottomLeftCTType.Thickness,
    // CornerBottomLeftCTType.Increment,

    CornerBottomLeftCTType.ExposureTime,
    [CornerBottomLeftCTType.Current, CornerBottomLeftCTType.Voltage],
  ],
  bottomRight: [
    CornerBottomRightCTType.FOV,
    CornerBottomRightCTType.Scale,
    CornerBottomRightCTType.Shape,
    [CornerBottomRightCTType.WindowLevel, CornerBottomRightCTType.WindowWidth],
  ],
  bottom: [
    CornerBottomCTType.Position,
    CornerBottomCTType.CTValue,
    CornerBottomPETType.SUV,
    CornerBottomCTType.Direction,
    // CornerBottomSPECTType.Position,
    CornerBottomSPECTType.Value,
  ],
  left: [CornerLeftType.Direction],
  right: [CornerRightType.Direction],
  top: [CornerTopType.Direction],
}

export const infoColor = {
  // static: "#FFFFFF",
  static: "#A64F21",
  dynamic: "#A64F21",
  editable: "#007FD4",
  // editable: "#A64F21",
}
export type CornerType =
  | CornerBottomLeftCTType
  | CornerBottomLeftPETType
  | CornerBottomRightCTType
  | CornerBottomRightPETType
  | CornerTopRightType
  | CornerTopLeftType
  | CornerBottomCTType
  | CornerBottomPETType
  | CornerLeftType
  | CornerRightType
  | CornerTopType
  | CornerBottomSPECTType
export const CornerInfoColor: {
  dynamic: CornerType[]
  editable: CornerType[]
} = {
  dynamic: [
    CornerBottomLeftCTType.Instance,
    CornerBottomLeftCTType.Thickness,
    CornerBottomCTType.Position,
  ],
  editable: [
    CornerBottomRightCTType.WindowLevel,
    CornerBottomRightCTType.WindowWidth,
  ],
}

export const getCornerInfoColor = (x: CornerType) => {
  // return infoColor.static;
  if (CornerInfoColor.dynamic.includes(x)) {
    return infoColor.static // TODO:
  }
  if (CornerInfoColor.editable.includes(x)) {
    return infoColor.editable
  }
  return infoColor.static
}
