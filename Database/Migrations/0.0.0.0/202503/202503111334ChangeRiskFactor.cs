using System.Text.Json;
using System.Text.Json.Serialization;
using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202503;

    
[JsonPolymorphic(TypeDiscriminatorPropertyName = "Kind")]
[JsonDerivedType(typeof(DbRiskFactorsV1), nameof(DbRiskFactorsV1))]
public record DbRiskFactors{}

public record DbRiskFactorsV1: DbRiskFactors
{
    public required bool ChronicAlcoholism { get; init; }  // 酒
    public required bool ParentFracturedHip { get; init; } // 家族病史，父母髋部骨折
    public required bool Glucocorticoids { get; init; } // 糖皮质激素
    public required bool PreviousFracture { get; init; } // 骨折史
    public required bool SecondaryOsteoporosis { get; init; } // 继发性骨质疏松
    public required bool RheumatoidArthritis { get; init; } // 风湿性关节炎
    public required bool CurrentSmoking { get; init; } // 吸烟者
}

[Migration(202503111334)]
public class _202503111334ChangeRiskFactor: Migration {
    public override void Up()
    {
        // 删除原来的各种risk列，然后创建一个新的risk_factors列，类型为jsonb
        Delete.Column("lumbar_spine_fracture")
            .Column("hip_joint_fracture")
            .Column("forearm_fracture")
            .Column("excessive_smoking")
            .Column("chronic_alcoholism")
            .Column("frequent_carbonated_drinks")
            .Column("often_stay_up_late")
            .Column("menopausal_women")
            .Column("exercise_regularly")
            .Column("long_term_coffee_intake")
            .Column("use_hormone_drugs")
            .FromTable("risk_factor").InSchema("patient");
        Create.Column("risk_factors").OnTable("risk_factor").InSchema("patient").AsCustom("jsonb").Nullable();
        // 将risk_factor列全部填充为DbRiskFactorsV1的默认值
        var defaultRisks = new DbRiskFactorsV1
        {
            ChronicAlcoholism = false,
            ParentFracturedHip = false,
            Glucocorticoids = false,
            PreviousFracture = false,
            SecondaryOsteoporosis = false,
            RheumatoidArthritis = false,
            CurrentSmoking = false,
        };
        var json = JsonSerializer.Serialize<DbRiskFactors>(defaultRisks, new JsonSerializerOptions(){PropertyNamingPolicy = null});
        Update.Table("risk_factor").InSchema("patient").Set(new { risk_factors = json }).AllRows();
        // 设置risk_factors列为非空
        Alter.Column("risk_factors").OnTable("risk_factor").InSchema("patient").AsCustom("jsonb").NotNullable();
    }

    public override void Down()
    {
        
    }
}