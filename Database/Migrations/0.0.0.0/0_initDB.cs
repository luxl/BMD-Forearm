using FluentMigrator;
using System.Reflection;

namespace Database.Migrations
{
    [Migration(0)]
    public class _0_initDB : Migration
    {
        public override void Up()
        {
            // ensure app before use FluentMigrator work
            if (!Schema.Schema("system").Exists())
            {
               // var appPath = System.IO.Path.GetDirectoryName(System.Reflection.Assembly.GetExecutingAssembly().CodeBase);
                var initSQLPath = Path.Combine($"{System.IO.Path.GetDirectoryName(System.Reflection.Assembly.GetEntryAssembly().Location)}/Migrations/0.0.0.0/init.sql");
                Execute.Script(initSQLPath);
            }
        }

        // DO Nothing
        public override void Down() { }
    }
}
