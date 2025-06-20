using System.Globalization;
using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202506;

[Migration(202506191633)]
public class _202506191633AddArmLength: Migration {
    public override void Up()
    {
        // 在 study 表中添加 patient_armlength 列
        Create
        .Column("patient_armlength")
        .OnTable("study")
        .InSchema("study")
        .AsDouble() // 假设使用 double 类型存储长度值
        .Nullable(); // 允许为空，可根据需要调整

        // 在 patient 表中添加 current_armlength 列
        Create
            .Column("current_armlength")
            .OnTable("patient")
            .InSchema("patient")
            .AsDouble()
            .Nullable(); 
                
        }

    public override void Down()
    {
        
        Delete
            .Column("patient_armlength")
            .FromTable("study")
            .InSchema("study");

 
        Delete
            .Column("current_armlength")
            .FromTable("patient")
            .InSchema("patient");
                
                
        }
}