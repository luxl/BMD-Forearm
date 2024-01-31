using FluentMigrator;

namespace Database.Migrations._20240128;

[Migration(202401281526)]
public class _202401281526AddQaTableScan : Migration
{
    public override void Up()
    {
        Create.Table("qa_table_scan").InSchema("quality_assurance")
            .WithColumn("id").AsGuid().PrimaryKey().ForeignKey(null, "quality_assurance", "quality_assurance", "id")
            .WithColumn("scan_id").AsGuid().ForeignKey(null, "scan", "scan", "id");
        Create.Table("qa_table_scan_result").InSchema("quality_assurance")
            .WithColumn("id").AsGuid().PrimaryKey().ForeignKey(null, "quality_assurance", "quality_assurance", "id")
            .WithColumn("end_date").AsDateTimeOffset()
            .WithColumn("data_bin").AsBinary();
    }

    public override void Down()
    {
        Delete.Table("qa_table_scan").InSchema("quality_assurance");
        Delete.Table("qa_table_scan_result").InSchema("quality_assurance");
    }
}