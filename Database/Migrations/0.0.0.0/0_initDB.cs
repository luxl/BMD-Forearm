using FluentMigrator;
using System.Reflection;
using System.Text;

namespace Database.Migrations
{
    [Migration(0)]
    public class _0_initDB : Migration
    {
        public override async void Up()
        {
            // ensure app before use FluentMigrator work
            if (!Schema.Schema("system").Exists())
            {
                await using var initSQLPathStream = GetType().Assembly.GetManifestResourceStream("Database.Migrations._0._0._0._0.init.sql") ?? throw new Exception("init sql not found"); ;
                using var sr = new StreamReader(initSQLPathStream, Encoding.UTF8);

                Execute.Sql(await sr.ReadToEndAsync());
            }
        }

        // DO Nothing
        public override void Down() { }
    }
}
