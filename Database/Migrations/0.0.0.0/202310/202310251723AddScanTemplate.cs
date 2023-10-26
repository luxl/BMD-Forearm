using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0._202310
{
    [Migration(202310251723)]
    public class _202310251723AddScanTemplate : Migration
    {
        public override void Up()
        {
            Create
                .Table("scan_template")
                .InSchema("scan")
                .WithColumn("id")
                .AsGuid()
                .PrimaryKey();
        }

        public override void Down()
        {
            Delete
                .Table("scan_template")
                .InSchema("scan");
        }
    }
}
