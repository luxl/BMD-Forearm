using DataModel;
using DataModel.Types.Scan;
using LinqToDB;
using static DataModel.ProtocolSchema;

namespace BMD.Controllers.System
{
    public record TemplateScan
    {
        public required int Index { get; set; }
        public required ScanType Scan { get; set; }
    }

    public record Template
    {
        public required ProtocolSchema.Protocol Protocol { get; set; }
        public required DateTimeOffset CreatedAt { get; set; }
        public required IEnumerable<TemplateScan> TemplateScans { get; set; }
        public required string ReportTemplate { get; set; }
    }

    public static class TemplateSettingExtensions
    {
        private static async Task AddScans(this Template template, BmdDb db, CancellationToken cancel)
        {
            var scans = await (
                from t in db.Protocol.OriginalProtocolTemplates
                join protocol in db.Protocol.Protocols on t.Id equals protocol.Id
                join protocolScan in db.Scan.ProtocolScans on protocol.Id equals protocolScan.ProtocolId
                join scan in db.Scan.Scans on protocolScan.ScanId equals scan.Id
                //    join st in template.TemplateScans on scan.ScanType equals st.Scan.ToString()
                select scan).ToArrayAsync(cancel);

            var tempScan =
                scans.DistinctBy(s => s.ScanType).ToArray();

            var scansSet =
                from scan in tempScan
                join st in template.TemplateScans on scan.ScanType equals st.Scan.ToString()
                select new { st.Index, scan };

            foreach (var sc in scansSet)
            {
                var newScan = await sc.scan.CopyAndBindProtocolAsync(Guid.NewGuid(), template.Protocol.Id, sc.Index, db, cancel);
            }
        }

        public static async Task AddToDb(this Template template, BmdDb db, CancellationToken cancel)
        {
            await template.Protocol.InsertToDbAsync(db, cancel);

            await template.AddScans(db, cancel);

            var customTemplate = new ProtocolSchema.CustomProtocolTemplate
            {
                Id = template.Protocol.Id,
                CreatedAt = DateTime.UtcNow
            };

            await customTemplate.InsertToDbAsync(db, cancel);

            var displayTemplate = new ProtocolSchema.DisplayableProtocolTemplate
            {
                Id = template.Protocol.Id,
            };
            await displayTemplate.InsertToDbAsync(db, cancel);
            var reportTemplate = new ReportSchema.ReportTemplate
            {
                Id = Guid.NewGuid(),
                TemplateJson = template.ReportTemplate
            };

            await reportTemplate.InsertAndBindProtocolToDbAsync(template.Protocol.Id, db, cancel);
        }

        public static async Task UpdateToDb(this Template template, BmdDb db, CancellationToken cancel)
        {
            await template.Protocol.UpdateDbAsync(db, cancel);
            var protocolContext = new ProtocolSchema.DataContext(db);

            //delete old protocol scan
            var scanContext = new ScanSchema.DataContext(db);
            var protocolScans = await scanContext.ProtocolScans.FindByProtocolIdAsync(template.Protocol.Id, cancel);
            await scanContext.ProtocolScans.DeleteByProtocolIdAsync(template.Protocol.Id, cancel);

            foreach (var sid in protocolScans.Select(ps => ps.ScanId))
            {
                await scanContext.Scans.FullDeleteByIdAsync(sid, cancel);
            }

            await template.AddScans(db, cancel);

            var targetReportTemplate = await (
                from protocolReportTemplate in db.Report.ProtocolReportTemplates
                where protocolReportTemplate.ProtocolId == template.Protocol.Id
                join reportTemplate in db.Report.ReportTemplates on protocolReportTemplate.TemplateId equals reportTemplate.Id
                select reportTemplate).SingleAsync(cancel);

            targetReportTemplate.TemplateJson = template.ReportTemplate;

            await targetReportTemplate.UpdateDbAsync(db, cancel);
        }
        public static async Task DeleteToDb(this Guid templateID, BmdDb db, CancellationToken cancel)
        {
            await db.Protocol.CustomProtocolTemplates.FullDeleteAsync(templateID, cancel);
        }
    }

}
