using FluentMigrator;

namespace Database.Migrations._0._0._0._0;

[Migration(202401191052)]
public class AddImageDataType: Migration
{
    public override void Up()
    {
        Insert.IntoTable("data_type").InSchema("image").Row(new { data_type = "<f4" });
    }

    public override void Down()
    {
        Delete.FromTable("data_type").InSchema("image").Row(new { data_type = "<f4" });
    }
}