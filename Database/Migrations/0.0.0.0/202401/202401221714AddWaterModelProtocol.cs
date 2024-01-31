using DataModel;
using FluentMigrator;

namespace Database.Migrations._0._0._0._0;

[Migration(202401221714)]
public class AddWaterModelProtocol: Migration
{
    private static ScanScanMode
        WaterModel(Guid scanId, Guid scanModeThinId, Guid scanModeNormalId, Guid scanModeFatId) => new()
    {
        Scan = new ScanSchema.Scan
        {
            Id = scanId,
            Name = "脊柱水膜测试",
            ScanType = DataModel.Types.Scan.ScanType.WaterModel.ToString(),
            ScanLengthMm = 158,
            ScanWidthMm = 120,
            TableStartPosition = 800,
            ArmStartPosition = 50,
            FinalScanModeId = null
        },
        ScanMode = new[]
        {
            new ScanSchema.ScanMode
            {
                Id = scanModeThinId,
                Name = "Thin",
                ScanSpeedMmPerSec = 50,
                TubeCurrentMa = 0.625,
                TubeVoltageKv = 80,
            },
            new ScanSchema.ScanMode
            {
                Id = scanModeNormalId,
                Name = "Normal",
                ScanSpeedMmPerSec = 50,
                TubeCurrentMa = 1.25,
                TubeVoltageKv = 80,
            },
            new ScanSchema.ScanMode
            {
                Id = scanModeFatId,
                Name = "Fat",
                ScanSpeedMmPerSec = 50,
                TubeCurrentMa = 1.25,
                TubeVoltageKv = 80,
            },
        }
    };

    private readonly ProtocolScans[] _protocolTemplate = new[]
    {
        new ProtocolScans
        {
            Protocol = new ProtocolSchema.Protocol
            {
                Id = Guid.Parse("5916f432-52b5-4416-ae9a-892345c4ee3b"),
                Name = "脊柱水膜测试",
            },
            Scans = new[]
            {
                WaterModel(
                    Guid.Parse("ed49fbe8-e969-4fb4-bff1-37c8b59379ab"),
                    Guid.Parse("0d9d11e3-52c8-40ed-927e-69f4accab5e0"),
                    Guid.Parse("82fc0c55-2160-48db-b068-c0ae6a3f4e63"),
                    Guid.Parse("3a8ddbd6-93c8-42dc-97d3-5622947c6f9e")
                    )
            }
        }
    };

    public override void Up()
    {
        Insert.IntoTable("type").InSchema("scan").Row(new { type = "WaterModel" });
        foreach (var protocol in _protocolTemplate)
        {
            Insert.IntoTable("protocol").InSchema("protocol").Row(new
            {
                id = protocol.Protocol.Id,
                name = protocol.Protocol.Name
            });
            this.InsertProtocolByType(protocol, "original_protocol_template");
            this.InsertProtocolByType(protocol, "displayable_protocol_template", true);
        }
    }

    public override void Down()
    {
        foreach (var protocol in _protocolTemplate)
        {
            this.DropProtocolByType(protocol, "original_protocol_template");
            this.DropProtocolByType(protocol, "displayable_protocol_template", true);
        }
        Delete.FromTable("type").InSchema("scan").Row(new { type = "WaterModel" });
    }
}