using FluentMigrator;

namespace Database.Migrations._0._0._0._0._20240130;

[Migration(202401300911)]
public class _202401300911AddScanRecon: Migration {
    public override void Up()
    {
        Create.Table("scan_recon").InSchema("scan")
            .WithColumn("scan_id").AsGuid().PrimaryKey().ForeignKey(null, "scan", "scan", "id")
            .WithColumn("recon_id").AsGuid();
    }

    public override void Down()
    {
        Delete.Table("scan_recon").InSchema("scan");
    }
}