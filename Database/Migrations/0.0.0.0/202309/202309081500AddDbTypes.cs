using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202309081500)]

    public class _202309081500AddDbTypes : Migration
    {
        public override void Up()
        {
            Insert
                .IntoTable("type")
                .InSchema("scan")
                .Row(new { type = "OrthostaticSpine" })
                .Row(new { type = "LeftFemur" })
                .Row(new { type = "RightFemur" })
                //.Row(new { type = "BiFemur" })
                .Row(new { type = "AtypicalFemurFracture" })
                .Row(new { type = "LeftForearm" })
                .Row(new { type = "RightForearm" })
                .Row(new { type = "FullBody" })
                .Row(new { type = "LateralSpine" })
                .Row(new { type = "Kid" })
                .Row(new { type = "SmallAnimal" })
                .Row(new { type = "LeftHand" })
                .Row(new { type = "RightHand" })
                .Row(new { type = "LeftOrthopedicHip" })
                .Row(new { type = "RightOrthopedicHip" })
                .Row(new { type = "LeftOrthopedicKnee" })
                .Row(new { type = "RightOrthopedicKnee" });

            Insert
                .IntoTable("sex")
                .InSchema("patient")
                .Row(new { sex = "Male" })
                .Row(new { sex = "Female" })
                .Row(new { sex = "Other" });

            Insert
                .IntoTable("race")
                .InSchema("patient")
                .Row(new { race = "White" })
                .Row(new { race = "Yellow" })
                .Row(new { race = "Black" });

            Insert
                .IntoTable("roi_type")
                .InSchema("image")
                .Row(new { roi_type = "Test" });

            Insert
                .IntoTable("data_type")
                .InSchema("image")
                .Row(new { data_type = "<i2" })
                .Row(new { data_type = "?" });
            Insert
                .IntoTable("blob_type")
                .InSchema("storage")
                .Row(new { type = "HQLImage" })
                .Row(new { type = "Unknown" });
            Insert
                .IntoTable("type")
                .InSchema("analysis")
                .Row(new { type = "Test" });
        }

        public override void Down()
        {
            Delete
                .FromTable("type")
                .InSchema("scan")
                .Row(new { type = "OrthostaticSpine" })
                .Row(new { type = "LeftFemur" })
                .Row(new { type = "RightFemur" })
                //.Row(new { type = "BiFemur" })
                .Row(new { type = "AtypicalFemurFracture" })
                .Row(new { type = "Forearm" })
                .Row(new { type = "FullBody" })
                .Row(new { type = "LateralSpine" })
                .Row(new { type = "Kid" })
                .Row(new { type = "SmallAnimal" })
                .Row(new { type = "Hand" })
                .Row(new { type = "OrthopedicHip" })
                .Row(new { type = "OrthopedicKnee" });

            Delete
                .FromTable("sex")
                .InSchema("patient")
                .Row(new { sex = "Male" })
                .Row(new { sex = "Female" })
                .Row(new { sex = "Other" });

            Delete
                .FromTable("race")
                .InSchema("patient")
                .Row(new { race = "White" })
                .Row(new { race = "Yellow" })
                .Row(new { race = "Black" });

            Delete
                .FromTable("roi_type")
                .InSchema("image")
                .Row(new { roi_type = "Test" });

            Delete
                .FromTable("data_type")
                .InSchema("image")
                .Row(new { data_type = "<i2" })
                .Row(new { data_type = "?" });

            Delete
                .FromTable("blob_type")
                .InSchema("storage")
                .Row(new { type = "HQLImage" })
                .Row(new { type = "Unknown" });

            Delete
                .FromTable("type")
                .InSchema("analysis")
                .Row(new { type = "Test" });
        }


    }
}
