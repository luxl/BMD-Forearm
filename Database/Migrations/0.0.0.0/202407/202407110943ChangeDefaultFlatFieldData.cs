using System.Runtime.InteropServices;
using FluentMigrator;

namespace Database.Migrations._202407;

[Migration(202407110943)]
public class _202407110943ChangeDefaultFlatFieldData: Migration {
    public override void Up()
    {
        var allZero = Enumerable.Repeat((float)0, 576 * 768).ToArray();
        var allZeroBytes = MemoryMarshal.Cast<float, byte>(allZero).ToArray();
        
        var all255 = Enumerable.Repeat((float)255, 576 * 768).ToArray();
        var all255Bytes = MemoryMarshal.Cast<float, byte>(all255).ToArray();
        
        Update.Table("flat_field_scan_result").InSchema("quality_assurance")
            .Set(new {
                dark_data = allZeroBytes,
                light_low_energy_data = all255Bytes,
                light_high_energy_data = all255Bytes
            })
            .Where(new {
                is_default = true
            });
    }

    public override void Down()
    {
        
    }
}