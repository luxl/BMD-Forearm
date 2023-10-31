using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202310
{
    [Migration(202310301406)]
    public class _202310301406AddProtocolReportTemplate : Migration
    {
        public override void Up()
        {
            Create
                .Schema("report");

            Create
                .Table("report_template")
                .InSchema("report")
                .WithColumn("id")
                .AsGuid()
                .PrimaryKey()
                .WithColumn("template_json")
                .AsCustom("jsonb")
                .NotNullable();

            Create
                .Table("protocol_report_template")
                .InSchema("report")
                .WithColumn("template_id")
                .AsGuid()
                .PrimaryKey()
                .ForeignKey(null, "report", "report_template", "id")
                .WithColumn("protocol_id")
                .AsGuid()
                .NotNullable()
                .Unique()
                .ForeignKey(null, "protocol", "protocol", "id");
        }

        public override void Down()
        {
            Delete
                .Schema("report");
        }
    }
}
