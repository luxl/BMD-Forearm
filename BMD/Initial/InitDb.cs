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
            await InitScanParamTemplate(db, cancellation);
            await InitProtocolTemplate(db, cancellation);
        }

        private static readonly ScanSchema.ScanParamTemplate[] scanParamTemplateList = {
            new ScanSchema.ScanParamTemplate
            {
                Id = Guid.Parse("d6397731-431a-4465-a0dc-e7fb386cefab"),
                Name = "Thin",
                ScanLengthMm = 0,
                ScanWidthMm = 0,
                TubeCurrentMa = 0,
                TubeVoltageKv = 0,
            },
            new ScanSchema.ScanParamTemplate
            {
                Id = Guid.Parse("8cb8a9ab-33f6-433c-a727-041e9f2967b6"),
                Name = "Normal",
                ScanLengthMm = 0,
                ScanWidthMm = 0,
                TubeCurrentMa = 0,
                TubeVoltageKv = 0,
            },
            new ScanSchema.ScanParamTemplate
            {
                Id = Guid.Parse("051e8a83-ddba-499f-9a8c-7b6de266a0bd"),
                Name = "Fat",
                ScanLengthMm = 0,
                ScanWidthMm = 0,
                TubeCurrentMa = 0,
                TubeVoltageKv = 0,
            },
        };

        private static async Task InitScanParamTemplate(BmdDb db, CancellationToken cancellation)
        {
            var scanParamTemplatesInDb = await db.Scan.ScanParamTemplates.Select(s => s.Name).ToArrayAsync(cancellation);
            var lostValues = scanParamTemplateList.Where(s => !scanParamTemplatesInDb.Contains(s.Name));

            foreach (var val in lostValues)
            {
                await val.InsertToDbAsync(db, cancellation);
            }
        }

        private record ProtocolScans
        {
            public required ProtocolSchema.Protocol Protocol { get; set; }
            public required ScanSchema.Scan[]? Scans { get; set; }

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
                    new ScanSchema.Scan
                    {
                        Id = Guid.NewGuid(),
                        Name = "左侧股骨",
                        ScanType = DataModel.Types.ScanType.LeftFemur.ToString(),
                        ScanLengthMm = 0,
                        ScanWidthMm = 0,
                        TubeVoltageKv = 0,
                        TubeCurrentMa = 0,
                        ScanParamTemplateId = scanParamTemplateList.Where(s => s.Name == "Normal").Single().Id
                    },
                    new ScanSchema.Scan
                    {
                        Id = Guid.NewGuid(),
                        Name = "正位脊柱",
                        ScanType = DataModel.Types.ScanType.OrthostaticSpine.ToString(),
                        ScanLengthMm = 0,
                        ScanWidthMm = 0,
                        TubeVoltageKv = 0,
                        TubeCurrentMa = 0,
                        ScanParamTemplateId = scanParamTemplateList.Where(s => s.Name == "Normal").Single().Id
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
                    new ScanSchema.Scan
                    {
                        Id = Guid.NewGuid(),
                        Name = "全身",
                        ScanType = DataModel.Types.ScanType.FullBody.ToString(),
                        ScanLengthMm = 0,
                        ScanWidthMm = 0,
                        TubeVoltageKv = 0,
                        TubeCurrentMa = 0,
                        ScanParamTemplateId = scanParamTemplateList.Where(s => s.Name == "Normal").Single().Id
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
            var lostValues = protocolTemplateList.Where(s => !protocolTemplatesInDb.Contains(s.Protocol.Id));

            foreach (var val in lostValues)
            {
                var tmp = await val.Protocol.AddToTemplateAsync(val.Protocol.Id,db, cancellation);

                foreach (var scan in val.Scans ?? Array.Empty<ScanSchema.Scan>())
                {
                    Console.WriteLine($"n : {scan.Name}");
                    await scan.InsertAndBindProtocolAsLastToDbAsync(tmp.Id, db, cancellation);
                }
            }

            await trans.CommitAsync(cancellation);
            await trans.DisposeAsync();
        }


    }
}
