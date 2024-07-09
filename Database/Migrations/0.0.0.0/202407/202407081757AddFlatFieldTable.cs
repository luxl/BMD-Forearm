using FluentMigrator;

namespace Database.Migrations._202407;

[Migration(202407081757)]
public class _202407081757AddFlatFieldTable: AutoReversingMigration {
    public override void Up()
    {
        Create.Table("flat_field_scan_result").InSchema("quality_assurance")
            .WithColumn("id").AsGuid().PrimaryKey()
            .WithColumn("is_default").AsBoolean().NotNullable()
            .WithColumn("dark_data").AsBinary().Nullable()
            .WithColumn("light_low_energy_data").AsBinary().Nullable()
            .WithColumn("light_high_energy_data").AsBinary().Nullable()
            .WithColumn("start_time").AsDateTimeOffset().NotNullable()
            .WithColumn("end_time").AsDateTimeOffset().Nullable();

        Create.Table("current_used_flat_field").InSchema("quality_assurance")
            .WithColumn("id").AsGuid().PrimaryKey()
            .ForeignKey("flat_field_scan", "quality_assurance", "flat_field_scan_result", "id");
    }
}