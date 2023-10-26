using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202310240950)]
    public class _202310240950AddCustomProtocolTemplate : Migration
    {
        public override void Up()
        {
            Create
                .Table("custom_protocol_template")
                .InSchema("protocol")
                .WithColumn("id")
                .AsGuid()
                .PrimaryKey()
                .ForeignKey(null, "protocol", "protocol", "id");
        }

        public override void Down()
        {
            Delete
                .Table("custom_protocol_template")
                .InSchema("protocol");
        }
    }
}
