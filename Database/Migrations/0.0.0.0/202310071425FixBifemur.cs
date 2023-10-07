using DataModel;
using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static DataModel.ScanSchema;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202310071425)]

    public class _202310071425FixBifemur : Migration
    {
        private readonly ProtocolScans newBifemurProtocol = 
        new ProtocolScans
            {
                Protocol = new ProtocolSchema.Protocol
                {
                    Id = Guid.Parse("2a174632-94e8-4f1e-a8e1-9edea03bcb1d"),
                    Name = "双股骨",
                },
                Scans = new[]
                {
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.NewGuid(),
                            Name = "左股骨",
                            ScanType = DataModel.Types.Scan.ScanType.LeftFemur.ToString(),
                            ScanLengthMm = 313,
                            ScanWidthMm = 317,
                            TableStartPosition = 800,
                            ArmStartPosition = 50,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 1,
                                TubeVoltageKv = 1,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 2,
                                TubeVoltageKv = 2
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 3,
                                TubeVoltageKv = 3,
                            },
                        }
                    },
                    new ScanScanMode
                    {
                        Scan = new ScanSchema.Scan
                        {
                            Id = Guid.NewGuid(),
                            Name = "右股骨",
                            ScanType = DataModel.Types.Scan.ScanType.RightFemur.ToString(),
                            ScanLengthMm = 413,
                            ScanWidthMm = 417,
                            TableStartPosition = 900,
                            ArmStartPosition = 70,
                            FinalScanModeId = null
                        },
                        ScanMode = new[] {
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Thin",
                                TubeCurrentMa = 1,
                                TubeVoltageKv = 1,
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Normal",
                                TubeCurrentMa = 2,
                                TubeVoltageKv = 2
                            },
                            new ScanSchema.ScanMode
                            {
                                Id = Guid.NewGuid(),
                                Name = "Fat",
                                TubeCurrentMa = 3,
                                TubeVoltageKv = 3,
                            },
                        }
                    }
                }
            };
        public override void Up()
        {
            Delete
                .FromTable("protocol_template").InSchema("protocol")
                .Row(new { id = Guid.Parse("ee648699-0cca-43fe-becc-a914cc695cca") });

            this.InsertProtocol(newBifemurProtocol);

        }

        public override void Down()
        {
            Insert
                .IntoTable("protocol_template")
                .InSchema("protocol")
                .Row(new
                {
                    id = Guid.Parse("ee648699-0cca-43fe-becc-a914cc695cca")
                });

            this.DropProtocol(newBifemurProtocol);
        }
    }
}
