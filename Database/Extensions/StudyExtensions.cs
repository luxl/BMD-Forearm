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
                from stu in study.StudyProtocols
                join pro in protocolContext.Protocols on stu.ProtocolId equals pro.Id
                select new ProtocolWithIndex.ProtocolWithIndex { 
                    Protocol = pro,
                    Index = stu.Index,
                };
            return protocols.AsQueryable().ToArrayAsync();
        }

        #endregion
    }
}
