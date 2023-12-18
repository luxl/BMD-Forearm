using FluentMigrator;

namespace Database.Migrations._0._0._0._0;

[Migration(202310110859)]
public class _202310110856AddAnalysisResultPrimaryKey : Migration
{
    public override void Up()
    {
        Create.PrimaryKey("analysis_result_primary_key").OnTable("analysis_result").WithSchema("analysis").Column("id");
    }

    public override void Down()
    {
        Delete.PrimaryKey("analysis_result_primary_key").FromTable("analysis_result").InSchema("analysis").Column("id");
    }
}