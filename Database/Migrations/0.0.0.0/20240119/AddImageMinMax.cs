using FluentMigrator;

namespace Database.Migrations._0._0._0._0;

[Migration(202401191450)]
public class AddImageMinMax: Migration
{
    public override void Up()
    {
        Create.Table("image_min_max").InSchema("image").WithColumn("id").AsGuid()
            .PrimaryKey().ForeignKey(null, "image", "image", "id")
            .WithColumn("min").AsDouble().NotNullable()
            .WithColumn("max").AsDouble().NotNullable();
    }

    public override void Down()
    {
        Delete.Table("image_min_max").InSchema("image");
    }
}