using DataModel;
using FellowOakDicom;
using FellowOakDicom.Imaging;
using FellowOakDicom.IO.Buffer;
using System.Globalization;
using System.Numerics;

namespace BMD.Dicom
{
    public static class CommonExtension
    {
        public static string ConvertGuidToUuidInteger(this Guid value)
        {
            // ISO/IEC 9834-8, paragraph 6.3 (referenced by DICOM PS 3.5, B.2) defines how
            // to convert a UUID to a single integer value that can be converted back into a UUID.

            // The Guid.ToByteArray Method returns the array in a strange order (see .NET docs),
            // BigInteger expects the input array in little endian order.
            // The last byte controls the sign, add an additional zero to ensure
            // the array is parsed as a positive number.
            var octets = value.ToByteArray();
            var littleEndianOrder = new byte[]
            {
                octets[15], octets[14], octets[13], octets[12], octets[11], octets[10], octets[9], octets[8],
                octets[6], octets[7], octets[4], octets[5], octets[0], octets[1], octets[2], octets[3], 0
            };

            return "2.25." + new BigInteger(littleEndianOrder).ToString(CultureInfo.InvariantCulture);
        }
        private static string FormatToDicomDate(this DateTimeOffset dateTime)
        {
            return dateTime.ToString("yyyyMMdd");
        }
        private static string FormatToDicomTime(this DateTimeOffset dateTime)
        {
            return dateTime.ToString("HHmmss.ffffff");
        }
        public static DicomDataset AddSOP(this DicomDataset dataset)
        {
            return
                dataset
                    .AddOrUpdate(DicomTag.SOPClassUID, DicomUID.SecondaryCaptureImageStorage)
                    .AddOrUpdate(DicomTag.SOPInstanceUID, DicomUIDGenerator.GenerateDerivedFromUUID());
        }

        public static string ToDicomAgeNum(this int val)
        {
            var sval = val.ToString();
            if(sval.Length < 3)
            {
                return sval.PadLeft(3, '0');
            }
            if(sval.Length > 3)
            {
                return sval.Substring(sval.Length - 3,sval.Length);
            }
            return sval;
        }


        public static DicomDataset AddPatientInfo(this DicomDataset dataset, StudySchema.Study study, PatientSchema.Patient patient)
        {
            var yearAge = DateTimeOffset.Now.Year - patient.Birthday.Year;
            var monthAge = DateTimeOffset.Now.Month - patient.Birthday.Month;
            var dayAge = DateTimeOffset.Now.Day - patient.Birthday.Day;

            var d =
                dataset
                .AddOrUpdate(DicomTag.PatientName, patient.Name)
                .AddOrUpdate(DicomTag.PatientID, patient.ExternalId)
                .AddOrUpdate(DicomTag.PatientBirthDate, patient.Birthday.FormatToDicomDate())
                .AddOrUpdate(DicomTag.PatientBirthTime, patient.Birthday.FormatToDicomTime())
                .AddOrUpdate(DicomTag.PatientAge, yearAge != 0 ? $"{yearAge.ToDicomAgeNum()}Y" : monthAge != 0 ? $"{monthAge.ToDicomAgeNum()}M" : $"{dayAge.ToDicomAgeNum()}D")
                .AddOrUpdate(DicomTag.PatientSex, study.PatientSex.ToString().ToUpper().First().ToString())
                .AddOrUpdate(DicomTag.EthnicGroup, patient.Race);
            if (study.PatientHeight is not null)
            {
                d.AddOrUpdate(DicomTag.PatientSize, study.PatientHeight.Value);
            }

            if (study.PatientWeight is not null)
            {
                d.AddOrUpdate(DicomTag.PatientWeight, study.PatientWeight.Value);
            }
            
            return d;
        }

        public static DicomDataset AddStudyInfo(this DicomDataset dataset, StudySchema.Study study, ProcessSchema.Process studyProcess)
        {
            var studyDate = studyProcess.StartTime ?? study.CreatedAt;
            var studyDicomDate = studyDate.FormatToDicomDate();
            var studyDicomTime = studyDate.FormatToDicomTime();

            return
                dataset
                    .AddOrUpdate(DicomTag.StudyDate, studyDicomDate)
                    .AddOrUpdate(DicomTag.StudyTime, studyDicomTime)
                    .AddOrUpdate(DicomTag.AccessionNumber, studyProcess.CreatedAt?.DateTime.ToString("yyyyMMddHHmmss"))
                    //   .AddOrUpdate(DicomTag.ReferringPhysicianName, @operator.Name)
                    //   .AddOrUpdate(DicomTag.StudyDescription, study.Description)
                    .AddOrUpdate(DicomTag.StudyInstanceUID, study.Id.ConvertGuidToUuidInteger());
            //.AddOrUpdate(DicomTag.StudyID, study.Id.ToString());
        }

        public static string GetModality(ScanSchema.Scan _)
        {
            return "OT";
        }

