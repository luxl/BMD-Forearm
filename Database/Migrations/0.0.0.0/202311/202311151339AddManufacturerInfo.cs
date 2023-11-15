using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0._202311
{
    [Migration(202311151339)]
    public class _202311151339AddManufacturerInfo : Migration
    {
        public override void Up()
        {
            Create
                .Column("manufacturer")
                .OnTable("info")
                .InSchema("system")
                .AsString()
                .WithDefaultValue("Innoray");
        }

        public override void Down()
        {
            Delete
                .Column("Manufacturer")
                .FromTable("info")
                .InSchema("system");
        }
    }
}
