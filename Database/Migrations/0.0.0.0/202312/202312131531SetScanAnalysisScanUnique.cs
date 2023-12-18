using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202312
{
    [Migration(202312131531)]
    public class _202312131531SetScanAnalysisScanUnique : Migration
    {
        public override void Up()
        {
            Create
                .UniqueConstraint()
                .OnTable("scan_analysis")
                .WithSchema("analysis")
                .Column("scan_id");
        }
        public override void Down()
        {
            Delete
                .UniqueConstraint()
                .FromTable("scan_analysis")
                .InSchema("analysis")
                .Column("scan_id");
        }
    }
}
