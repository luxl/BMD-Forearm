using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202402291703)]
    public class _202402291703AddAvgImageColumn : Migration
    {
        public override void Up()
        {
            Create
                .Column("avg_low_image_id")
                .OnTable("result_energy_image")
                .InSchema("scan")
                .AsGuid()
                .Nullable();

            Create
                .Column("avg_high_image_id")
                .OnTable("result_energy_image")
                .InSchema("scan")
                .AsGuid()
                .Nullable();
        }

        public override void Down()
        {
            Delete
                .Column("avg_low_image_id")
                .FromTable("result_energy_image")
                .InSchema("scan");
            Delete
                .Column("avg_high_image_id")
                .FromTable("result_energy_image")
                .InSchema("scan");
        }
    }
}
