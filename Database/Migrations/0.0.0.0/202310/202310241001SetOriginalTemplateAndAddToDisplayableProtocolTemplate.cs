using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202310241001)]
    public class _202310241001SetOriginalTemplateAndAddToDisplayedProtocolTemplate : Migration
    {
        public override void Up()
        {
            Rename
                .Table("protocol_template")
                .InSchema("protocol")
                .To("original_protocol_template")
                .InSchema("protocol");

            Insert
                .IntoTable("displayable_protocol_template")
                .InSchema("protocol")
                .Row(new { id = "e1b55f84-3573-4741-92e4-5323b49fe08f" })
                .Row(new { id = "e22efe2d-e259-4c29-8997-16a6658ac2cb" })
                .Row(new { id = "b2263322-0177-44d4-951e-6607d30b96ba" })
                .Row(new { id = "d06f12c9-8a78-400b-b1e4-846cc00542a3" })
                .Row(new { id = "c59e7253-ae1a-4a47-881f-f693aa0f08b2" })
                .Row(new { id = "cf960f5f-c2ee-43d6-9b26-16ab9fff379b" })
                .Row(new { id = "83855d4b-4e63-4b8c-abf7-8f44eb346e68" })
                .Row(new { id = "ee648699-0cca-43fe-becc-a914cc695cca" })
                .Row(new { id = "118a750d-d778-4ab2-94fc-20170598edb4" })
                .Row(new { id = "7d664567-957a-49e8-aecc-37017a7d15c5" })
                .Row(new { id = "9603da81-ca58-42dd-9a4c-7a5fbd0c9835" })
                .Row(new { id = "67f06865-33c1-40df-b6ba-dc3d6e370537" })
                .Row(new { id = "4481cd22-41b0-4681-ae56-be4866367b95" })
                .Row(new { id = "790f94db-9259-437c-9916-e2f89c18bdd3" })
                .Row(new { id = "c86efef0-5113-43e9-9aeb-037d0e0fa424" })
                .Row(new { id = "c0538e67-bfde-429b-8e43-53c89c642fb8" })
                .Row(new { id = "a97dc6bb-6375-48e7-841e-cc02d3413530" })
                .Row(new { id = "ac6db2ad-c2e7-400c-bcb0-17b59af553cd" })
                ;
        }
        public override void Down()
        {
            Rename
                .Table("original_protocol_template")
                .InSchema("protocol")
                .To("protocol_template")
                .InSchema("protocol");

            Delete
                .FromTable("displayable_protocol_template")
                .InSchema("protocol")
                .Row(new { id = "e1b55f84-3573-4741-92e4-5323b49fe08f" })
                .Row(new { id = "e22efe2d-e259-4c29-8997-16a6658ac2cb" })
                .Row(new { id = "b2263322-0177-44d4-951e-6607d30b96ba" })
                .Row(new { id = "d06f12c9-8a78-400b-b1e4-846cc00542a3" })
                .Row(new { id = "c59e7253-ae1a-4a47-881f-f693aa0f08b2" })
                .Row(new { id = "cf960f5f-c2ee-43d6-9b26-16ab9fff379b" })
                .Row(new { id = "83855d4b-4e63-4b8c-abf7-8f44eb346e68" })
                .Row(new { id = "ee648699-0cca-43fe-becc-a914cc695cca" })
                .Row(new { id = "118a750d-d778-4ab2-94fc-20170598edb4" })
                .Row(new { id = "7d664567-957a-49e8-aecc-37017a7d15c5" })
                .Row(new { id = "9603da81-ca58-42dd-9a4c-7a5fbd0c9835" })
                .Row(new { id = "67f06865-33c1-40df-b6ba-dc3d6e370537" })
                .Row(new { id = "4481cd22-41b0-4681-ae56-be4866367b95" })
                .Row(new { id = "790f94db-9259-437c-9916-e2f89c18bdd3" })
                .Row(new { id = "c86efef0-5113-43e9-9aeb-037d0e0fa424" })
                .Row(new { id = "c0538e67-bfde-429b-8e43-53c89c642fb8" })
                .Row(new { id = "a97dc6bb-6375-48e7-841e-cc02d3413530" })
                .Row(new { id = "ac6db2ad-c2e7-400c-bcb0-17b59af553cd" })
                ;
        }
    }
}
