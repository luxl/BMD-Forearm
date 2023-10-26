using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202310071746)]
    public class _202310071746FixAnalyzeOperator : Migration
    {
        public override void Up()
        {
            Delete
                .ForeignKey("analysis_operator_id_fkey")
                .OnTable("analysis")
                .InSchema("analysis");
                
        }

        public override void Down()
        {
            Create
                .ForeignKey("analysis_operator_id_fkey")
                .FromTable("analysis") 
                .InSchema("analysis")
                .ForeignColumn("operator_id")
                .ToTable("operator")
                .InSchema("user")
                .PrimaryColumn("id");
        }
    }
}
