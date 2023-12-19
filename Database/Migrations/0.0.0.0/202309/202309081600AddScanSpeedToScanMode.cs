using FluentMigrator;
using LinqToDB;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0._202309
{
    [Migration(202309081600)]
    public class _202309081600AddScanSpeedToScanMode : Migration
    {
        public override void Up()
        {
            Create
                .Column("scan_speed_mm_per_sec")
                .OnTable("scan_mode")
                .InSchema("scan")
                .AsDouble()
                .NotNullable();
        }
        public override void Down()
        {
            Delete
                .Column("scan_speed_mm_per_sec")
                .FromTable("scan_mode")
                .InSchema("scan");
        }
    }
}
