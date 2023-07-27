using FluentMigrator;

namespace Database.Migrations
{
    [Migration(202307271110)]
    public class _202307271110TestMigrator : Migration
    {
        public override void Up()
        {
            Create.Table("test").InSchema("system").WithColumn("id").AsGuid().Unique();
        }

        public override void Down() 
        {
            Delete.Table("test").InSchema("system");
        }

    }
}
