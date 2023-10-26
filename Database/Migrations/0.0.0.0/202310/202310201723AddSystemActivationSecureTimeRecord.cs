using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202310201723)]
    public class _202310201723AddSystemActivationSecureTimeRecord : Migration
    {
        public override void Up()
        {
            Create
                .Column("system_activation_secure_time_record")
                .OnTable("info")
                .InSchema("system")
                .AsDateTimeOffset()
                .WithDefaultValue(DateTimeOffset.Now)
                .NotNullable();

        }
        public override void Down()
        {
            Delete
                .Column("system_activation_secure_time_record")
                .FromTable("info")
                .InSchema("system");
        }
    }
}
