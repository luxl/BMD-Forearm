using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202310240958)]
    public class _202310240958AddDisplayableProtocolTemplateTable : Migration
    {
        public override void Up()
        {
            Create
                .Table("displayable_protocol_template")
                .InSchema("protocol")
                .WithColumn("id")
                .AsGuid()
                .PrimaryKey()
                .ForeignKey(null, "protocol", "protocol", "id");
        }

        public override void Down()
        {
            Delete
                .Table("displayable_protocol_template")
                .InSchema("protocol");
        }
    }
}
