using FluentMigrator;

namespace Database.Migrations
{
    [Migration(202307271116)]
    public class _202307271116DeleteTestMigrator : Migration
    {
        public override void Up()
        {
            Delete.Table("test").InSchema("system");
        }

        public override void Down() 
        {
            Create.Table("test").InSchema("system").WithColumn("id").AsGuid().Unique();
        }

    }
}
