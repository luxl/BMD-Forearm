using FluentMigrator;

namespace Database.Migrations._0._0._0._0;

[Migration(202401181053)]
public class _202401181053AddQaScanTable : Migration
{
    public override void Up()
    {
        Create.Table("qa_scan").InSchema("quality_assurance")
            .WithColumn("id").AsGuid().PrimaryKey()
            .WithColumn("scan_id").AsGuid().ForeignKey(null, "scan", "scan", "id");
    }

    public override void Down()
    {
        Delete.Table("qa_scan").InSchema("quality_assurance");
    }
}