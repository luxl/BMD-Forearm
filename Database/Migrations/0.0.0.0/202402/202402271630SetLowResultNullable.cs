using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202402271630)]
    public class _202402271630SetLowResultNullable : Migration
    {
        public override void Up()
        {
            Alter
                .Column("low_energy_image_id")
                .OnTable("result_energy_image")
                .InSchema("scan")
                .AsGuid()
                .Nullable();
        }

        public override void Down()
        {
            Alter
                .Column("low_energy_image_id")
                .OnTable("result_energy_image")
                .InSchema("scan")
                .AsGuid()
                .NotNullable();
        }
    }
}
