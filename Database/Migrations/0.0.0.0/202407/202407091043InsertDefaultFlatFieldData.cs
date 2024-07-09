using System.Runtime.InteropServices;
using FluentMigrator;

namespace Database.Migrations._202407;

[Migration(202407091043)]
public class _202407091043InsertDefaultFlatFieldData: Migration {
    public override void Up()
    {
        var allZero = Enumerable.Repeat((float)0, 576 * 768).ToArray();
        var allZeroBytes = MemoryMarshal.Cast<float, byte>(allZero).ToArray();
        
        var allOne = Enumerable.Repeat((float)1, 576 * 768).ToArray();
        var allOneBytes = MemoryMarshal.Cast<float, byte>(allOne).ToArray();
        
        Insert.IntoTable("flat_field_scan_result")
            .InSchema("quality_assurance")
            .Row(new {
                id = "c5fc9e44-e7df-4341-9fa2-3d55ee151a77",
                is_default = true,
                dark_data = allZeroBytes,
                light_low_energy_data = allOneBytes,
                light_high_energy_data = allOneBytes,
                start_time = DateTime.Now,
                end_time = DateTime.Now
            });
        
        Delete.FromTable("current_used_flat_field").InSchema("quality_assurance").AllRows();
        
        Insert.IntoTable("current_used_flat_field").InSchema("quality_assurance")
            .Row(new {
                id = "c5fc9e44-e7df-4341-9fa2-3d55ee151a77"
            });
    }

    public override void Down()
    {
        Delete.FromTable("flat_field_scan_result").InSchema("quality_assurance")
            .Row(new {
                id = "c5fc9e44-e7df-4341-9fa2-3d55ee151a77"
            });
        
        Delete.FromTable("current_used_flat_field").InSchema("quality_assurance")
            .Row(new {
                id = "c5fc9e44-e7df-4341-9fa2-3d55ee151a77"
            });
    }
}