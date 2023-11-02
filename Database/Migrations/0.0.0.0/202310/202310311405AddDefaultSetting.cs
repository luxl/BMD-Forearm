using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202310
{
    [Migration(202310311405)]
    public class _202310311405AddDefaultSetting : Migration
    {
        private readonly Guid defaultSettingId = Guid.Parse("997aa8ca-d736-4803-91fd-fcd3ae44b06e");
        public override void Up()
        {
            Create
                .Column("hospital_name")
                .OnTable("default_setting")
                .InSchema("system")
                .AsString()
                .Nullable();

            Create
                .Column("qa_auto_print_report")
                .OnTable("default_setting")
                .InSchema("system")
                .AsBoolean()
                .NotNullable();

            Create
                .Column("qa_auto_save_log")
                .OnTable("default_setting")
                .InSchema("system")
                .AsBoolean()
                .NotNullable();

            Create
                .Column("qa_log_save_path")
                .OnTable("default_setting")
                .InSchema("system")
                .AsString()
                .Nullable();

            Insert
                .IntoTable("setting")
                .InSchema("system")
                .Row(new
                {
                    id = defaultSettingId
                });

            Insert
                .IntoTable("available_language")
                .InSchema("system")
                .Row(new
                {
                    language = "chinese simplified"
                });

            var defSavePath = Path.Combine($"{Path.GetDirectoryName(System.Reflection.Assembly.GetEntryAssembly().Location)}", "qa_log");
            Directory.CreateDirectory(defSavePath);

            Insert
                .IntoTable("default_setting")
                .InSchema("system")
                .Row(new
                {
                    id = defaultSettingId,
                    language = "chinese simplified",
                    qa_auto_print_report = false,
                    qa_auto_save_log = false,
                    qa_log_save_path = defSavePath
                });
        }

        public override void Down()
        {
            Delete
                .FromTable("default_setting")
                .InSchema("system")
                .Row(new { id = defaultSettingId });

            Delete
                .FromTable("available_language")
                .InSchema("system")
                .Row(new
                {
                    language = "chinese simplified"
                });

            Delete
                .FromTable("setting")
                .InSchema("system")
                .Row(new { id = defaultSettingId });
            Delete
                .Column("qa_log_save_path")
                .Column("qa_auto_save_log")
                .Column("qa_auto_print_report")
                .Column("hospital_name")
                .FromTable("default_setting")
                .InSchema("system");
        }

    }
}
