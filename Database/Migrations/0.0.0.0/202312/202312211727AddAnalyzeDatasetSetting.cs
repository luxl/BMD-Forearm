using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0._202312
{
    [Migration(202312211727)]
    public class _202312211727AddAnalyzeDatasetSetting : Migration
    {
        public override void Up()
        {
            Create
                .Table("available_race_dataset")
                .InSchema("system")
                .WithColumn("race_dataset")
                .AsFixedLengthString(256)
                .PrimaryKey();

            Insert
                .IntoTable("available_race_dataset")
                .InSchema("system")
                .Row(new
                {
                    race_dataset = "chinese_2023"
                })
                .Row(new
                {
                    race_dataset = "def_asia"
                })
                .Row(new
                {
                    race_dataset = "def_american-european"
                })
                .Row(new
                {
                    race_dataset = "def_africa"
                });

            Create
                .Column("race_dataset")
                .OnTable("analyze_setting")
                .InSchema("system")
                .AsString()
                .ForeignKey(null, "system", "available_race_dataset", "race_dataset")
                .WithDefaultValue("chinese_2023");

            Delete
                .DefaultConstraint()
                .OnTable("analyze_setting")
                .InSchema("system")
                .OnColumn("race_dataset");
        }
        public override void Down()
        {
            Delete
                .Column("race_dataset")
                .FromTable("analyze_setting")
                .InSchema("system");

            Delete
                .Table("available_race_dataset")
                .InSchema("system");
        }
    }
}
