using LinqToDB;
using System.Linq.Dynamic.Core;

namespace DataModel.ScanWithIndex
{
    public record ScanWithIndex
    {
        public required ScanSchema.Scan Scan { get; init; }
        public required int Index { get; init; }
    }
}

namespace DataModel
{
    public static partial class ProtocolSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(protocol, token: cancel);

        public static Task<int> InsertToDbAsync(this OriginalProtocolTemplate protocolTemplate, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(protocolTemplate, token: cancel);
        public static Task<int> InsertToDbAsync(this DisplayableProtocolTemplate protocolTemplate, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(protocolTemplate, token: cancel);
        public static Task<int> InsertToDbAsync(this CustomProtocolTemplate protocolTemplate, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(protocolTemplate, token: cancel);

        public static Task<int> InsertToDbAsync(this StudyProtocol studyProtocol, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(studyProtocol, token: cancel);

        private static async Task BindStudyAsync(this Protocol protocol, Guid studyId, int index, IDataContext db, CancellationToken cancel = default)
        {
            var studyProtocol = new StudyProtocol
            {
                StudyId = studyId,
                ProtocolId = protocol.Id,
                Index = index,
            };
            await studyProtocol.InsertToDbAsync(db, cancel);
        }

        public static async Task BindStudyToDbAsync(this Protocol protocol, Guid studyId, int index, IDataContext db, CancellationToken cancel = default)
        {
            var protocolContext = new ProtocolSchema.DataContext(db);
            await protocolContext.StudyProtocols.AppendIndexAsync(studyId, index, cancel);
            await protocol.BindStudyAsync(studyId, index, db, cancel);
        }
        public static async Task BindStudyAsLastProtocolToDbAsync(this Protocol protocol, Guid studyId, IDataContext db, CancellationToken cancel = default)
        {
            var protocolContext = new ProtocolSchema.DataContext(db);
            var index = await protocolContext.StudyProtocols.GetLastIndexAsync(studyId, cancel);
            await protocol.BindStudyAsync(studyId, index + 1, db, cancel);
        }

        public static async Task InsertAndBindStudyToDbAsync(this Protocol protocol, Guid studyId, int index, IDataContext db, CancellationToken cancel = default)
        {
            await protocol.InsertToDbAsync(db, cancel);
            await protocol.BindStudyToDbAsync(studyId, index, db, cancel);
        }

        public static async Task InsertAndBindStudyAsLastToDbAsync(this Protocol protocol, Guid studyId, IDataContext db, CancellationToken cancel = default)
        {
            await protocol.InsertToDbAsync(db, cancel);
            await protocol.BindStudyAsLastProtocolToDbAsync(studyId, db, cancel);
        }

        public static async Task InsertAndBindStudyAsFirstToDbAsync(this Protocol protocol, Guid studyId, IDataContext db, CancellationToken cancel = default)
        {
            await protocol.InsertToDbAsync(db, cancel);
            await protocol.BindStudyToDbAsync(studyId, 1, db, cancel);
        }
        public static async Task<CustomProtocolTemplate> AddToTemplateAsync(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
        {
            return await protocol.AddToTemplateAsync(Guid.NewGuid(), db, cancel);
        }
        public static async Task<CustomProtocolTemplate> AddToTemplateAsync(this Protocol protocol, Guid newTmpId, IDataContext db, CancellationToken cancel = default)
        {
            var copyProtocol = await protocol.CopyAsync(newTmpId, db, cancel);

            var template = new CustomProtocolTemplate
            {
                Id = copyProtocol.Id,
                CreatedAt = DateTimeOffset.Now
            };

            await template.InsertToDbAsync(db, cancel);
            var displayTemplate = new DisplayableProtocolTemplate { Id = copyProtocol.Id, };
            await displayTemplate.InsertToDbAsync(db, cancel);
            return template;
        }

        #endregion

        #region SetTemplateDisplay
        public static async Task SetToDiaplay(this OriginalProtocolTemplate template, IDataContext db, CancellationToken cancellation)
        {
            var display = new DisplayableProtocolTemplate { Id = template.Id, };
            await display.InsertToDbAsync(db, cancellation);
        }
        public static async Task SetToDiaplay(this CustomProtocolTemplate template, IDataContext db, CancellationToken cancellation)
        {
            var display = new DisplayableProtocolTemplate { Id = template.Id, };
            await display.InsertToDbAsync(db, cancellation);
        }
        public static async Task SetToHide(this OriginalProtocolTemplate template, IDataContext db, CancellationToken cancellation)
        {
            var protocolContext = new DataContext(db);

            await protocolContext.DisplayableProtocolTemplates.DeleteByIdAsync(template.Id, cancellation);

        }
        public static async Task SetToHide(this CustomProtocolTemplate template, IDataContext db, CancellationToken cancellation)
        {
            var protocolContext = new DataContext(db);

            await protocolContext.DisplayableProtocolTemplates.DeleteByIdAsync(template.Id, cancellation);
        }

        #endregion

        #region GetFullProtocolTemplates

        public record FullTemplates
        {
            public required IEnumerable<OriginalProtocolTemplate> Originals { get; init; }
            public required IEnumerable<CustomProtocolTemplate> Customs { get; init; }
        }

        public static async Task<FullTemplates> GetFullProtocolTemplates(this ProtocolSchema.DataContext dataContext, CancellationToken cancellation)
        {
            var originalTemplates = await dataContext.OriginalProtocolTemplates.ToArrayAsync(cancellation);
            var customTemplates = await dataContext.CustomProtocolTemplates.ToArrayAsync(cancellation);
            return new FullTemplates
            {
                Originals = originalTemplates,
                Customs = customTemplates,
            };
        }

        #endregion

        #region AddScan
        public static Task AddUnexistedScanFirstAsync(this Protocol protocol, ScanSchema.Scan scan, IDataContext db, CancellationToken cancel = default)
            => scan.InsertAndBindStudyAsFirstToDbAsync(protocol.Id, db, cancel);

        public static Task AddUnexistedScanAsLastAsync(this Protocol protocol, ScanSchema.Scan scan, IDataContext db, CancellationToken cancel = default)
            => scan.InsertAndBindProtocolAsLastToDbAsync(protocol.Id, db, cancel);

        public static Task AddUnexistedScanAsync(this Protocol protocol, int index, ScanSchema.Scan scan, IDataContext db, CancellationToken cancel = default)
            => scan.InsertAndBindProtocolToDbAsync(protocol.Id, index, db, cancel);

        public static Task AddExistedScanAsFirstAsync(this Protocol protocol, Guid scanId, IDataContext db, CancellationToken cancel = default)
            => ScanSchema.BindProtocolToDbAsync(scanId, protocol.Id, 1, db, cancel);

        public static Task AddExistedScanAsLastAsync(this Protocol protocol, Guid scanId, IDataContext db, CancellationToken cancel = default)
            => ScanSchema.BindProtocolAsLastProtocolToDbAsync(scanId, protocol.Id, db, cancel);

        public static Task AddExistedScanAsync(this Protocol protocol, int index, Guid scanId, IDataContext db, CancellationToken cancel = default)
            => ScanSchema.BindProtocolToDbAsync(scanId, protocol.Id, index, db, cancel);

        #endregion

        #region StudyProtocol Index

        public static async Task<int> GetLastIndexAsync(this ITable<StudyProtocol> table, Guid targetStudy, CancellationToken cancel = default)
        {
            var targetTable = await table.FindByStudyIdAsync(studyId: targetStudy, cancel);

            int? i =
                targetTable
                    .Select(x => x.Index)
                    .OrderDescending()
                    .FirstOrDefault();

            return i == null ? 0 : i.Value;
        }

        public static async Task<int> GetFirstIndexAsync(this ITable<StudyProtocol> table, Guid targetStudy, CancellationToken cancel = default)
        {
            var targetTable = await table.FindByStudyIdAsync(studyId: targetStudy, cancel);

            int? i =
                targetTable
                    .Select(x => x.Index)
                    .Order()
                    .FirstOrDefault();

            return i == null ? 0 : i.Value;
        }
        public static async Task ReOrderIndexAsync(this ITable<StudyProtocol> table, Guid targetStudy, CancellationToken cancel = default)
        {
            var targetTable = await table.FindByStudyIdAsync(studyId: targetStudy, cancel);
            var orderTable = targetTable.OrderBy(x => x.Index);

            int i = 1;

            foreach (var item in orderTable)
            {
                item.Index = i++;
                await item.UpdateDbAsync(table.DataContext, cancel);
            }
        }

        public static async Task AppendIndexAsync(this ITable<StudyProtocol> table, Guid targetStudy, int indexToAdd, CancellationToken cancel = default)
        {
            var targetTable = table.Where(sp => sp.StudyId == targetStudy);

            if (await targetTable.Where(sp => sp.Index == indexToAdd).AnyAsync(cancel))
            {
                await
                    targetTable
                    .Where(sp => sp.Index >= indexToAdd)
                    .UpdateAsync(sp => new StudyProtocol
                    {
                        StudyId = sp.StudyId,
                        ProtocolId = sp.ProtocolId,
                        Index = sp.Index + 1
                    });
            }
        }
        public static async Task DeleteOneIndexAsync(this ITable<StudyProtocol> table, Guid targetStudy, int indexToDelete, CancellationToken cancel = default)
        {
            var targetTable = table.Where(sp => sp.StudyId == targetStudy);

            if (!(await targetTable.Where(sp => sp.Index == indexToDelete).AnyAsync(cancel)))
            {
                await
                    targetTable
                    .Where(sp => sp.Index >= indexToDelete)
                    .UpdateAsync(sp => new StudyProtocol
                    {
                        StudyId = sp.StudyId,
                        ProtocolId = sp.ProtocolId,
                        Index = sp.Index - 1
                    });
            }
        }
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(protocol, token: cancel);

        public static Task<int> UpdateDbAsync(this StudyProtocol studyProtocol, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(studyProtocol, token: cancel);

        #endregion

        #region Copy
        public static Protocol Clone(this Protocol protocol, Guid newId)
        {
            var newProtocol = new Protocol
            {
                Id = newId,
                Name = protocol.Name,
                Description = protocol.Description,
            };
            return newProtocol;
        }
        public static async Task CopyScansAndBindNewProtocol(this Protocol protocol, Guid newId, IDataContext db, CancellationToken cancel = default)
        {
            var scans = await protocol.GetScans(db, cancel);
            if (scans != null)
            {

                foreach (var sc in scans)
                {
                    await sc.Scan.CopyAndBindProtocolAsync(Guid.NewGuid(), newId, sc.Index, db, cancel);
                }
            }
        }
        public static async Task CopyReportTemplatesIfExistAndBindNewProtocol(this Protocol protocol, Guid newId, IDataContext db, CancellationToken cancel = default)
        {
            var temp = await protocol.FindReportTemplate(db, cancel);
            if(temp is null)
            {
                return;
            }

            temp.Id = Guid.NewGuid();
            await temp.InsertAndBindProtocolToDbAsync(newId, db, cancel);
        }

        public static async Task<Protocol> CopyAsync(this Protocol protocol, Guid newId, IDataContext db, CancellationToken cancel = default)
        {
            var newProtocol = protocol.Clone(newId);
            await newProtocol.InsertToDbAsync(db, cancel);
            await protocol.CopyScansAndBindNewProtocol(newId, db, cancel);
            await protocol.CopyReportTemplatesIfExistAndBindNewProtocol(newId, db, cancel);
            return newProtocol;
        }
        public static async Task<Protocol> CopyAndBindStudyAsync(this Protocol protocol, Guid newId, Guid studyId, int index, IDataContext db, CancellationToken cancel = default)
        {
            var newProtocol = await protocol.CopyAsync(newId, db, cancel);
            await newProtocol.BindStudyAsync(studyId, index, db, cancel);
            return newProtocol;
        }

        public static async Task<Protocol> CopyAndBindStudyAsLastAsync(this Protocol protocol, Guid newId, Guid studyId, IDataContext db, CancellationToken cancel = default)
        {
            var protocolContext = new ProtocolSchema.DataContext(db);
            var index = await protocolContext.StudyProtocols.GetLastIndexAsync(studyId, cancel);
            return await CopyAndBindStudyAsync(protocol, newId, studyId, index, db, cancel);
        }

        #endregion
        #region GetReportTemplate
        public static async Task<ReportSchema.ReportTemplate> GetReportTemplate(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
        {
            var reportContext = new ReportSchema.DataContext(db);
            var template =
                from protoTemp in reportContext.ProtocolReportTemplates
                where protoTemp.ProtocolId == protocol.Id
                join report in reportContext.ReportTemplates on protoTemp.TemplateId equals report.Id
                select report;
            return await template.SingleAsync(cancel);
        }

        public static async Task<ReportSchema.ReportTemplate?> FindReportTemplate(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
        {
            var reportContext = new ReportSchema.DataContext(db);
            var template =
                from protoTemp in reportContext.ProtocolReportTemplates
                where protoTemp.ProtocolId == protocol.Id
                join report in reportContext.ReportTemplates on protoTemp.TemplateId equals report.Id
                select report;
            return await template.SingleOrDefaultAsync(cancel);
        }

        #endregion

        #region GetScans
        public static async Task<ScanWithIndex.ScanWithIndex[]> GetScans(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
        {
            var scanContext = new ScanSchema.DataContext(db);

            var ps = await scanContext.ProtocolScans.FindByProtocolIdAsync(protocol.Id);

            if (ps == null)
            {
                return new ScanWithIndex.ScanWithIndex[0];
            }

            var scans =
                from os in ps
                join s in scanContext.Scans on os.ScanId equals s.Id
                select new ScanWithIndex.ScanWithIndex { Index = os.Index, Scan = s };


            return await Task.FromResult(scans.ToArray()).WaitAsync(cancel);
        }
        #endregion

        #region Find
        public static IQueryable<StudyProtocol> FindByStudyId(this ITable<StudyProtocol> table, Guid studyId)
            => table.Where(ps => ps.StudyId == studyId);
        public static Task<StudyProtocol[]> FindByStudyIdAsync(this ITable<StudyProtocol> table, Guid studyId, CancellationToken cancel = default)
            => table.Where(ps => ps.StudyId == studyId).ToArrayAsync(cancel);
        #endregion

        #region Delete
        #region StudyProtocol
        public static async Task<int> DeleteDbAsync(this StudyProtocol studyProtocol, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(studyProtocol, token: cancel);
            var protocolContext = new ProtocolSchema.DataContext(db);
            await protocolContext.StudyProtocols.DeleteOneIndexAsync(studyProtocol.StudyId, studyProtocol.Index, cancel);
            return i;
        }

        public static async Task<int> DeleteByProtocolIdAsync(this ITable<StudyProtocol> table, Guid protocolId, CancellationToken cancel = default)
        {
            var targetTable = table.Where(ps => ps.ProtocolId == protocolId);
            var sp = await targetTable.SingleOrDefaultAsync(cancel);
            if (sp != null)
            {
                var i = await targetTable.DeleteAsync(cancel);
                await table.DeleteOneIndexAsync(sp.StudyId, sp.Index, cancel);
                return i;
            }
            return 0;
        }
        public static async Task<int> DeleteByStudyIdAsync(this ITable<StudyProtocol> table, Guid studyId, CancellationToken cancel = default)
        {
            var i = await table.Where(ps => ps.StudyId == studyId).DeleteAsync(cancel);
            await table.ReOrderIndexAsync(studyId, cancel);
            return i;
        }
        #endregion

        #region DisplayableProtocolTemplate
        public static Task<int> DeleteDbAsync(this DisplayableProtocolTemplate protocolTemplate, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(protocolTemplate, token: cancel);

        public static Task<int> DeleteByIdAsync(this ITable<DisplayableProtocolTemplate> table, Guid protocolTemplateId, CancellationToken cancel = default)
            => table.Where(s => s.Id == protocolTemplateId).DeleteAsync(cancel);
        #endregion

        #region CustomProtocolTemplate
        public static Task<int> DeleteDbAsync(this CustomProtocolTemplate protocolTemplate, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(protocolTemplate, token: cancel);

        public static Task<int> DeleteByIdAsync(this ITable<CustomProtocolTemplate> table, Guid protocolTemplateId, CancellationToken cancel = default)
            => table.Where(s => s.Id == protocolTemplateId).DeleteAsync(cancel);

        public static async Task FullDeleteAsync(this CustomProtocolTemplate protocolTemplate, IDataContext db, CancellationToken cancel = default)
        {

            var protocolContext = new ProtocolSchema.DataContext(db);
            await protocolContext.DisplayableProtocolTemplates.DeleteByIdAsync(protocolTemplate.Id, cancel);
            await protocolTemplate.DeleteDbAsync(db, cancel);
            await protocolContext.Protocols.FullDeleteByIdAsync(protocolTemplate.Id, cancel);
        }

        public static async Task FullDeleteAsync(this ITable<CustomProtocolTemplate> table, Guid protocolTemplateId, CancellationToken cancel = default)
        {
            await table.DeleteByIdAsync(protocolTemplateId, cancel);
            var protocolContext = new ProtocolSchema.DataContext(table.DataContext);
            await protocolContext.DisplayableProtocolTemplates.DeleteByIdAsync(protocolTemplateId, cancel);
            await protocolContext.Protocols.FullDeleteByIdAsync(protocolTemplateId, cancel);
        }
        #endregion

        #region Protocol
        public static Task<int> DeleteDbAsync(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(protocol, token: cancel);

        public static Task<int> DeleteByIdAsync(this ITable<Protocol> table, Guid protocolId, CancellationToken cancel = default)
            => table.Where(a => a.Id == protocolId).DeleteAsync(cancel);

        private static async Task ProtocolDeleteRelatedAsync(Guid protocolId, IDataContext db, CancellationToken cancel = default)
        {
            var protocolContext = new ProtocolSchema.DataContext(db);
            await protocolContext.StudyProtocols.DeleteByProtocolIdAsync(protocolId, cancel);

            var scanContext = new ScanSchema.DataContext(db);
            var protocolScans = await scanContext.ProtocolScans.FindByProtocolIdAsync(protocolId, cancel);
            await scanContext.ProtocolScans.DeleteByProtocolIdAsync(protocolId, cancel);

            foreach (var sid in protocolScans.Select(ps => ps.ScanId))
            {
                await scanContext.Scans.FullDeleteByIdAsync(sid, cancel);
            }

            var reportContext = new ReportSchema.DataContext(db);
            var report = await reportContext.ProtocolReportTemplates.Where(r => r.ProtocolId == protocolId).SingleOrDefaultAsync(cancel);
           if(report is not null)
            {
                await report.FullDeleteDbAsync(db, cancel);
            }

        }

        public static async Task FullDeleteDbAsync(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
        {
            await ProtocolDeleteRelatedAsync(protocol.Id, db, cancel);
            await protocol.DeleteDbAsync(db, cancel);
        }

        public static async Task FullDeleteByIdAsync(this ITable<Protocol> table, Guid protocolId, CancellationToken cancel = default)
        {

            await ProtocolDeleteRelatedAsync(protocolId, table.DataContext, cancel);
            await table.DeleteByIdAsync(protocolId, cancel);
        }
        #endregion
        #endregion
    }
}
