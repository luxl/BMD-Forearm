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
                            ScanType = DataModel.Types.ScanType.LeftFemur.ToString(),
                            ScanLengthMm = 525,
                            ScanWidthMm = 634,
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
                            ScanType = DataModel.Types.ScanType.OrthostaticSpine.ToString(),
                            ScanLengthMm = 634,
                            ScanWidthMm = 675,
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
                            ScanType = DataModel.Types.ScanType.FullBody.ToString(),
                            ScanLengthMm = 745,
                            ScanWidthMm = 312,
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
