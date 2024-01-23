using DataModel;
using FluentMigrator;

namespace Database.Migrations
{
    public record ScanScanMode
    {
        public required ScanSchema.Scan Scan { get; set; }
        public required ScanSchema.ScanMode[]? ScanMode { get; set; }
    }

    public record ProtocolScans
    {
        public required ProtocolSchema.Protocol Protocol { get; set; }
        public required ScanScanMode[]? Scans { get; set; }
    }


    public static class Tool
    {
        public static void InsertProtocol(this Migration m, ProtocolScans protocolScans)
        {
            m.Insert
                .IntoTable("protocol")
                .InSchema("protocol")
                .Row(new
                {
                    id = protocolScans.Protocol.Id,
                    name = protocolScans.Protocol.Name
                });

            m.Insert
                .IntoTable("protocol_template")
                .InSchema("protocol")
                .Row(new
                {
                    id = protocolScans.Protocol.Id
                });

            if (protocolScans.Scans != null)
            {
                int scanIndex = 0;
                foreach (var scan in protocolScans.Scans)
                {
                    m.Insert
                        .IntoTable("scan")
                        .InSchema("scan")
                        .Row(new
                        {
                            id = scan.Scan.Id,
                            name = scan.Scan.Name,
                            scan_type = scan.Scan.ScanType,
                            scan_length_mm = scan.Scan.ScanLengthMm,
                            scan_width_mm = scan.Scan.ScanWidthMm,
                            table_start_position = scan.Scan.TableStartPosition,
                            arm_start_position = scan.Scan.ArmStartPosition,
                            final_scan_mode_id = scan.Scan.FinalScanModeId
                        });

                    m.Insert
                        .IntoTable("protocol_scan")
                        .InSchema("scan")
                        .Row(new
                        {
                            scan_id = scan.Scan.Id,
                            protocol_id = protocolScans.Protocol.Id,
                            index = scanIndex
                        }); ;

                    if (scan.ScanMode != null)
                    {
                        foreach (var mode in scan.ScanMode)
                        {
                            m.Insert
                                .IntoTable("scan_mode")
                                .InSchema("scan")
                                .Row(new
                                {
                                    id = mode.Id,
                                    name = mode.Name,
                                    tube_current_ma = mode.TubeCurrentMa,
                                    tube_voltage_kv = mode.TubeVoltageKv,
                                    scan_speed_mm_per_sec = mode.ScanSpeedMmPerSec
                                });

                            m.Insert
                                .IntoTable("scan_scan_mode")
                                .InSchema("scan")
                                .Row(new
                                {
                                    scan_mode_id = mode.Id,
                                    scan_id = scan.Scan.Id
                                });
                        }
                    }
                    ++scanIndex;
                }
            }
        }
        public static void DropProtocol(this Migration m, ProtocolScans protocolScans)
        {
            m.Delete
                .FromTable("protocol_scan").InSchema("scan")
                .Row(new { protocol_id = protocolScans.Protocol.Id });

            m.Delete
                .FromTable("protocol_template").InSchema("protocol")
                .Row(new { id = protocolScans.Protocol.Id });

            m.Delete
                .FromTable("protocol")
                .InSchema("protocol")
                .Row(new { id = protocolScans.Protocol.Id });

            foreach (var scan in protocolScans.Scans ?? Array.Empty<ScanScanMode>())
            {
                m.Delete
                    .FromTable("scan_scan_mode").InSchema("scan")
                    .Row(new { scan_id = scan.Scan.Id });
                m.Delete
                    .FromTable("scan").InSchema("scan")
                    .Row(new { id = scan.Scan.Id });

                foreach (var mode in scan.ScanMode ?? Array.Empty<ScanSchema.ScanMode>())
                {
                    m.Delete
                         .FromTable("scan_mode")
                         .Row(new { id = mode.Id });
                }
            }

        }
        
        public static void InsertProtocolByType(this Migration m, ProtocolScans protocolScans, string protocolType, bool multiTimes =false)
        {
            m.Insert
                .IntoTable(protocolType)
                .InSchema("protocol")
                .Row(new
                {
                    id = protocolScans.Protocol.Id
                });

            if (protocolScans.Scans != null && !multiTimes)
            {
                int scanIndex = 0;
                foreach (var scan in protocolScans.Scans)
                {
                    m.Insert
                        .IntoTable("scan")
                        .InSchema("scan")
                        .Row(new
                        {
                            id = scan.Scan.Id,
                            name = scan.Scan.Name,
                            scan_type = scan.Scan.ScanType,
                            scan_length_mm = scan.Scan.ScanLengthMm,
                            scan_width_mm = scan.Scan.ScanWidthMm,
                            table_start_position = scan.Scan.TableStartPosition,
                            arm_start_position = scan.Scan.ArmStartPosition,
                            final_scan_mode_id = scan.Scan.FinalScanModeId
                        });

                    m.Insert
                        .IntoTable("protocol_scan")
                        .InSchema("scan")
                        .Row(new
                        {
                            scan_id = scan.Scan.Id,
                            protocol_id = protocolScans.Protocol.Id,
                            index = scanIndex
                        }); ;

                    if (scan.ScanMode != null)
                    {
                        foreach (var mode in scan.ScanMode)
                        {
                            m.Insert
                                .IntoTable("scan_mode")
                                .InSchema("scan")
                                .Row(new
                                {
                                    id = mode.Id,
                                    name = mode.Name,
                                    tube_current_ma = mode.TubeCurrentMa,
                                    tube_voltage_kv = mode.TubeVoltageKv,
                                    scan_speed_mm_per_sec = mode.ScanSpeedMmPerSec
                                });

                            m.Insert
                                .IntoTable("scan_scan_mode")
                                .InSchema("scan")
                                .Row(new
                                {
                                    scan_mode_id = mode.Id,
                                    scan_id = scan.Scan.Id
                                });
                        }
                    }
                    ++scanIndex;
                }
            }
        }
        public static void DropProtocolByType(this Migration m, ProtocolScans protocolScans, string protocolType, bool multiTimes = false)
        {
            m.Delete
                .FromTable("protocol_scan").InSchema("scan")
                .Row(new { protocol_id = protocolScans.Protocol.Id });

            m.Delete
                .FromTable(protocolType).InSchema("protocol")
                .Row(new { id = protocolScans.Protocol.Id });

            m.Delete
                .FromTable("protocol")
                .InSchema("protocol")
                .Row(new { id = protocolScans.Protocol.Id });

            foreach (var scan in protocolScans.Scans ?? Array.Empty<ScanScanMode>())
            {
                m.Delete
                    .FromTable("scan_scan_mode").InSchema("scan")
                    .Row(new { scan_id = scan.Scan.Id });
                m.Delete
                    .FromTable("scan").InSchema("scan")
                    .Row(new { id = scan.Scan.Id });

                foreach (var mode in scan.ScanMode ?? Array.Empty<ScanSchema.ScanMode>())
                {
                    m.Delete
                        .FromTable("scan_mode")
                        .Row(new { id = mode.Id });
                }
            }

        }
    }
}
