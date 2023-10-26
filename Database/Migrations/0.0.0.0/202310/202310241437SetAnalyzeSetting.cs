using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202310241437)]
    public class _202310241437SetAnalyzeSetting : Migration
    {
        private readonly Guid analyzeSettingId = Guid.Parse("33c73338-eba5-424c-9a08-91f33a6a7fd1");
        public override void Up()
        {
            Rename
                .Table("analyse_result_setting")
                .InSchema("system")
                .To("analyze_setting")
                .InSchema("system");

            Create
                .Column("aha_result")
                .OnTable("analyze_setting")
                .InSchema("system")
                .AsBoolean()
                .NotNullable();

            Create
                .Column("orthopedic_hip_enhancement_analysis")
                .OnTable("analyze_setting")
                .InSchema("system")
                .AsBoolean()
                .NotNullable();

            Create
                .Column("body_composition_imaging")
                .OnTable("analyze_setting")
                .InSchema("system")
                .AsBoolean()
                .NotNullable();

            Insert
                .IntoTable("setting")
                .InSchema("system")
                .Row(new { id = analyzeSettingId });

            Insert
                .IntoTable("analyze_setting")
                .InSchema("system")
                .Row(new
                {
                    id = analyzeSettingId,
                    aha_result = false,
                    orthopedic_hip_enhancement_analysis = false,
                    body_composition_imaging = false
                });
        }
        public override void Down()
        {
            Delete
            .FromTable("analyze_setting")
            .InSchema("system")
            .Row(new { id = analyzeSettingId });

            Delete
                .Column("body_composition_imaging")
                .Column("orthopedic_hip_enhancement_analysis")
                .Column("aha_result")
                .FromTable("analyze_setting")
                .InSchema("system");

            Delete
                .FromTable("setting")
                .InSchema("system")
                .Row(new { id = analyzeSettingId });

            Rename
                .Table("analyze_setting")
                .InSchema("system")
                .To("analyse_result_setting")
                .InSchema("system");
        }
    }
}