        public static DicomDataset AddSeriesInfo(
            this DicomDataset dataset,
            ProtocolSchema.Protocol protocol,
            ScanSchema.Scan scan,
            int seriesNumber,
            ProcessSchema.Process scanProcess,
            UserSchema.Worker @operator
        )
        {
            return
                dataset
                    .AddOrUpdate(DicomTag.SeriesDate, scanProcess.StartTime?.FormatToDicomDate())
                    .AddOrUpdate(DicomTag.SeriesTime, scanProcess.StartTime?.FormatToDicomTime())
                    .AddOrUpdate(DicomTag.Modality, GetModality(scan))
                    .AddOrUpdate(DicomTag.SeriesDescription, protocol.Description)
                    .AddOrUpdate(DicomTag.OperatorsName, @operator.Name)
                    .AddOrUpdate(DicomTag.ProtocolName, protocol.Name)
                    // .AddOrUpdate(DicomTag.PatientPosition, protocol.PatientPosition)
                    .AddOrUpdate(DicomTag.SeriesInstanceUID, scan.Id.ConvertGuidToUuidInteger())
                    .AddOrUpdate(DicomTag.SeriesNumber, seriesNumber)
                    .AddOrUpdate(DicomTag.PerformedProcedureStepStartDate, scanProcess.StartTime?.FormatToDicomDate())
                    .AddOrUpdate(DicomTag.PerformedProcedureStepStartTime, scanProcess.StartTime?.FormatToDicomTime())
                    //.AddOrUpdate(DicomTag.PerformedProcedureStepID, scanProcess.Id.ConvertGuidToUuidInteger())
                    .AddOrUpdate(DicomTag.PerformedProcedureStepEndDate, scanProcess.EndTime?.FormatToDicomDate())
                    .AddOrUpdate(DicomTag.PerformedProcedureStepEndTime, scanProcess.EndTime?.FormatToDicomTime());
            // TODO: The ExposedArea is unknown
            //.AddOrUpdate(DicomTag.ExposedArea, [0,0]);
        }

        // Series for Other Modality
        public static DicomDataset AddOTSeriesInfo(
            this DicomDataset dataset,
            ProtocolSchema.Protocol protocol,
            string seriesUID,
            int seriesNumber,
            DateTime startTime,
            DateTime endTime,
            UserSchema.Worker @operator
        )
        {
            return
                dataset
                    .AddOrUpdate(DicomTag.SeriesDate, startTime)
                    .AddOrUpdate(DicomTag.SeriesTime, startTime)
                    .AddOrUpdate(DicomTag.Modality, "OT")
                    .AddOrUpdate(DicomTag.SeriesDescription, protocol.Description)
                    .AddOrUpdate(DicomTag.OperatorsName, @operator.Name)
                    .AddOrUpdate(DicomTag.ProtocolName, protocol.Name)
                    // .AddOrUpdate(DicomTag.PatientPosition, protocol.PatientPosition)
                    .AddOrUpdate(DicomTag.SeriesInstanceUID, seriesUID)
                    .AddOrUpdate(DicomTag.SeriesNumber, seriesNumber)
                    .AddOrUpdate(DicomTag.PerformedProcedureStepStartDate, startTime)
                    .AddOrUpdate(DicomTag.PerformedProcedureStepStartTime, startTime)
                    //.AddOrUpdate(DicomTag.PerformedProcedureStepID, scanProcess.Id.ConvertGuidToUuidInteger())
                    .AddOrUpdate(DicomTag.PerformedProcedureStepEndDate, endTime)
                    .AddOrUpdate(DicomTag.PerformedProcedureStepEndTime, endTime);
        }
        // Series for Other Modality
        public static DicomDataset AddOTSeriesInfo(
            this DicomDataset dataset,
            ProtocolSchema.Protocol protocol,
            DicomUID seriesUID,
            int seriesNumber,
            DateTime startTime,
            DateTime endTime,
            UserSchema.Worker @operator
        )
        {
            return
                dataset
                    .AddOrUpdate(DicomTag.SeriesDate, startTime)
                    .AddOrUpdate(DicomTag.SeriesTime, startTime)
                    .AddOrUpdate(DicomTag.Modality, "OT")
                    .AddOrUpdate(DicomTag.SeriesDescription, protocol.Description)
                    .AddOrUpdate(DicomTag.OperatorsName, @operator.Name)
                    .AddOrUpdate(DicomTag.ProtocolName, protocol.Name)
                    // .AddOrUpdate(DicomTag.PatientPosition, protocol.PatientPosition)
                    .AddOrUpdate(DicomTag.SeriesInstanceUID, seriesUID)
                    .AddOrUpdate(DicomTag.SeriesNumber, seriesNumber)
                    .AddOrUpdate(DicomTag.PerformedProcedureStepStartDate, startTime)
                    .AddOrUpdate(DicomTag.PerformedProcedureStepStartTime, startTime)
                    //.AddOrUpdate(DicomTag.PerformedProcedureStepID, scanProcess.Id.ConvertGuidToUuidInteger())
                    .AddOrUpdate(DicomTag.PerformedProcedureStepEndDate, endTime)
                    .AddOrUpdate(DicomTag.PerformedProcedureStepEndTime, endTime);
        }
        public static DicomDataset AddGeneralEquipment(
            this DicomDataset dataset,
            SystemSchema.Info systemInfo,
            SystemSchema.DefaultSetting defaultSetting)
        {
            return
                dataset
                    .AddOrUpdate(DicomTag.Manufacturer, systemInfo.Manufacturer)
                    .AddOrUpdate(DicomTag.InstitutionName, defaultSetting.HospitalName)
                    .AddOrUpdate(DicomTag.ManufacturerModelName, systemInfo.DeviceName)
                    .AddOrUpdate(DicomTag.DeviceSerialNumber, systemInfo.ProductUniqueNumber.ConvertGuidToUuidInteger())
                    .AddOrUpdate(DicomTag.SoftwareVersions, systemInfo.SystemVersion)
                    .AddOrUpdate(DicomTag.ConversionType, "WSD");
        }

