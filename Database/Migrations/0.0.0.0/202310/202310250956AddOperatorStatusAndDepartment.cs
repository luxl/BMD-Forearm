using FluentMigrator;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202310250956)]
    public class _202310250956AddOperatorStatusAndDepartment : Migration
    {
        public override void Up()
        {
            Create
                .Column("active_state")
                .OnTable("worker")
                .InSchema("user")
                .AsBoolean()
                .WithDefaultValue(true)
                .NotNullable();

            Delete
                .DefaultConstraint()
                .OnTable("worker")
                .InSchema("user")
                .OnColumn("active_state");

            Create
                .Column("department")
                .OnTable("worker")
                .InSchema("user")
                .AsString()
                .WithDefaultValue("unknown")
                .NotNullable();

            Delete
                .DefaultConstraint()
                .OnTable("worker")
                .InSchema("user")
                .OnColumn("department");
        }
        public override void Down()
        {
            Delete
                .Column("department")
                .FromTable("worker")
                .InSchema("user");

            Delete
                .Column("active_state")
                .FromTable("worker")
                .InSchema("user");
        }
    }
}
