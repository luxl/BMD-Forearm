using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202401101524)]
    public class _202401101524SetQA : Migration
    {
        public override void Up()
        {

            Create
                .Column("start_date")
                .OnTable("quality_assurance")
                .InSchema("quality_assurance")
                .AsDateTimeOffset();

            Create
                .Column("end_date")
                .OnTable("result")
                .InSchema("quality_assurance")
                .AsDateTimeOffset()
                ;

            Create
                .Column("result")
                .OnTable("result")
                .InSchema("quality_assurance")
                .AsCustom("jsonb");

            Create
                .Column("path")
                .OnTable("report")
                .InSchema("quality_assurance")
                .AsString();
        }

        public override void Down()
        {
            Delete
                .Column("start_date")
                .FromTable("quality_assurance")
                .InSchema("quality_assurance");

            Delete
                .Column("end_date")
                .FromTable("quality_assurance")
                .InSchema("quality_assurance");

            Delete
                .Column("result")
                .FromTable("result")
                .InSchema("quality_assurance");

            Delete
                .Column("path")
                .FromTable("report")
                .InSchema("quality_assurance");
        }
    }
}
