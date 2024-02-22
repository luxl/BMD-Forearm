using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202402221113)]
    public class _202402221113AddMaintainanceFundtionalSettings : Migration
    {
        public override void Up()
        {

            Create
                .Table("maintainance_functional_setting")
                .InSchema("system")
                .WithColumn("id")
                .AsGuid()
                .PrimaryKey()
                .ForeignKey(null, "system", "setting", "id")
                .WithColumn("enforce_qa_daily")
                .AsBoolean();

            Insert
                .IntoTable("maintainance_functional_setting")
                .InSchema("system")
                .Row(new
                {
                    id = Guid.Parse("33c73338-eba5-424c-9a08-91f33a6a7fd1"),
                    enforce_qa_daily = true
                });

        }

        public override void Down()
        {
            Delete
                .Table("maintainance_functional_setting")
                .InSchema("system");
        }
    }
}
