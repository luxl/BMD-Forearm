using DataModel;
using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202309081641)]
    public class _202309081641AddProtocolTemplates : Migration
    {
        private readonly ProtocolScans[] protocolTemplateList = {
            new ()
            {
                Protocol = new ()
                {
                    Id = Guid.Parse("e22efe2d-e259-4c29-8997-16a6658ac2cb"),
                    Name = "左侧股骨+正位脊柱",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id =  Guid.Parse("4004029f-691c-4f00-b124-256de4d1b207"),
                            Name = "左侧股骨",
                            ScanType = DataModel.Types.Scan.ScanType.LeftFemur.ToString(),
                            ScanLengthMm = 158,
                            ScanWidthMm = 120,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new []
                        {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("64190eaa-24fe-42ee-9653-cafa6c15054f"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("17cd6f92-01f5-4d7e-8cf7-d2d300b1696e"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("640deb39-43a3-44ce-bc9d-2697a6591ad4"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 25,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                        }
                    },
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("9ba0c689-e67f-4795-aca8-86051fb8725f"),
                            Name = "正位脊柱",
                            ScanType = DataModel.Types.Scan.ScanType.OrthostaticSpine.ToString(),
                            ScanLengthMm = 158,
                            ScanWidthMm = 120,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new []
                        {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("75fd5e76-5bd2-41c1-aefe-423f08f3c419"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("3e8d538d-975e-4808-9436-7d2057ab0bab"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("de256e4a-39e7-4381-a5e6-67486a0ee3d2"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("b2263322-0177-44d4-951e-6607d30b96ba"),
                    Name = "全身体成分析",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("fbd1b459-7eb0-40c2-99ce-bfca6e02b0fb"),
                            Name = "全身",
                            ScanType = DataModel.Types.Scan.ScanType.FullBody.ToString(),
                            ScanLengthMm = 1968,
                            ScanWidthMm = 660,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("453d6615-eaf5-4627-9321-63869678ec98"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 150,
                                TubeCurrentMa = 0.3,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("9fee5726-ffd6-4956-b5dc-54c04d255a4d"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 150,
                                TubeCurrentMa = 0.3,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("94ab43aa-bace-462c-a903-2c5e944ddc72"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 150,
                                TubeCurrentMa = 0.3,
                                TubeVoltageKv = 80,
                            },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("d06f12c9-8a78-400b-b1e4-846cc00542a3"),
                    Name = "手",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("b9a8a3eb-3273-46ac-a5d9-97e6333e6e5c"),
                            Name = "手",
                            ScanType = DataModel.Types.Scan.ScanType.Hand.ToString(),
                            ScanLengthMm = 253,
                            ScanWidthMm = 180,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("48e66ec6-5bb9-4853-8ae5-d54bfea1388c"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.3,
                                TubeVoltageKv = 80,
                            }
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("cf960f5f-c2ee-43d6-9b26-16ab9fff379b"),
                    Name = "右侧股骨",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("c4d98ad5-9336-4d4d-9566-e13c4e9f179b"),
                            Name = "右侧股骨",
                            ScanType = DataModel.Types.Scan.ScanType.RightFemur.ToString(),
                            ScanLengthMm = 158,
                            ScanWidthMm = 120,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("e76bcdc4-9666-4c23-9179-d30f66598a0e"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("e4ff52d5-9e7d-4c4d-b7f9-4a4ab9517bc1"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("4a569bc3-ced9-4bde-9212-b505389ecc96"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 25,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("83855d4b-4e63-4b8c-abf7-8f44eb346e68"),
                    Name = "左侧股骨",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("5f0dbd31-5357-41fb-86f5-c45d428c8c9c"),
                            Name = "左侧股骨",
                            ScanType = DataModel.Types.Scan.ScanType.LeftFemur.ToString(),
                            ScanLengthMm = 158,
                            ScanWidthMm = 120,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("1f65cbe5-b4c0-4199-95bf-fa5fb723f762"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("09b91fd8-3af7-4304-82a1-0937847a15aa"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("9b8252ea-c2ab-4102-b20b-b0e39e1af1ac"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 25,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("ee648699-0cca-43fe-becc-a914cc695cca"),
                    Name = "双股骨",
                },
               Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("339180c3-ee23-45f1-b7f5-c69edc903bf5"),
                            Name = "左股骨",
                            ScanType = DataModel.Types.Scan.ScanType.LeftFemur.ToString(),
                            ScanLengthMm = 158,
                            ScanWidthMm = 120,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("7ffd306f-0b7a-4ef8-b305-d1526a2922f5"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("4c449976-5736-42b7-ae21-e45b3307b51d"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("339180c3-ee23-45f1-b7f5-c69edc903bf5"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 25,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                        }
                    },
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("2411b89b-8d04-4912-bbf1-0796ce2c77aa"),
                            Name = "右股骨",
                            ScanType = DataModel.Types.Scan.ScanType.RightFemur.ToString(),
                            ScanLengthMm = 158,
                            ScanWidthMm = 120,
                            TableStartPosition = 900,
                            ArmStartPosition = 70,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("cbafa17a-807e-4b97-8832-7f0ae94dd253"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("4d591711-d407-4525-bde9-b7bf38606c3b"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("8a9da019-fcb6-4bf3-a4c0-214bc3978156"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 25,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                        }
                    }
               }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("118a750d-d778-4ab2-94fc-20170598edb4"),
                    Name = "正位脊柱",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("61791e9d-953b-4fd0-a542-2728f924e742"),
                            Name = "正位脊柱",
                            ScanType = DataModel.Types.Scan.ScanType.OrthostaticSpine.ToString(),
                            ScanLengthMm = 158,
                            ScanWidthMm = 120,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("8b708f84-dbb3-4731-8de8-dc7a63a008bb"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("c6e97554-7b6e-4257-a998-560db99fdf5c"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("28f82969-e4a0-445b-bcd7-6e50047d8f52"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 25,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("7d664567-957a-49e8-aecc-37017a7d15c5"),
                    Name = "侧位脊柱",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("73afd1e7-88c6-4f84-b4c1-f774f346b49d"),
                            Name = "侧位脊柱",
                            ScanType = DataModel.Types.Scan.ScanType.LateralSpine.ToString(),
                            ScanLengthMm = 158,
                            ScanWidthMm = 120,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("06a50510-19d8-4d37-aadf-c64c490d3220"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 25,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            }
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("9603da81-ca58-42dd-9a4c-7a5fbd0c9835"),
                    Name = "前臂",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("382e7949-c69e-4ae6-821f-705c1bb9d2a1"),
                            Name = "前臂",
                            ScanType = DataModel.Types.Scan.ScanType.Forearm.ToString(),
                            ScanLengthMm = 139,
                            ScanWidthMm = 100,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("a9bd798e-954a-4076-be9c-cf1bfeee43e0"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 0,
                                TubeCurrentMa = 11,
                                TubeVoltageKv = 22,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("f2676574-3fc3-4652-9786-8a4b88a481ef"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 0,
                                TubeCurrentMa = 33,
                                TubeVoltageKv = 44
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("a7311d37-12ad-4e23-9fbb-8a1acd42013d"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 0,
                                TubeCurrentMa = 55,
                                TubeVoltageKv = 66,
                            },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("4481cd22-41b0-4681-ae56-be4866367b95"),
                    Name = "非典型股骨骨折",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("05ce608c-7855-40be-beff-b953e0fb99ab"),
                            Name = "非典型股骨骨折",
                            ScanType = DataModel.Types.Scan.ScanType.AtypicalFemurFracture.ToString(),
                            ScanLengthMm = 158,
                            ScanWidthMm = 120,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("e1ee3678-3732-4f14-9ff5-5611429a8a82"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("f7f60057-4655-45eb-8dac-09b5f99b3431"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("9be5aa97-0238-4dd6-b080-1a1be732fd53"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 25,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("e1b55f84-3573-4741-92e4-5323b49fe08f"),
                    Name = "儿童",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("d6edf59e-1962-4535-938e-12999e2ad7e4"),
                            Name = "儿童",
                            ScanType = DataModel.Types.Scan.ScanType.Kid.ToString(),
                            ScanLengthMm = 1248,
                            ScanWidthMm = 600,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("7990c508-3b31-4e88-a2dd-d04726bb2ef9"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 0,
                                TubeCurrentMa = 3,
                                TubeVoltageKv = 4,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("266addfd-8101-432f-a35c-e3c0befb8f6a"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 0,
                                TubeCurrentMa = 7,
                                TubeVoltageKv = 8
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("95e9ccc8-1394-4f30-9082-4575e70d53f0"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 0,
                                TubeCurrentMa = 10,
                                TubeVoltageKv = 17,
                            },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("790f94db-9259-437c-9916-e2f89c18bdd3"),
                    Name = "小动物",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("0598d2b1-2dea-4562-85a3-8b7a2f8b6ae2"),
                            Name = "小动物",
                            ScanType = DataModel.Types.Scan.ScanType.SmallAnimal.ToString(),
                            ScanLengthMm = 35,
                            ScanWidthMm = 20,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("d1598607-889e-4860-84e3-628a27faa96f"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.3,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("ffd5549f-cbf6-4dc0-a230-8f48760dd36b"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.3,
                                TubeVoltageKv = 80
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("c7aa181f-f551-4f34-bc2c-693f26e42dd9"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.3,
                                TubeVoltageKv = 80,
                            },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("c86efef0-5113-43e9-9aeb-037d0e0fa424"),
                    Name = "矫型髋",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("4a0c0060-834d-4ddf-9b70-e1d04e9b316a"),
                            Name = "矫型髋",
                            ScanType = DataModel.Types.Scan.ScanType.OrthopedicHip.ToString(),
                            ScanLengthMm = 237,
                            ScanWidthMm = 150,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("622ecb15-1075-4df5-a4dc-2296219de7ce"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("b667c883-ab2f-4c1f-994b-157225679133"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("5e451fab-a59a-4bbe-a9af-2ca9a2b92a32"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 25,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("a97dc6bb-6375-48e7-841e-cc02d3413530"),
                    Name = "矫型膝",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.Parse("c2ca4672-6ac6-488a-ae53-8a5d29ddd7d5"),
                            Name = "矫型膝",
                            ScanType = DataModel.Types.Scan.ScanType.OrthopedicKnee.ToString(),
                            ScanLengthMm = 259.2,
                            ScanWidthMm = 144.6,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("4ef75c92-b789-4643-98e7-96508499279c"),
                                Name = "Thin",
                                ScanSpeedMmPerSec = 0,
                                TubeCurrentMa = 332,
                                TubeVoltageKv = 554,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("ad4bcefd-f4a5-4fa3-80af-44ade34c5e1f"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 0,
                                TubeCurrentMa = 167,
                                TubeVoltageKv = 275
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("d7e518d1-404c-4517-9667-04a5a42390f3"),
                                Name = "Fat",
                                ScanSpeedMmPerSec = 0,
                                TubeCurrentMa = 676,
                                TubeVoltageKv = 4367,
                            },
                        }
                    }
                }
            },
        };
        public override void Up()
        {
            foreach (var template in protocolTemplateList)
            {
                this.InsertProtocol(template);
            }
        }

        public override void Down()
        {
            foreach (var template in protocolTemplateList)
            {
                this.DropProtocol(template);
            }
        }
    }
}
