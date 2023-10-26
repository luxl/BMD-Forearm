using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202310171448)]
    public class _202310171448AddSystemSerialNumberAndActivationCode : Migration
    {
        public override void Up()
        {
            Create
                .Column("product_serial_number")
                .OnTable("info")
                .InSchema("system")
                .AsFixedLengthAnsiString(40)
                .NotNullable();

            Create
                .Column("product_unique_number")
                .OnTable("info")
                .InSchema("system")
                .AsGuid()
                .NotNullable();
            
            Create
                .Column("activation_code")
                .OnTable("info")
                .InSchema("system")
                .AsString()
                .Nullable();
        }

        public override void Down()
        {
            Delete
                .Column("product_serial_number")
                .FromTable("info")
                .InSchema("system");
            Delete
                .Column("product_unique_number")
                .FromTable("info")
                .InSchema("system");
            Delete
                .Column("activation_code")
                .FromTable("info")
                .InSchema("system");
        }
    }
}
