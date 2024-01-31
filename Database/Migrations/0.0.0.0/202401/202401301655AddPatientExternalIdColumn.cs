using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0._202401
{
    [Migration(202401301655)]
    public class _202401301655AddPatientExternalIdColumn : Migration
    {
        public override void Up()
        {
            Create
                .Column("external_id")
                .OnTable("patient")
                .InSchema("patient")
                .AsFixedLengthString(30)
                .Unique()
                .WithDefault(SystemMethods.CurrentDateTime);

            Delete
                .DefaultConstraint()
                .OnTable("patient")
                .InSchema("patient")
                .OnColumn("external_id");
        }

        public override void Down()
        {
            Delete
                .Column("external_id")
                .FromTable("patient")
                .InSchema("patient");
        }
    }
}
