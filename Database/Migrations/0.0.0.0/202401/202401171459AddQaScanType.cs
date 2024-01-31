using FluentMigrator;

namespace Database.Migrations._0._0._0._0;

[Migration(202401171459)]
public class _202401171459AddQaScanType: Migration {
    public override void Up()
    {
        Insert.IntoTable("type").InSchema("scan").Row(new {type = "QAPhantom"});
    }

    public override void Down()
    {
        Delete.FromTable("type").InSchema("scan").Row(new { type = "QAPhantom" });
    }
}