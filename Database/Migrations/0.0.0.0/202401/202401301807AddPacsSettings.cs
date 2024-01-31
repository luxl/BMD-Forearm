using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Database.Migrations._0._0._0._0._202401
{
    [Migration(202401301807)]
    public class _202401301807AddPacsSettings : Migration
    {
        public override void Up()
        {
            Create
                .Column("server_ae_title")
                .OnTable("dicom_setting")
                .InSchema("system")
                .AsString()
                .Nullable();
            Create
                .Column("server_name")
                .OnTable("dicom_setting")
                .InSchema("system")
                .AsString()
                .Nullable(); 
            Create
                .Column("port")
                .OnTable("dicom_setting")
                .InSchema("system")
                .AsInt16()
                .Nullable(); 
            Create
                .Column("host")
                .OnTable("dicom_setting")
                .InSchema("system")
                .AsString()
                .Nullable(); 
            Create
                .Column("client_ae_title")
                .OnTable("dicom_setting")
                .InSchema("system")
                .AsString()
                .Nullable(); 
            Create
                .Column("client_name")
                .OnTable("dicom_setting")
                .InSchema("system")
                .AsString()
                .Nullable();
        }

        public override void Down()
        {
            Delete
                .Column("server_ae_title")
                .FromTable("dicom_setting")
                .InSchema("system");
            Delete
                .Column("server_name")
                .FromTable("dicom_setting")
                .InSchema("system");
            Delete
                .Column("port")
                .FromTable("dicom_setting")
                .InSchema("system");
            Delete
                .Column("host")
                .FromTable("dicom_setting")
                .InSchema("system");
            Delete
                .Column("client_ae_title")
                .FromTable("dicom_setting")
                .InSchema("system");
            Delete
                .Column("client_name")
                .FromTable("dicom_setting")
                .InSchema("system");
        }
    }
}
