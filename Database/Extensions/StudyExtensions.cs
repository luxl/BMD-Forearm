using DataModel;
using LinqToDB;
using static DataModel.PatientSchema;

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
                from stu in study.StudyProtocols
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
            await protocolContext.StudyProtocols.DeleteByScanIdAsync(studyId, cancel);
            foreach(var pid in studyProtocols.Select(sp => sp.ProtocolId))
            {
                await protocolContext.Protocols.FullDeleteByIdAsync(pid, db, cancel);
            }
        }

        public static async Task FullDeleteDbAsync(this Study study, IDataContext db, CancellationToken cancel = default)
        {
            await StudyDeleteRelatedAsync(study.Id, db, cancel);
            await study.DeleteDbAsync(db, cancel);
        }

        public static async Task FullDeleteByIdAsync(this ITable<Study> table, Guid studyId, IDataContext db, CancellationToken cancel = default)
        {
            await StudyDeleteRelatedAsync(studyId, db, cancel);
            await table.DeleteByIdAsync(studyId, cancel);
        }
        #endregion
        #endregion
    }
}
