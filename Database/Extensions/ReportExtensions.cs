using LinqToDB;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static DataModel.ReportSchema;

namespace DataModel
{
    public static class ReportExtensions
    {
        #region Instert
        public static Task<int> InsertToDbAsync(this ReportTemplate report, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(report, token: cancel);

        public static Task<int> InsertToDbAsync(this ProtocolReportTemplate report, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(report, token: cancel);

        private static async Task BindProtocolAsync(Guid reportId, Guid protocolId, IDataContext db, CancellationToken cancel = default)
        {
            var protocolReportTemplate = new ProtocolReportTemplate
            {
                TemplateId = reportId,
                ProtocolId = protocolId,
            };
            await protocolReportTemplate.InsertToDbAsync(db, cancel);
        }

        private static async Task BindProtocolAsync(this ReportTemplate report, Guid protocolId, IDataContext db, CancellationToken cancel = default)
        {
            await BindProtocolAsync(report.Id, protocolId, db, cancel);
        }
        public static async Task InsertAndBindProtocolToDbAsync(this ReportTemplate report, Guid protocolId, IDataContext db, CancellationToken cancel = default)
        {
            await report.InsertToDbAsync(db, cancel);
            await report.BindProtocolAsync(protocolId, db, cancel);
        }
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this ReportTemplate report, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(report, token: cancel);

        public static Task<int> UpdateDbAsync(this ProtocolReportTemplate report, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(report, token: cancel);
        #endregion

        #region Delete
        public static Task<int> DeleteDbAsync(this ReportTemplate report, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(report, token: cancel);
        public static Task<int> DeleteDbAsync(this ProtocolReportTemplate report, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(report, token: cancel);

        public static async Task<int> FullDeleteDbAsync(this ReportTemplate report, IDataContext db, CancellationToken cancel = default)
        {
            var context = new ReportSchema.DataContext(db);
            await context.ProtocolReportTemplates.Where(r => r.TemplateId == report.Id).DeleteAsync(cancel);
            return await report.DeleteDbAsync(db,cancel);
        }

        public static async Task<int> FullDeleteDbAsync(this ProtocolReportTemplate report, IDataContext db, CancellationToken cancel = default)
        {
            var context = new ReportSchema.DataContext(db);

            await report.DeleteDbAsync(db,cancel);
            return await context.ReportTemplates.Where(r => r.Id == report.TemplateId).DeleteAsync(cancel);
        }

        #endregion
    }
}