        public static DicomDataset AddGeneralImage(
            this DicomDataset dataset,
            ProcessSchema.Process scanProcess,
            bool isOriginal = true,
            bool isPrimary = true,
            string[]? modalitySpecificCharacteristics = null
            )
        {
            return
                dataset
                    .AddOrUpdate(DicomTag.ImageType, new string[] {
                        isOriginal ? "ORIGINAL" : "DERIVED ",
                        isPrimary ? "PRIMARY " : "SECONDARY",
                    }.Concat(modalitySpecificCharacteristics ?? [])
                    .ToArray())
                    .AddOrUpdate(DicomTag.AcquisitionDate, scanProcess.StartTime?.FormatToDicomDate())
                    .AddOrUpdate(DicomTag.AcquisitionTime, scanProcess.StartTime?.FormatToDicomTime())
                    .AddOrUpdate(DicomTag.InstanceNumber, 1);
        }

        private static DicomDataset AddImageDataType(
            this DicomDataset dataset,
            ImageSchema.Image image3D)
        {
            //var endian = image3D.DataType.First();
            var @type = image3D.DataType.Skip(1).First();
            var bit = (ushort)(ushort.Parse(image3D.DataType[2..]) * 8);

            //var syntax = endian == '<' ? DicomTransferSyntax.ExplicitVRLittleEndian : DicomTransferSyntax.ExplicitVRBigEndian;

            return
                dataset
                    .AddOrUpdate(DicomTag.BitsAllocated, bit)
                    .AddOrUpdate(DicomTag.BitsStored, bit)
                    .AddOrUpdate(DicomTag.HighBit, (ushort)(bit - 1))
                    .AddOrUpdate(DicomTag.PixelRepresentation, (ushort)(@type == 'u' ? 0 : 1));
        }

        public static DicomDataset AddImagePixel(
            this DicomDataset dataset,
            ImageSchema.Image image3D,
            ImageSchema.ImageAffine imageAffine,
            ImageSchema.ImageShape imageShape,
            byte[] imageData)
        {
            dataset.AddOrUpdate<ushort>(DicomTag.SamplesPerPixel, 1);
            dataset.AddOrUpdate(DicomTag.PhotometricInterpretation, "MONOCHROME2");
            dataset.AddOrUpdate(DicomTag.Rows, imageShape.Z);
            dataset.AddOrUpdate(DicomTag.Columns, imageShape.X);
            dataset.AddImageDataType(image3D);
            dataset.AddOrUpdate(DicomTag.NumberOfFrames, imageShape.Y);
            DicomPixelData pixelData = DicomPixelData.Create(dataset, true);
            pixelData.AddFrame(new MemoryByteBuffer(imageData));


            //            dataset.AddOrUpdate(DicomTag.PixelData, new MemoryByteBuffer(imageData));

            return
                dataset;
            /*                    //For monochrome (gray scale) and palette color images, the number of planes is 1. For RGB and other three vector color models, the value of this Attribute is 3.
                                .AddOrUpdate(DicomTag.SamplesPerPixel, 1)
                                .AddOrUpdate(DicomTag.PhotometricInterpretation, "MONOCHROME2")
                                .AddOrUpdate(DicomTag.Rows, imageShape.X)
                                .AddOrUpdate(DicomTag.Columns, imageShape.Y)
                                .AddImageDataType(image3D)
                                // .AddOrUpdate(DicomTag.PixelSpacing, pixelSize == null ? null : new float[] { pixelSize.X, pixelSize.Y })
                                .AddOrUpdate(DicomTag.NumberOfFrames, imageShape.Z)

                                .AddOrUpdate(DicomTag.PixelData, new MemoryByteBuffer(imageData));*/
        }

        public static T? NullOr<T>(this object? obj, T t) => obj == null ? default : t;
    }
}
