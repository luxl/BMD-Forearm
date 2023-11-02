using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202310
{
    [Migration(202310311515)]
    public class _202310311515AddDicomSetting : Migration
    {
        public readonly Guid dicomSettingId = Guid.Parse("e32ecc28-d901-4308-b363-ef8a2a907389");
        public override void Up()
        {
            Create
                .Column("dicom_save_path")
                .OnTable("dicom_setting")
                .InSchema("system")
                .AsString()
                .NotNullable();

            Insert
                .IntoTable("setting")
                .InSchema("system")
                .Row(new { id = dicomSettingId });

            var defSavePath = Path.Combine($"{Path.GetDirectoryName(System.Reflection.Assembly.GetEntryAssembly().Location)}", "dicoms");
            Directory.CreateDirectory(defSavePath);

            Insert
                .IntoTable("dicom_setting")
                .InSchema("system")
                .Row(new
                {
                    id = dicomSettingId,
                    dicom_save_path = defSavePath
                });
        }

        public override void Down()
        {
            Delete
                .FromTable("dicom_setting")
                .InSchema("system")
                .Row(new { id = dicomSettingId });
            Delete
                .FromTable("setting")
                .InSchema("system")
                .Row(new { id = dicomSettingId });
            Delete
                .Column("dicom_save_path")
                .FromTable("dicom_setting")
                .InSchema("system");
        }
    }
}
