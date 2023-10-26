using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0._202310
{
    [Migration(202310261021)]
    public class _202310261021AddWorkerIsDeletedColumn : Migration
    {
        public override void Up()
        {
            Create
                .Column("is_deleted")
                .OnTable("worker")
                .InSchema("user")
                .AsBoolean()
                .WithDefaultValue(false);

            Delete
                .DefaultConstraint()
                .OnTable("worker")
                .InSchema("user")
                .OnColumn("is_deleted");
        }

        public override void Down()
        {
            Delete
                .Column("is_deleted")
                .FromTable("worker")
                .InSchema("user");
        }
    }
}
