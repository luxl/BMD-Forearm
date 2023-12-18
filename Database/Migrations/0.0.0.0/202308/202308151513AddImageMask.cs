using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202308151513)]

    public class _202308151513AddImageMask : Migration
    {
        public override void Up()
        {
            Create
                .Table("image_mask")
                .InSchema("image")
                .WithColumn("mask_id").AsGuid().PrimaryKey()
                .WithColumn("image_id").AsGuid().ForeignKey(null, "image", "image", "id");
        }

        public override void Down()
        {
            Delete.Table("image_mask").InSchema("image");
        }

    }
}
