using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202401
{
    [Migration(202402020944)]
    public class _202402020944SetDefPacsClientSetting : Migration
    {
        public override void Up()
        {
            // 应该加个判定
            Update
                .Table("dicom_setting")
                .InSchema("system")
                .Set(new
                {
                    client_ae_title = "Innoray BMD",
                    client_name = "Innoray BMD"
                }).AllRows();
        }

        public override void Down()
        {
            // 暂时不知道怎么写
        }
    }
}
