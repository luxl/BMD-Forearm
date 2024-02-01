using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202401
{
    [Migration(202401301655)]
    public class _202401301655AddPatientExternalIdColumn : Migration
    {
        public override void Up()
        {
            Create
                .Column("external_id")
                .OnTable("patient")
                .InSchema("patient")
                .AsFixedLengthString(50)
                .Unique()
                .Nullable();
            //.WithDefault(SystemMethods.CurrentDateTime);

            Execute.Sql("update patient.patient set external_id = id");

            Alter
                .Column("external_id")
                .OnTable("patient")
                .InSchema("patient")
                .AsFixedLengthString(50)
                //.Unique()
                .NotNullable();
        }

        public override void Down()
        {
            Delete
                .Column("external_id")
                .FromTable("patient")
                .InSchema("patient");
        }
    }
}
