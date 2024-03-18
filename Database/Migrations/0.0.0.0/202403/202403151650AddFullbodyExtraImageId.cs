using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202403;

[Migration(202403151650)]
public class _202403151650AddFullBodyExtraImageId: Migration {
    public override void Up()
    {
        Alter.Table("result_energy_image").InSchema("scan").AddColumn("fat_image_id").AsGuid().Nullable();
        Alter.Table("result_energy_image").InSchema("scan").AddColumn("lean_image_id").AsGuid().Nullable();
        Alter.Table("result_energy_image").InSchema("scan").AddColumn("bone_png_id").AsGuid().Nullable();
        Alter.Table("result_energy_image").InSchema("scan").AddColumn("tissue_png_id").AsGuid().Nullable();
        Alter.Table("result_energy_image").InSchema("scan").AddColumn("tsu_per_fat_png_id").AsGuid().Nullable();
        Alter.Table("result_energy_image").InSchema("scan").AddColumn("bone_tsu_png_id").AsGuid().Nullable();
    }

    public override void Down()
    {
        Delete.Column("fat_image_id").FromTable("result_energy_image").InSchema("scan");
        Delete.Column("lean_image_id").FromTable("result_energy_image").InSchema("scan");
        Delete.Column("bone_png_id").FromTable("result_energy_image").InSchema("scan");
        Delete.Column("tissue_png_id").FromTable("result_energy_image").InSchema("scan");
        Delete.Column("tsu_per_fat_png_id").FromTable("result_energy_image").InSchema("scan");
        Delete.Column("bone_tsu_png_id").FromTable("result_energy_image").InSchema("scan");
    }
}