using LinqToDB;
using LinqToDB.Mapping;

namespace DataModel
{
    public static partial class ReportSchema
    {
        public partial class DataContext
        {
            private readonly IDataContext _dataContext;
            public ITable<ReportTemplate> ReportTemplates => _dataContext.GetTable<ReportTemplate>();
            public ITable<ProtocolReportTemplate> ProtocolReportTemplates => _dataContext.GetTable<ProtocolReportTemplate>();

            public DataContext(IDataContext dataContext) 
            { 
                _dataContext = dataContext;
            }
        }

        [Table("report_template", Schema = "report")]
        public class ReportTemplate
        {
            [Column("id", IsPrimaryKey = true)] public required Guid Id { get; set; } // uuid
            [Column("template_json", CanBeNull = false, DataType = DataType.BinaryJson)] public required string TemplateJson { get; set; } // jsonb
        }

        [Table("protocol_report_template", Schema = "report")]
        public class ProtocolReportTemplate
        {
            [Column("template_id", IsPrimaryKey = true)] public required Guid TemplateId { get; set; } // uuid
            [Column("protocol_id", CanBeNull = false)] public required Guid ProtocolId { get; set; } // uuid
        }
    }
}
