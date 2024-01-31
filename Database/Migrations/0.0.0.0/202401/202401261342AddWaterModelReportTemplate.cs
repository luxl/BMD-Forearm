using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static LinqToDB.Reflection.Methods.LinqToDB;

namespace Database.Migrations._0._0._0._0._20240122
{
    [Migration(202401261342)]
    public class _202401261342AddWaterModelReportTemplate : Migration
    {
        private readonly string defTemplate = "{\"is_original\":true,\"hospital_name\":\"\",\"report_name\":\"\",\"patient_detail\":{\"id\":true,\"name\":true,\"sex\":true,\"race\":true,\"age\":true,\"birthday\":true,\"check_parts\":true,\"risk_factors\":true},\"reports\":[],\"remark\":true,\"remarkDesc\":\"\",\"images\":true,\"echarts\":true}";

        public override void Down()
        {
            DeleteTemplate(Guid.Parse("5916f432-52b5-4416-ae9a-892345c4ee3b"));
        }

        public override void Up()
        {
            AddTemplate(Guid.Parse("5916f432-52b5-4416-ae9a-892345c4ee3b"));
        }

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
    }
}
