using FluentMigrator;

namespace Database.Migrations._202411;

[Migration(202411121741)]
public class _202411121741AddLedLightLevel: Migration {
    public override void Up()
    {
        Create.Table("led_light_level").InSchema("system")
            .WithColumn("level").AsInt32().NotNullable();
        Insert.IntoTable("led_light_level").InSchema("system")
            .Row(new { level = 80 });
    }

    public override void Down()
    {
        Delete.Table("led_light_level").InSchema("system");
    }
}