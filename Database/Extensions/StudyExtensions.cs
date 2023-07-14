using DataModel;
using LinqToDB;

namespace ProtocolWithIndex
{
    public record ProtocolWithIndex
    {
        public required ProtocolSchema.Protocol Protocol { get; init; }
        public required int Index { get; init; }
    }
}
namespace DataModel
{
    public static partial class StudySchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Study study, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(study, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Study study, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(study, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region Copy

        public static async Task<Study> CopyAsync(this Study study, Study newStudy, IDataContext db, CancellationToken cancel = default)
        {
            await newStudy.InsertToDbAsync(db, cancel);

            var protocols = await study.GetProtocols(db, cancel);

            foreach (var pro in protocols)
            {
                await pro.Protocol.CopyAndBindStudyAsync(Guid.NewGuid(), newStudy.Id, pro.Index, db, cancel);
            }

            return newStudy;
        }
        #endregion

        #region GetScans

        public static Task<ProtocolWithIndex.ProtocolWithIndex[]> GetProtocols(this Study study, IDataContext db, CancellationToken cancel = default)
        {
            var protocolContext = new ProtocolSchema.DataContext(db);
            var protocols =
                from stu in protocolContext.StudyProtocols.FindByStudyId(study.Id)
                join pro in protocolContext.Protocols on stu.ProtocolId equals pro.Id
                select new ProtocolWithIndex.ProtocolWithIndex { 
                    Protocol = pro,
                    Index = stu.Index,
                };
            return protocols.AsQueryable().ToArrayAsync();
        }

        #endregion

        #region Find 
        public static Task<Study[]> FindByPatientIdAsync(this ITable<Study> table, Guid patientId, CancellationToken cancel = default)
            => table.Where(ps => ps.PatientId == patientId).ToArrayAsync(cancel);
        #endregion

        #region AddProtocol 
        public static Task AddUnexistedProtocolAsFirstAsync(this Study study, ProtocolSchema.Protocol protocol, IDataContext db, CancellationToken cancel = default)
            => protocol.InsertAndBindStudyAsFirstToDbAsync(study.Id, db, cancel);

        public static Task AddUnexistedProtocolAsLastAsync(this Study study, ProtocolSchema.Protocol protocol, IDataContext db, CancellationToken cancel = default)
            => protocol.InsertAndBindStudyAsLastToDbAsync(study.Id, db, cancel);

        public static Task AddUnexistedProtocolAsync(this Study study, int index, ProtocolSchema.Protocol protocol, IDataContext db, CancellationToken cancel = default)
            => protocol.InsertAndBindStudyToDbAsync(study.Id, index, db, cancel);

        public static Task AddExistedProtocolAsFirstAsync(this Study study, ProtocolSchema.Protocol protocol, IDataContext db, CancellationToken cancel = default)
            => protocol.BindStudyToDbAsync(study.Id, 1, db, cancel);

        public static Task AddExistedProtocolAsLastAsync(this Study study, ProtocolSchema.Protocol protocol, IDataContext db, CancellationToken cancel = default)
            => protocol.BindStudyAsLastProtocolToDbAsync(study.Id, db, cancel);

        public static Task AddExistedProtocolAsync(this Study study, int index, ProtocolSchema.Protocol protocol, IDataContext db, CancellationToken cancel = default)
            => protocol.BindStudyToDbAsync(study.Id, index, db, cancel);

        #endregion

        #region Delete
        #region Study
        public static Task<int> DeleteDbAsync(this Study study, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(study, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByIdAsync(this ITable<Study> table, Guid studyId, CancellationToken cancel = default)
            => table.Where(s => s.Id == studyId).DeleteAsync(cancel);

        private static async Task StudyDeleteRelatedAsync(Guid studyId, IDataContext db, CancellationToken cancel = default)
        {
            var protocolContext = new ProtocolSchema.DataContext(db);
            var studyProtocols = await protocolContext.StudyProtocols.FindByStudyIdAsync(studyId, cancel);

            //await protocolContext.StudyProtocols.DeleteByScanIdAsync(studyId, db, cancel);
            foreach(var pid in studyProtocols.Select(sp => sp.ProtocolId))
            {
                await protocolContext.Protocols.FullDeleteByIdAsync(pid, cancel);
            }

            var processContext = new ProcessSchema.DataContext(db);
            await processContext.StudyProcesses.FullDeleteByStudyIdAsync(studyId,db,cancel);
        }

        public static async Task FullDeleteDbAsync(this Study study, IDataContext db, CancellationToken cancel = default)
        {
            await StudyDeleteRelatedAsync(study.Id, db, cancel);
            await study.DeleteDbAsync(db, cancel);
        }

        public static async Task FullDeleteByIdAsync(this ITable<Study> table, Guid studyId, CancellationToken cancel = default)
        {
            await StudyDeleteRelatedAsync(studyId, table.DataContext, cancel);
            await table.DeleteByIdAsync(studyId, cancel);
        }
        #endregion
        #endregion
    }
}
