using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202405;

[Migration(202405101357)]
public class _202405101357AddMoreScanTableData: Migration {
    public override void Up()
    {
        Alter.Table("qa_table_scan_result").InSchema("quality_assurance").AddColumn("data_bin_1-25_150").AsBinary()
            .Nullable();
        Alter.Table("qa_table_scan_result").InSchema("quality_assurance").AddColumn("data_bin_0-625_50").AsBinary()
            .Nullable();
        Alter.Table("qa_table_scan_result").InSchema("quality_assurance").AddColumn("data_bin_0-625_150").AsBinary()
            .Nullable();
    }

    public override void Down()
    {
        Delete.Column("data_bin_1-25_150").FromTable("qa_table_scan_result").InSchema("quality_assurance");
        Delete.Column("data_bin_0-625_50").FromTable("qa_table_scan_result").InSchema("quality_assurance");
        Delete.Column("data_bin_0-625_150").FromTable("qa_table_scan_result").InSchema("quality_assurance");
    }
}