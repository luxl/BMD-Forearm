using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202312
{
    [Migration(202312131522)]
    public class _202312131522AddImageScale : Migration
    {
        public override void Up()
        {
            Create
                .Table("image_scale")
                .InSchema("image")
                .WithColumn("id")
                .AsGuid()
                .PrimaryKey()
                .ForeignKey(null, "image", "image", "id")
                .WithColumn("scale")
                .AsDouble()
                .NotNullable();
        }

        public override void Down()
        {
            Delete
                .Table("image")
                .InSchema("image");
        }
    }
}
