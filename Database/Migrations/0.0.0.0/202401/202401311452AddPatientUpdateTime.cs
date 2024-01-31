using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0._202401
{
    [Migration(202401311452)]
    public class _202401311452AddPatientUpdateTime : Migration
    {
        public override void Up()
        {
            Create
                .Column("update_time")
                .OnTable("patient")
                .InSchema("patient")
                .AsDateTimeOffset()
                .WithDefault(SystemMethods.CurrentDateTimeOffset);

            Delete
                .DefaultConstraint()
                .OnTable("patient")
                .InSchema("patient")
                .OnColumn("update_time");
        }

        public override void Down()
        {
            Delete
                .Column("update_time")
                .FromTable("patient")
                .InSchema("patient");
        }
    }
}
