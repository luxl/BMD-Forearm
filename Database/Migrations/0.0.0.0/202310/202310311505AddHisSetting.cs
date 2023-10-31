using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0._202310
{
    [Migration(202310311505)]
    public class _202310311505AddHisSetting : Migration
    {
        private readonly Guid hisSettingId = Guid.Parse("b88df66b-19f0-419b-8336-cc5543c3531a");
        public override void Up()
        {
            Create
                .Column("connection_string")
                .OnTable("his_setting")
                .InSchema("system")
                .AsString()
                .Nullable();

            Insert
                .IntoTable("setting")
                .InSchema("system")
                .Row(new { id = hisSettingId });

            Insert
                .IntoTable("his_setting")
                .InSchema("system")
                .Row(new
                {
                    id = hisSettingId,
                });
        }

        public override void Down()
        {
            Delete
                .FromTable("his_setting")
                .Row(new { id = hisSettingId });
            Delete
                .FromTable("setting")
                .Row (new { id = hisSettingId });
            Delete
                .Column("connection_string")
                .FromTable("his_setting")
                .InSchema("system");
        }

    }
}
