using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0._202311
{
    [Migration(202311151157)]
    public class _202311151157CorrectTypo : Migration
    {
        public override void Up()
        {
            Rename
                .Column("patient_high")
                .OnTable("study")
                .InSchema("study")
                .To("patient_height");
        }

        public override void Down()
        {
            Rename
                .Column("patient_height")
                .OnTable("study")
                .InSchema("study")
                .To("patient_high");
        }
    }
}
