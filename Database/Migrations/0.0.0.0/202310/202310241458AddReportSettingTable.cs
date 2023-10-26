using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static DataModel.SystemSchema;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202310241458)]
    public class _202310241458AddReportSettingTable : Migration
    {
        private readonly Guid reportSettingId = Guid.Parse("d5ff2f8a-a21c-4356-94c6-4f42072b540c");
        public override void Up()
        {
            Create
                .Table("report_setting")
                .InSchema("system")
                .WithColumn("id")
                .AsGuid()
                .PrimaryKey()
                .ForeignKey(null, "system", "setting", "id")
                .WithColumn("save_path")
                .AsString()
                .NotNullable();


            Insert
                .IntoTable("setting")
                .InSchema("system")
                .Row(new { id = reportSettingId });

            var defSavePath = Path.Combine($"{Path.GetDirectoryName(System.Reflection.Assembly.GetEntryAssembly().Location)}","reports");
            Directory.CreateDirectory(defSavePath);

            Insert
                .IntoTable("report_setting")
                .InSchema("system")
                .Row(new { id = reportSettingId, save_path = defSavePath });
        }

        public override void Down() 
        {
            Delete
                .FromTable("setting")
                .InSchema("system")
                .Row(new { id = reportSettingId });

            Delete
                .Table("report_setting")
                .InSchema("system");
        }
    }
}
