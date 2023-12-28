using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202311
{
    [Migration(202311021026)]
    public class _202311021026InsertOriginalReportTemplates : Migration
    {
        private readonly string defTemplate = "{\"is_original\":true,\"hospital_name\":\"\",\"report_name\":\"\",\"patient_detail\":{\"id\":true,\"name\":true,\"sex\":true,\"race\":true,\"age\":true,\"birthday\":true,\"check_parts\":true,\"risk_factors\":true},\"reports\":[],\"remark\":true,\"remarkDesc\":\"\",\"images\":true,\"echarts\":true}";

        private void AddTemplate(Guid protocolId)
        {
            Insert
                .IntoTable("report_template")
                .InSchema("report")
                .Row(new
                {
                    id = protocolId,
                    template_json = defTemplate
                });

            Insert
                .IntoTable("protocol_report_template")
                .InSchema("report")
                .Row(new
                {
                    template_id = protocolId,
                    protocol_id = protocolId
                });
        }
        private void DeleteTemplate(Guid protocolId)
        {
            Delete
                .FromTable("protocol_report_template")
                .InSchema("report")
                .Row(new
                {
                    template_id = protocolId,
                    protocol_id = protocolId
                });

            Delete
                .FromTable("report_template")
                .InSchema("report")
                .Row(new
                {
                    id = protocolId,
                });
        }

        private readonly IEnumerable<Guid> templates = (new string[] {
            "e22efe2d-e259-4c29-8997-16a6658ac2cb",
            "b2263322-0177-44d4-951e-6607d30b96ba",
            "d06f12c9-8a78-400b-b1e4-846cc00542a3",
            "c59e7253-ae1a-4a47-881f-f693aa0f08b2",
            "cf960f5f-c2ee-43d6-9b26-16ab9fff379b",
            "83855d4b-4e63-4b8c-abf7-8f44eb346e68",
            "ee648699-0cca-43fe-becc-a914cc695cca",
            "118a750d-d778-4ab2-94fc-20170598edb4",
            "7d664567-957a-49e8-aecc-37017a7d15c5",
            "9603da81-ca58-42dd-9a4c-7a5fbd0c9835",
            "67f06865-33c1-40df-b6ba-dc3d6e370537",
            "4481cd22-41b0-4681-ae56-be4866367b95",
            "790f94db-9259-437c-9916-e2f89c18bdd3",
            "c86efef0-5113-43e9-9aeb-037d0e0fa424",
            "c0538e67-bfde-429b-8e43-53c89c642fb8",
            "a97dc6bb-6375-48e7-841e-cc02d3413530",
            "ac6db2ad-c2e7-400c-bcb0-17b59af553cd",
            "2eb16b5f-3bc7-4af6-b238-b9f75e45db01"
        }).Select(Guid.Parse);

        public override void Up()
        {
            foreach (var template in templates)
            {
                AddTemplate(template);
            }
        }

        public override void Down()
        {
            foreach (var template in templates)
            {
                DeleteTemplate(template);
            }
        }
    }
}
