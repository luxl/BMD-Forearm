using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Http;
using static DataModel.ProtocolSchema;

namespace BMD.Initial
{
    public static class InitDb
    {
        public static async Task Run(BmdDb db, CancellationToken cancellation)
        {
            await InitProtocolTemplate(db, cancellation);
            //await InitScanModes(db, cancellation);
        }

        private record ScanScanMode
        {
            public required ScanSchema.Scan Scan { get; set; }
            public required ScanSchema.ScanMode[]? ScanMode { get; set; }
        }

        private record ProtocolScans
        {
            public required ProtocolSchema.Protocol Protocol { get; set; }
            public required ScanScanMode[]? Scans { get; set; }
        }

        private static readonly ProtocolScans[] protocolTemplateList = {
            new ProtocolScans
            {
                Protocol = new ProtocolSchema.Protocol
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
                            Id =  Guid.NewGuid(),
                            Name = "左侧股骨",
                            ScanType = DataModel.Types.Scan.ScanType.LeftFemur.ToString(),
                            ScanLengthMm = 525,
                            ScanWidthMm = 634,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new []
                        {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 12,
                                TubeVoltageKv = 312,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 423,
                                TubeVoltageKv = 435,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 728,
                                TubeVoltageKv = 2029,
                            },
                        }
                    },
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.NewGuid(),
                            Name = "正位脊柱",
                            ScanType = DataModel.Types.Scan.ScanType.OrthostaticSpine.ToString(),
                            ScanLengthMm = 634,
                            ScanWidthMm = 675,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new []
                        {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 189,
                                TubeVoltageKv = 83,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 8382,
                                TubeVoltageKv = 6453,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 121,
                                TubeVoltageKv = 7435,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "全身",
                            ScanType = DataModel.Types.Scan.ScanType.FullBody.ToString(),
                            ScanLengthMm = 745,
                            ScanWidthMm = 312,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 8456,
                                TubeVoltageKv = 956,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 41,
                                TubeVoltageKv = 67324,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 43052,
                                TubeVoltageKv = 53623,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "手",
                            ScanType = DataModel.Types.Scan.ScanType.Hand.ToString(),
                            ScanLengthMm = 74,
                            ScanWidthMm = 31,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 8456,
                                TubeVoltageKv = 956,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 41,
                                TubeVoltageKv = 67324,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 43052,
                                TubeVoltageKv = 53623,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "右侧股骨",
                            ScanType = DataModel.Types.Scan.ScanType.RightFemur.ToString(),
                            ScanLengthMm = 274,
                            ScanWidthMm = 351,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 86,
                                TubeVoltageKv = 96,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 41,
                                TubeVoltageKv = 64,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 432,
                                TubeVoltageKv = 523,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "左侧股骨",
                            ScanType = DataModel.Types.Scan.ScanType.LeftFemur.ToString(),
                            ScanLengthMm = 284,
                            ScanWidthMm = 851,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 486,
                                TubeVoltageKv = 696,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 141,
                                TubeVoltageKv = 564,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 43772,
                                TubeVoltageKv = 58823,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "双股骨",
                            ScanType = DataModel.Types.Scan.ScanType.BiFemur.ToString(),
                            ScanLengthMm = 8324,
                            ScanWidthMm = 8432,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 46,
                                TubeVoltageKv = 66,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 241,
                                TubeVoltageKv = 964,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 482,
                                TubeVoltageKv = 423,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "正位脊柱",
                            ScanType = DataModel.Types.Scan.ScanType.OrthostaticSpine.ToString(),
                            ScanLengthMm = 2584,
                            ScanWidthMm = 251,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 52,
                                TubeVoltageKv = 5236,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 1541,
                                TubeVoltageKv = 523,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 63,
                                TubeVoltageKv = 423,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "侧位脊柱",
                            ScanType = DataModel.Types.Scan.ScanType.LateralSpine.ToString(),
                            ScanLengthMm = 633,
                            ScanWidthMm = 517,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 1,
                                TubeVoltageKv = 2,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 3,
                                TubeVoltageKv = 4,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 5,
                                TubeVoltageKv = 6,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "前臂",
                            ScanType = DataModel.Types.Scan.ScanType.Forearm.ToString(),
                            ScanLengthMm = 633,
                            ScanWidthMm = 517,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 11,
                                TubeVoltageKv = 22,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 33,
                                TubeVoltageKv = 44
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 55,
                                TubeVoltageKv = 66,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "非典型股骨骨折",
                            ScanType = DataModel.Types.Scan.ScanType.AtypicalFemurFracture.ToString(),
                            ScanLengthMm = 6333,
                            ScanWidthMm = 5137,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 12,
                                TubeVoltageKv = 23,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 34,
                                TubeVoltageKv = 45
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 56,
                                TubeVoltageKv = 67,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "儿童",
                            ScanType = DataModel.Types.Scan.ScanType.Kid.ToString(),
                            ScanLengthMm = 63,
                            ScanWidthMm = 37,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 3,
                                TubeVoltageKv = 4,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 7,
                                TubeVoltageKv = 8
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 10,
                                TubeVoltageKv = 17,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "小动物",
                            ScanType = DataModel.Types.Scan.ScanType.SmallAnimal.ToString(),
                            ScanLengthMm = 33,
                            ScanWidthMm = 37,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 42,
                                TubeVoltageKv = 254,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 365,
                                TubeVoltageKv = 455
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 516,
                                TubeVoltageKv = 627,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "矫型髋",
                            ScanType = DataModel.Types.Scan.ScanType.OrthopedicHip.ToString(),
                            ScanLengthMm = 313,
                            ScanWidthMm = 317,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 432,
                                TubeVoltageKv = 454,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 367,
                                TubeVoltageKv = 475
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 536,
                                TubeVoltageKv = 667,
                            },
                        }
                    }
                }
            },
            new ProtocolScans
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
                            Id = Guid.NewGuid(),
                            Name = "矫型膝",
                            ScanType = DataModel.Types.Scan.ScanType.OrthopedicKnee.ToString(),
                            ScanLengthMm = 313,
                            ScanWidthMm = 317,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 332,
                                TubeVoltageKv = 554,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 167,
                                TubeVoltageKv = 275
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 676,
                                TubeVoltageKv = 4367,
                            },
                        }
                    }
                }
            },
        };

        private static async Task InitProtocolTemplate(BmdDb db, CancellationToken cancellation)
        {
            var trans = await db.BeginTransactionAsync(cancellation);
            // check duplicate
            var idList = protocolTemplateList.Select(p => p.Protocol.Id);
            foreach (var val in idList)
            {
                idList.Where(i => i == val).Single();
            }

            var protocolTemplatesInDb = await db.Protocol.ProtocolTemplates.Select(s => s.Id).ToArrayAsync(cancellation);
            var lostTmps = protocolTemplateList.Where(s => !protocolTemplatesInDb.Contains(s.Protocol.Id));

            //添加 template

            foreach (var val in lostTmps)
            {
                var tmp = await val.Protocol.AddToTemplateAsync(val.Protocol.Id,db, cancellation);
            }

            //检查scan
            foreach (var val in protocolTemplateList)
            {
                //重置scan
                var dbScans =
                    from ps in db.Scan.ProtocolScans.FindByProtocolId(val.Protocol.Id)
                    join s in db.Scan.Scans on ps.ScanId equals s.Id
                    select s;

                foreach (var scan in await dbScans.ToArrayAsync(cancellation)) 
                {
                    await db.Scan.ProtocolScans.DeleteByScanIdAsync(scan.Id);
                    await scan.FullDeleteDbAsync(db,cancellation);
                }
                //添加 scan
                foreach (var scan in val.Scans ?? Array.Empty<ScanScanMode>())
                {
                    await scan.Scan.InsertAndBindProtocolAsLastToDbAsync(val.Protocol.Id, db, cancellation);
                    foreach (var mode in scan.ScanMode ?? Array.Empty<ScanSchema.ScanMode>())
                    {
                        await mode.InsertToAndBindToScanDbAsync(scan.Scan.Id, db, cancellation);
                    }
                }
            }


            await trans.CommitAsync(cancellation);
            await trans.DisposeAsync();
        }
    }
}
