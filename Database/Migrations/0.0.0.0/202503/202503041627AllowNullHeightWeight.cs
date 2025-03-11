using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202503;

[Migration(202503041627)]
public class _202503041627AllowNullHeightWeight:Migration {
    public override void Up()
    {
        // 将patient表中的current_height和current_weight改成nullable
        Alter.Table("patient").InSchema("patient")
            .AlterColumn("current_height").AsFloat().Nullable();
        Alter.Table("patient").InSchema("patient")
            .AlterColumn("current_weight").AsFloat().Nullable();
        
        // 将study表中的patient_height和patient_weight改成nullable
        Alter.Table("study").InSchema("study")
            .AlterColumn("patient_height").AsFloat().Nullable();
        Alter.Table("study").InSchema("study")
            .AlterColumn("patient_weight").AsFloat().Nullable();
    }

    public override void Down()
    {
        // 将patient表中的current_height和current_weight改成not nullable
        Alter.Table("patient").InSchema("patient")
            .AlterColumn("current_height").AsFloat().NotNullable();
        Alter.Table("patient").InSchema("patient")
            .AlterColumn("current_weight").AsFloat().NotNullable();
        // 将study表中的patient_height和patient_weight改成not nullable
        Alter.Table("study").InSchema("study")
            .AlterColumn("patient_height").AsFloat().NotNullable();
        Alter.Table("study").InSchema("study")
            .AlterColumn("patient_weight").AsFloat().NotNullable();
    }
}