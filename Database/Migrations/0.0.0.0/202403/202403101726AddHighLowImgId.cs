using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202403;

[Migration(202403101726)]
public class _202403101726AddHighLowImgId: Migration {
    public override void Up()
    {
        Create.Column("high_img_id").OnTable("result_energy_image").InSchema("scan").AsGuid().Nullable();
        Create.Column("low_img_id").OnTable("result_energy_image").InSchema("scan").AsGuid().Nullable();
    }

    public override void Down()
    {
        Delete.Column("high_img_id").FromTable("result_energy_image").InSchema("scan");
        Delete.Column("low_img_id").FromTable("result_energy_image").InSchema("scan");
    }
}