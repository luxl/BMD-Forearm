using DataModel;
using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202309081641)]
    public class _202309081641AddProtocolTemplates : Migration
    {
        private enum LeftOrRight
        {
            Left,
            Right
        }

        private static ScanScanMode Femur(LeftOrRight leftOrRight, Guid scanId, Guid scanModeThinId, Guid scanModeNormalId, Guid scanModeFatId)
            => new ()
            {
                Scan = new ScanSchema.Scan
                {
                    Id = scanId,
                    Name = leftOrRight switch
                    {
                        LeftOrRight.Left => "左侧股骨",
                        LeftOrRight.Right => "右侧股骨"
                    },
                    ScanType = leftOrRight switch
                    {
                        LeftOrRight.Left => DataModel.Types.Scan.ScanType.LeftFemur.ToString(),
                        LeftOrRight.Right => DataModel.Types.Scan.ScanType.RightFemur.ToString(),
                    },
                    ScanLengthMm = 158,
                    ScanWidthMm = 120,
                    TableStartPosition = 800,
                    ArmStartPosition = 50,
                    FinalScanModeId = null
                },
                ScanMode = new[]
                        {
                            new ScanSchema.ScanMode
                            {
                                Id = scanModeThinId,
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = scanModeNormalId,
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                            // new ScanSchema.ScanMode
                            // {
                            //     Id = scanModeFatId,
                            //     Name = "Fat",
                            //     ScanSpeedMmPerSec = 25,
                            //     TubeCurrentMa = 1.25,
                            //     TubeVoltageKv = 80
                            // },
                        }
            };
        private static ScanScanMode OrthopedicHip(LeftOrRight leftOrRight, Guid scanId, Guid scanModeThinId, Guid scanModeNormalId, Guid scanModeFatId)
        => new()
        {
            Scan = new ScanSchema.Scan
            {
                Id = scanId,
                Name = leftOrRight switch
                {
                    LeftOrRight.Left => "左矫型髋",
                    LeftOrRight.Right => "右矫型髋"
                },
                ScanType = leftOrRight switch
                {
                    LeftOrRight.Left => DataModel.Types.Scan.ScanType.LeftOrthopedicHip.ToString(),
                    LeftOrRight.Right => DataModel.Types.Scan.ScanType.RightOrthopedicHip.ToString(),
                },
                ScanLengthMm = 237,
                ScanWidthMm = 150,
                TableStartPosition = 800,
                ArmStartPosition = 50,
                FinalScanModeId = null
            },
            ScanMode = new[] 
            {
                new ScanSchema.ScanMode
                {
                    Id = scanModeThinId,
                    Name = "Thin",
                    ScanSpeedMmPerSec = 50,
                    TubeCurrentMa = 0.625,
                    TubeVoltageKv = 80,
                },
                new ScanSchema.ScanMode
                {
                    Id = scanModeNormalId,
                    Name = "Normal",
                    ScanSpeedMmPerSec = 50,
                    TubeCurrentMa = 1.25,
                    TubeVoltageKv = 80
                },
                // new ScanSchema.ScanMode
                // {
                //     Id = scanModeFatId,
                //     Name = "Fat",
                //     ScanSpeedMmPerSec = 25,
                //     TubeCurrentMa = 1.25,
                //     TubeVoltageKv = 80,
                // },
            }
        };
        private static ScanScanMode OrthopedicKnee(LeftOrRight leftOrRight, Guid scanId, Guid scanModeNormalId)
        => new()
        {
            Scan = new ScanSchema.Scan
            {
                Id = scanId,
                Name = leftOrRight switch
                {
                    LeftOrRight.Left => "左矫型膝",
                    LeftOrRight.Right => "右矫型膝"
                },
                ScanType = leftOrRight switch
                {
                    LeftOrRight.Left => DataModel.Types.Scan.ScanType.LeftOrthopedicKnee.ToString(),
                    LeftOrRight.Right => DataModel.Types.Scan.ScanType.RightOrthopedicKnee.ToString(),
                },
                ScanLengthMm = 205,
                ScanWidthMm = 180,
                TableStartPosition = 800,
                ArmStartPosition = 50,
                FinalScanModeId = null
            },
            ScanMode = new[] 
            {
                new ScanSchema.ScanMode
                {
                    Id = scanModeNormalId,
                    Name = "Normal",
                    ScanSpeedMmPerSec = 50,
                    TubeCurrentMa = 0.625,
                    TubeVoltageKv = 80
                }
            }
        }; 
        private static ScanScanMode OrthostaticSpine(Guid scanId, Guid scanModeThinId, Guid scanModeNormalId, Guid scanModeFatId)
            => new ()
            {
                Scan = new ScanSchema.Scan
                {
                    Id = scanId,
                    Name = "正位脊柱",
                    ScanType = DataModel.Types.Scan.ScanType.OrthostaticSpine.ToString(),
                    ScanLengthMm = 158,
                    ScanWidthMm = 120,
                    TableStartPosition = 800,
                    ArmStartPosition = 50,
                    FinalScanModeId = null
                },
                ScanMode = new[]
                        {
                            new ScanSchema.ScanMode
                            {
                                Id = scanModeThinId,
                                Name = "Thin",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = scanModeNormalId,
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                            // new ScanSchema.ScanMode
                            // {
                            //     Id =scanModeFatId,
                            //     Name = "Fat",
                            //     ScanSpeedMmPerSec = 50,
                            //     TubeCurrentMa = 1.25,
                            //     TubeVoltageKv = 80,
                            // },
                        }
            };

        private static ScanScanMode Hand(LeftOrRight leftOrRight, Guid scanId, Guid scanModeNormalId)
            => new()
            {
                Scan = new ScanSchema.Scan
                {
                    Id = scanId,
                    Name = leftOrRight switch
                    {
                        LeftOrRight.Left => "左手",
                        LeftOrRight.Right => "右手"
                    },
                    ScanType = leftOrRight switch
                    {
                        LeftOrRight.Left => DataModel.Types.Scan.ScanType.LeftHand.ToString(),
                        LeftOrRight.Right => DataModel.Types.Scan.ScanType.RightHand.ToString(),
                    },
                    ScanLengthMm = 253,
                    ScanWidthMm = 180,
                    TableStartPosition = 800,
                    ArmStartPosition = 50,
                    FinalScanModeId = null
                },
                ScanMode = new[] {
                    new ScanSchema.ScanMode
                    {
                        Id = scanModeNormalId,
                        Name = "Normal",
                        ScanSpeedMmPerSec = 50,
                        TubeCurrentMa = 0.625,
                        TubeVoltageKv = 80,
                    }
                }
            };
        private static ScanScanMode Forearm(LeftOrRight leftOrRight, Guid scanId, Guid scanModeNormalId)
            => new()
            {
                Scan = new ScanSchema.Scan
                {
                    Id = scanId,
                    Name = leftOrRight switch
                    {
                        LeftOrRight.Left => "左前臂",
                        LeftOrRight.Right => "右前臂"
                    },
                    ScanType = leftOrRight switch
                    {
                        LeftOrRight.Left => DataModel.Types.Scan.ScanType.LeftForearm.ToString(),
                        LeftOrRight.Right => DataModel.Types.Scan.ScanType.RightForearm.ToString(),
                    },
                    ScanLengthMm = 142,
                    ScanWidthMm = 100,
                    TableStartPosition = 800,
                    ArmStartPosition = 50,
                    FinalScanModeId = null
                },
                ScanMode = new[] 
                {
                    new ScanSchema.ScanMode
                    {
                        Id = scanModeNormalId,
                        Name = "Normal",
                        ScanSpeedMmPerSec = 50,
                        TubeCurrentMa = 0.625,
                        TubeVoltageKv = 80
                    }
                }
            }; 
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
                    Femur(
                        LeftOrRight.Left,
                        Guid.Parse("4004029f-691c-4f00-b124-256de4d1b207"),
                        Guid.Parse("64190eaa-24fe-42ee-9653-cafa6c15054f"),
                        Guid.Parse("17cd6f92-01f5-4d7e-8cf7-d2d300b1696e"),
                        Guid.Parse("640deb39-43a3-44ce-bc9d-2697a6591ad4")),

                    OrthostaticSpine(
                        Guid.Parse("9ba0c689-e67f-4795-aca8-86051fb8725f"),
                        Guid.Parse("75fd5e76-5bd2-41c1-aefe-423f08f3c419"),
                        Guid.Parse("3e8d538d-975e-4808-9436-7d2057ab0bab"),
                        Guid.Parse("de256e4a-39e7-4381-a5e6-67486a0ee3d2")
                        )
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
                            ScanLengthMm = 1800,
                            ScanWidthMm = 600,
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
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("9fee5726-ffd6-4956-b5dc-54c04d255a4d"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 150,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                            // new ScanSchema.ScanMode
                            // {
                            //     Id = Guid.Parse("94ab43aa-bace-462c-a903-2c5e944ddc72"),
                            //     Name = "Fat",
                            //     ScanSpeedMmPerSec = 150,
                            //     TubeCurrentMa = 0.625,
                            //     TubeVoltageKv = 80,
                            // },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("d06f12c9-8a78-400b-b1e4-846cc00542a3"),
                    Name = "左手",
                },
                Scans = new[]
                {
                    Hand(LeftOrRight.Left,
                        Guid.Parse("b9a8a3eb-3273-46ac-a5d9-97e6333e6e5c"),
                        Guid.Parse("48e66ec6-5bb9-4853-8ae5-d54bfea1388c")
                        )
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("c59e7253-ae1a-4a47-881f-f693aa0f08b2"),
                    Name = "右手",
                },
                Scans = new[]
                {
                    Hand(LeftOrRight.Right,
                        Guid.Parse("c7cbbe35-7622-4693-abe3-dc85f17f784f"),
                        Guid.Parse("9c7e1231-f662-441e-885a-8369244dcf2a")
                        )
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
                    Femur(LeftOrRight.Right,
                        Guid.Parse("c4d98ad5-9336-4d4d-9566-e13c4e9f179b"),
                        Guid.Parse("e76bcdc4-9666-4c23-9179-d30f66598a0e"),
                        Guid.Parse("e4ff52d5-9e7d-4c4d-b7f9-4a4ab9517bc1"),
                        Guid.Parse("fedabe4a-6fac-4517-9fda-3e3656946c5a")
                        )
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
                    Femur(LeftOrRight.Left,
                        Guid.Parse("5f0dbd31-5357-41fb-86f5-c45d428c8c9c"),
                        Guid.Parse("1f65cbe5-b4c0-4199-95bf-fa5fb723f762"),
                        Guid.Parse("09b91fd8-3af7-4304-82a1-0937847a15aa"),
                        Guid.Parse("9b8252ea-c2ab-4102-b20b-b0e39e1af1ac")
                    )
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
                   Femur(LeftOrRight.Left,
                       Guid.Parse("339180c3-ee23-45f1-b7f5-c69edc903bf5"),
                       Guid.Parse("7ffd306f-0b7a-4ef8-b305-d1526a2922f5"),
                       Guid.Parse("4c449976-5736-42b7-ae21-e45b3307b51d"),
                       Guid.Parse("339180c3-ee23-45f1-b7f5-c69edc903bf5")
                       ),
                   Femur(LeftOrRight.Right,
                       Guid.Parse("2411b89b-8d04-4912-bbf1-0796ce2c77aa"),
                       Guid.Parse("cbafa17a-807e-4b97-8832-7f0ae94dd253"),
                       Guid.Parse("4d591711-d407-4525-bde9-b7bf38606c3b"),
                       Guid.Parse("8a9da019-fcb6-4bf3-a4c0-214bc3978156")
                       )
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
                            // new ScanSchema.ScanMode
                            // {
                            //     Id = Guid.Parse("28f82969-e4a0-445b-bcd7-6e50047d8f52"),
                            //     Name = "Fat",
                            //     ScanSpeedMmPerSec = 25,
                            //     TubeCurrentMa = 1.25,
                            //     TubeVoltageKv = 80
                            // },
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
                                ScanSpeedMmPerSec = 50,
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
                    Name = "左前臂",
                },
                Scans = new[]
                {
                    Forearm(LeftOrRight.Left,
                        Guid.Parse("382e7949-c69e-4ae6-821f-705c1bb9d2a1"),
                         Guid.Parse("f2676574-3fc3-4652-9786-8a4b88a481ef")
                        )
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("67f06865-33c1-40df-b6ba-dc3d6e370537"),
                    Name = "右前臂",
                },
                Scans = new[]
                {
                    Forearm(LeftOrRight.Right,
                        Guid.Parse("2b295a89-8f18-49be-96c7-11fd589aae38"),
                        Guid.Parse("89dd01e2-9b61-47a3-aef9-a9c48bffb6dd")
                        )
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("2eb16b5f-3bc7-4af6-b238-b9f75e45db01"),
                    Name = "左右前臂",
                },
                Scans = new[]
                {
                    Forearm(LeftOrRight.Left,
                        Guid.Parse("8236debb-6fd1-42b2-aefd-1b7cbb35aea9"),
                        Guid.Parse("3aef967b-5a86-405c-bc6a-1ca7016ddbe5")
                        ),
                    Forearm(LeftOrRight.Right,
                        Guid.Parse("68834b32-8f66-499c-a1f6-cca284b8522f"),
                        Guid.Parse("b9ccb4c2-c96e-41b6-9487-85ef37a6b770")
                        )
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
                            ScanLengthMm = 253,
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
                            // new ScanSchema.ScanMode
                            // {
                            //     Id = Guid.Parse("9be5aa97-0238-4dd6-b080-1a1be732fd53"),
                            //     Name = "Fat",
                            //     ScanSpeedMmPerSec = 25,
                            //     TubeCurrentMa = 1.25,
                            //     TubeVoltageKv = 80,
                            // },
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
                            ScanLengthMm = 1950,
                            ScanWidthMm = 650,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("7990c508-3b31-4e88-a2dd-d04726bb2ef9"),
                                Name = "Thin",
                                    ScanSpeedMmPerSec = 150,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("266addfd-8101-432f-a35c-e3c0befb8f6a"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 150,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80,
                            },
                            // new ScanSchema.ScanMode
                            // {
                            //     Id = Guid.Parse("95e9ccc8-1394-4f30-9082-4575e70d53f0"),
                            //     Name = "Fat",
                            //     ScanSpeedMmPerSec = 150,
                            //     TubeCurrentMa = 0.3,
                            //     TubeVoltageKv = 80,
                            // },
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
                            ScanLengthMm = 100,
                            ScanWidthMm = 60,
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
                                TubeCurrentMa = 0.625,
                                TubeVoltageKv = 80,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.Parse("ffd5549f-cbf6-4dc0-a230-8f48760dd36b"),
                                Name = "Normal",
                                ScanSpeedMmPerSec = 50,
                                TubeCurrentMa = 1.25,
                                TubeVoltageKv = 80
                            },
                            // new ScanSchema.ScanMode
                            // {
                            //     Id = Guid.Parse("c7aa181f-f551-4f34-bc2c-693f26e42dd9"),
                            //     Name = "Fat",
                            //     ScanSpeedMmPerSec = 50,
                            //     TubeCurrentMa = 0.3,
                            //     TubeVoltageKv = 80,
                            // },
                        }
                    }
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("c86efef0-5113-43e9-9aeb-037d0e0fa424"),
                    Name = "左矫型髋",
                },
                Scans = new[]
                {
                    OrthopedicHip(LeftOrRight.Left,
                        Guid.Parse("4a0c0060-834d-4ddf-9b70-e1d04e9b316a"),
                        Guid.Parse("622ecb15-1075-4df5-a4dc-2296219de7ce"),
                        Guid.Parse("b667c883-ab2f-4c1f-994b-157225679133"),
                        Guid.Parse("5e451fab-a59a-4bbe-a9af-2ca9a2b92a32")
                        )
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("c0538e67-bfde-429b-8e43-53c89c642fb8"),
                    Name = "右矫型髋",
                },
                Scans = new[]
                {
                    OrthopedicHip(LeftOrRight.Right,
                        Guid.Parse("65b0fd94-04d2-4e5b-8b00-ff7b596618a9"),
                        Guid.Parse("84e9daa8-d39e-4e00-bce8-8d9bf444f413"),
                        Guid.Parse("c5fcee2a-cc28-418f-bf12-ebc217d53c68"),
                        Guid.Parse("462658f4-9886-49ab-8e84-baa5c5ed4e6d")
                        )
                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("a97dc6bb-6375-48e7-841e-cc02d3413530"),
                    Name = "左矫型膝",
                },
                Scans = new[]
                {
                    OrthopedicKnee(LeftOrRight.Left,
                        Guid.Parse("c2ca4672-6ac6-488a-ae53-8a5d29ddd7d5"),
                        Guid.Parse("ad4bcefd-f4a5-4fa3-80af-44ade34c5e1f"))

                }
            },
            new ()
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("ac6db2ad-c2e7-400c-bcb0-17b59af553cd"),
                    Name = "右矫型膝",
                },
                Scans = new[]
                {
                    OrthopedicKnee(LeftOrRight.Right,
                        Guid.Parse("4e6cca57-1686-4def-aa12-22cfc203bbee"),
                        Guid.Parse("0f422cd3-323e-4f43-9586-182a79284147"))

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
