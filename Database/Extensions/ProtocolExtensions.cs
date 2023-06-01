using DataModel;
using LinqToDB;
using static DataModel.ProtocolSchema;

namespace ScanWithIndex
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
            => db.InsertAsync(protocol, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this ProtocolTemplate protocolTemplate, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(protocolTemplate, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this StudyProtocol studyProtocol, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(studyProtocol, null, null, null, null, TableOptions.NotSet, cancel);

        // TODO: insert and bind study
        public static async Task InsertAndBindStudyToDbAsync(this Protocol protocol, Guid studyId, int index, IDataContext db, CancellationToken cancel = default)
        {
            await protocol.InsertToDbAsync(db, cancel);
            var studyProtocol = new StudyProtocol
            {
                StudyId = studyId,
                ProtocolId = protocol.Id,
                Index = index,
            };
            await studyProtocol.InsertToDbAsync(db, cancel);
        }

        public static async Task<ProtocolTemplate> AddToTemplate(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
        {
            var copyProtocol = await protocol.CopyAsync(Guid.NewGuid(), db, cancel);

            var template = new ProtocolTemplate
            {
                Id = copyProtocol.Id,
            };

            await template.InsertToDbAsync(db, cancel);
            return template;
        }

        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(protocol, null, null, null, null, TableOptions.NotSet, cancel);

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
        private static async Task CopyScansAndBindNewProtocol(this Protocol protocol, Guid newId, IDataContext db, CancellationToken cancel = default)
        {
            var scans = await protocol.GetScans(db, cancel);

            foreach (var sc in scans)
            {
                await sc.Scan.CopyAndBindProtocolAsync(Guid.NewGuid(), newId, sc.Index, db, cancel);
            }
        }
        public static async Task<Protocol> CopyAsync(this Protocol protocol, Guid newId, IDataContext db, CancellationToken cancel = default)
        {
            var newProtocol = protocol.Clone(newId);
            await newProtocol.InsertToDbAsync(db, cancel);

            await protocol.CopyScansAndBindNewProtocol(newId, db, cancel);

            return newProtocol;
        }
        public static async Task<Protocol> CopyAndBindStudyAsync(this Protocol protocol, Guid newId, Guid studyId, int index, IDataContext db, CancellationToken cancel = default)
        {
            var newProtocol = protocol.Clone(newId);
            await newProtocol.InsertAndBindStudyToDbAsync(studyId, index, db, cancel);

            await protocol.CopyScansAndBindNewProtocol(newId, db, cancel);

            return newProtocol;
        }
        #endregion

        #region GetScans

        public static Task<ScanWithIndex.ScanWithIndex[]> GetScans(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
        {
            var scanContext = new ScanSchema.DataContext(db);
            var scans =
                from os in protocol.ProtocolScans
                join s in scanContext.Scans on os.ScanId equals s.Id
                select new ScanWithIndex.ScanWithIndex { Index = os.Index, Scan = s };
            return scans.AsQueryable().ToArrayAsync(cancel);
        }

        #endregion

        #region Find
        public static Task<StudyProtocol[]> FindByStudyIdAsync(this ITable<StudyProtocol> table, Guid studyId, CancellationToken cancel = default)
            => table.Where(ps => ps.StudyId == studyId).ToArrayAsync(cancel);
        #endregion

        #region Delete
        #region StudyProtocol
        public static Task<int> DeleteDbAsync(this StudyProtocol studyProtocol, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(studyProtocol, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByProtocolIdAsync(this ITable<StudyProtocol> table, Guid protocolId, CancellationToken cancel = default)
            => table.Where(ps => ps.ProtocolId == protocolId).DeleteAsync(cancel);

        public static Task<int> DeleteByScanIdAsync(this ITable<StudyProtocol> table, Guid studyId, CancellationToken cancel = default)
            => table.Where(ps => ps.StudyId == studyId).DeleteAsync(cancel);
        #endregion

        #region ProtocolTemplate
        public static Task<int> DeleteDbAsync(this ProtocolTemplate protocolTemplate, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(protocolTemplate, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByIdAsync(this ITable<ProtocolTemplate> table, Guid protocolTemplateId, CancellationToken cancel = default)
            => table.Where(s => s.Id == protocolTemplateId).DeleteAsync(cancel);

        public static async Task FullDeleteAsync(this ProtocolTemplate protocolTemplate, IDataContext db, CancellationToken cancel = default)
        {
            await protocolTemplate.DeleteDbAsync(db, cancel);
            var protocolContext = new ProtocolSchema.DataContext(db);
            await protocolContext.Protocols.DeleteByIdAsync(protocolTemplate.Id, cancel);
        }

        public static async Task FullDeleteAsync(this ITable<ProtocolTemplate> table, Guid protocolTemplateId, IDataContext db, CancellationToken cancel = default)
        {
            await table.DeleteByIdAsync(protocolTemplateId, cancel);
            var protocolContext = new ProtocolSchema.DataContext(db);
            await protocolContext.Protocols.DeleteByIdAsync(protocolTemplateId, cancel);
        }
        #endregion

        #region Protocol
        public static Task<int> DeleteDbAsync(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(protocol, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByIdAsync(this ITable<Protocol> table, Guid protocolId, CancellationToken cancel = default)
            => table.Where(a => a.Id == protocolId).DeleteAsync(cancel);

        private static async Task ProtocolDeleteRelatedAsync(Guid protocolId, IDataContext db, CancellationToken cancel = default)
        {
            var scanContext = new ScanSchema.DataContext(db);
            var protocolScans = await scanContext.ProtocolScans.FindByProtocolIdAsync(protocolId, cancel);
            await scanContext.ProtocolScans.DeleteByProtocolIdAsync(protocolId, cancel);

            foreach(var sid in protocolScans.Select(ps => ps.ScanId)) 
            {
                await scanContext.Scans.FullDeleteByIdAsync(sid, db, cancel);
            }
        }

        public static async Task FullDeleteDbAsync(this Protocol protocol, IDataContext db, CancellationToken cancel = default)
        {
            await ProtocolDeleteRelatedAsync(protocol.Id, db, cancel);
            await protocol.DeleteDbAsync(db, cancel);
        }

        public static async Task FullDeleteByIdAsync(this ITable<Protocol> table, Guid protocolId, IDataContext db, CancellationToken cancel = default)
        {
            await ProtocolDeleteRelatedAsync(protocolId, db, cancel);
            await table.DeleteByIdAsync(protocolId, cancel);
        }
        #endregion
        #endregion
    }
}
