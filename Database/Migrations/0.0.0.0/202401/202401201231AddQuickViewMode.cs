using FluentMigrator;

namespace Database.Migrations._0._0._0._0;

[Migration(202401201231)]
public class AddQuickViewMode: Migration
{
    public override void Up()
    {
        Insert.IntoTable("scan_mode").InSchema("scan")
            // 左侧股骨+正位脊柱 Protocol
            .Row(new
            {
                id = Guid.Parse("2ed64dca-2911-4e81-b697-2237621f74b1"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "股骨QuickView",
                scan_speed_mm_per_sec = 150
            })
            .Row(new
            {
                id = Guid.Parse("bd8adf3f-9cb9-404a-84a8-4cae42b70c77"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "脊柱QuickView",
                scan_speed_mm_per_sec = 150
            })
            // 左侧股骨 Protocol
            .Row(new
            {
                id = Guid.Parse("c0349954-b2b8-478b-be00-20e4b149c348"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "股骨QuickView",
                scan_speed_mm_per_sec = 150
            })
            
            // 右侧股骨 Protocol
            .Row(new
            {
                id = Guid.Parse("acd1e4a9-2086-4380-ade7-1907b588df60"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "股骨QuickView",
                scan_speed_mm_per_sec = 150
            })
            
            // 双股骨 Protocol
            .Row(new
            {
                id = Guid.Parse("b9792324-f79d-4bc7-a0df-5dabbbda9815"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "股骨QuickView",
                scan_speed_mm_per_sec = 150
            })
            .Row(new
            {
                id = Guid.Parse("e424c690-2a03-465b-9905-f3a8d53bdf7b"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "股骨QuickView",
                scan_speed_mm_per_sec = 150
            })
            
            // 正位脊柱 Protocol
            .Row(new
            {
                id = Guid.Parse("79bd424f-0474-4221-b9f1-2f34e41240ce"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "脊柱QuickView",
                scan_speed_mm_per_sec = 150
            })
            ;

        // 左侧股骨+正位脊柱 Protocol
        Insert.IntoTable("scan_scan_mode").InSchema("scan")
            .Row(new
            {
                // 股骨
                scan_mode_id = Guid.Parse("2ed64dca-2911-4e81-b697-2237621f74b1"),
                scan_id = Guid.Parse("4004029f-691c-4f00-b124-256de4d1b207")
            })
            .Row(new
            {
                // 正位脊柱
                scan_mode_id = Guid.Parse("bd8adf3f-9cb9-404a-84a8-4cae42b70c77"),
                scan_id = Guid.Parse("9ba0c689-e67f-4795-aca8-86051fb8725f")
            });
        
        // 左侧股骨 Protocol
        Insert.IntoTable("scan_scan_mode").InSchema("scan")
            .Row(new
            {
                // 股骨
                scan_mode_id = Guid.Parse("c0349954-b2b8-478b-be00-20e4b149c348"),
                scan_id = Guid.Parse("5f0dbd31-5357-41fb-86f5-c45d428c8c9c")
            });
        
        // 右侧股骨 Protocol
        Insert.IntoTable("scan_scan_mode").InSchema("scan")
            .Row(new
            {
                // 股骨
                scan_mode_id = Guid.Parse("acd1e4a9-2086-4380-ade7-1907b588df60"),
                scan_id = Guid.Parse("c4d98ad5-9336-4d4d-9566-e13c4e9f179b")
            });
        
        // 双股骨 Protocol
        Insert.IntoTable("scan_scan_mode").InSchema("scan")
            .Row(new
            {
                // 股骨
                scan_mode_id = Guid.Parse("b9792324-f79d-4bc7-a0df-5dabbbda9815"),
                scan_id = Guid.Parse("339180c3-ee23-45f1-b7f5-c69edc903bf5")
            })
            .Row(new
            {
                // 股骨
                scan_mode_id = Guid.Parse("e424c690-2a03-465b-9905-f3a8d53bdf7b"),
                scan_id = Guid.Parse("2411b89b-8d04-4912-bbf1-0796ce2c77aa")
            });
        
        // 正位脊柱 Protocol
        Insert.IntoTable("scan_scan_mode").InSchema("scan")
            .Row(new
            {
                // 正位脊柱
                scan_mode_id = Guid.Parse("79bd424f-0474-4221-b9f1-2f34e41240ce"),
                scan_id = Guid.Parse("61791e9d-953b-4fd0-a542-2728f924e742")
            });
    }

    public override void Down()
    {
        Delete.FromTable("scan_scan_mode").InSchema("scan")
            .Row(new
            {
                // 股骨
                scan_mode_id = Guid.Parse("2ed64dca-2911-4e81-b697-2237621f74b1"),
                scan_id = Guid.Parse("4004029f-691c-4f00-b124-256de4d1b207")
            })
            .Row(new
            {
                // 正位脊柱
                scan_mode_id = Guid.Parse("bd8adf3f-9cb9-404a-84a8-4cae42b70c77"),
                scan_id = Guid.Parse("9ba0c689-e67f-4795-aca8-86051fb8725f")
            })
            
            .Row(new
            {
                // 股骨
                scan_mode_id = Guid.Parse("c0349954-b2b8-478b-be00-20e4b149c348"),
                scan_id = Guid.Parse("5f0dbd31-5357-41fb-86f5-c45d428c8c9c")
            })
            
            .Row(new
            {
                // 股骨
                scan_mode_id = Guid.Parse("acd1e4a9-2086-4380-ade7-1907b588df60"),
                scan_id = Guid.Parse("c4d98ad5-9336-4d4d-9566-e13c4e9f179b")
            })
            
            .Row(new
            {
                // 股骨
                scan_mode_id = Guid.Parse("b9792324-f79d-4bc7-a0df-5dabbbda9815"),
                scan_id = Guid.Parse("339180c3-ee23-45f1-b7f5-c69edc903bf5")
            })
            .Row(new
            {
                // 股骨
                scan_mode_id = Guid.Parse("e424c690-2a03-465b-9905-f3a8d53bdf7b"),
                scan_id = Guid.Parse("2411b89b-8d04-4912-bbf1-0796ce2c77aa")
            })
            
            .Row(new
            {
                // 正位脊柱
                scan_mode_id = Guid.Parse("79bd424f-0474-4221-b9f1-2f34e41240ce"),
                scan_id = Guid.Parse("61791e9d-953b-4fd0-a542-2728f924e742")
            });

        Delete.FromTable("scan_mode").InSchema("scan")
            // 左侧股骨+正位脊柱 Protocol
            .Row(new
            {
                id = Guid.Parse("2ed64dca-2911-4e81-b697-2237621f74b1"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "股骨QuickView",
                scan_speed_mm_per_sec = 150
            })
            .Row(new
            {
                id = Guid.Parse("bd8adf3f-9cb9-404a-84a8-4cae42b70c77"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "脊柱QuickView",
                scan_speed_mm_per_sec = 150
            })
            // 左侧股骨 Protocol
            .Row(new
            {
                id = Guid.Parse("c0349954-b2b8-478b-be00-20e4b149c348"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "股骨QuickView",
                scan_speed_mm_per_sec = 150
            })
            
            // 右侧股骨 Protocol
            .Row(new
            {
                id = Guid.Parse("acd1e4a9-2086-4380-ade7-1907b588df60"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "股骨QuickView",
                scan_speed_mm_per_sec = 150
            })
            
            // 双股骨 Protocol
            .Row(new
            {
                id = Guid.Parse("b9792324-f79d-4bc7-a0df-5dabbbda9815"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "股骨QuickView",
                scan_speed_mm_per_sec = 150
            })
            .Row(new
            {
                id = Guid.Parse("e424c690-2a03-465b-9905-f3a8d53bdf7b"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "股骨QuickView",
                scan_speed_mm_per_sec = 150
            })
            
            // 正位脊柱 Protocol
            .Row(new
            {
                id = Guid.Parse("79bd424f-0474-4221-b9f1-2f34e41240ce"),
                tube_voltage_kv = 80,
                tube_current_ma = 0.625,
                name = "QuickView",
                description = "脊柱QuickView",
                scan_speed_mm_per_sec = 150
            });
    }
}