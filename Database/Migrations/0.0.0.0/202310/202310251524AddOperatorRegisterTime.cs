using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202310251524)]
    public class _202310251524AddOperatorRegisterTime : Migration
    {
        public override void Up()
        {
            Create
                .Column("registered_at")
                .OnTable("worker")
                .InSchema("user")
                .AsDateTimeOffset()
                .NotNullable()
                .WithDefault(SystemMethods.CurrentUTCDateTime);
        }
        public override void Down()
        {
            Delete
                .Column("registered_at")
                .FromTable("worker")
                .InSchema("user");
        }
    }
}
