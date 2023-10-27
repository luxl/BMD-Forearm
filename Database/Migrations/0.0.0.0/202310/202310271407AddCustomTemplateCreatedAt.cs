using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0._202310
{
    [Migration(202310271407)]
    public class _202310271407AddCustomTemplateCreatedAt : Migration
    {
        public override void Up()
        {
            Create
                .Column("created_at")
                .OnTable("custom_protocol_template")
                .InSchema("protocol")
                .AsDateTimeOffset()
                .NotNullable()
                .WithDefaultValue(DateTimeOffset.UtcNow);

            Delete
                .DefaultConstraint()
                .OnTable("custom_protocol_template")
                .InSchema("protocol")
                .OnColumn("created_at");
        }
        public override void Down()
        {
            Delete
                .Column("created_at")
                .FromTable("custom_protocol_template")
                .InSchema("protocl");
        }
    }
}
