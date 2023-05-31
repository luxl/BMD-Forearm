using LinqToDB;

namespace DataModel
{
    public static partial class ScanSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Scan scan, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scan, null, null, null, null, TableOptions.NotSet, cancel);

        public static async Task InsertAndBindProtocolToDbAsync(this Scan scan, Guid protocolId, int index, IDataContext db, CancellationToken cancel = default)
        {
            var protocolScan = new ProtocolScan
            {
                ScanId = scan.Id,
                ProtocolId = protocolId,
                Index = index,
            };

            scan.ProtocolScan = protocolScan;

            await scan.InsertToDbAsync(db, cancel);
        }


        public static Task<int> InsertToDbAsync(this ProtocolScan protocolScan, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(protocolScan, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this ScanResult scanResult, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scanResult, null, null, null, null, TableOptions.NotSet, cancel);


        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Scan scan, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(scan, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ProtocolScan protocolScan, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(protocolScan, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ScanResult scanResult, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(scanResult, null, null, null, null, TableOptions.NotSet, cancel);

        #endregion

        #region Copy

        public static Scan Clone(this Scan scan, Guid newId)
        {
            var newScan = new Scan
            {
                Id = newId,
                Name = scan.Name,
                Description = scan.Description,
                ScanType = scan.ScanType,
                ScanLengthMm = scan.ScanLengthMm,
                ScanWidthMm = scan.ScanWidthMm,
                TubeVoltageKv = scan.TubeVoltageKv,
                TubeCurrentMa = scan.TubeCurrentMa,
            };

            return newScan;
        }

        public static async Task<Scan> CopyAsync(this Scan scan, Guid newId, IDataContext db, CancellationToken cancel = default)
        {
            var newScan = scan.Clone(newId);

            await newScan.InsertToDbAsync(db, cancel);
            return newScan;
        }

        public static async Task<Scan> CopyAndBindProtocolAsync(this Scan scan, Guid newId, Guid protocolId, int index, IDataContext db, CancellationToken cancel = default)
        {
            var newScan = scan.Clone(newId);

            await newScan.InsertAndBindProtocolToDbAsync(protocolId, index, db, cancel);
            return newScan;
        }
        #endregion
    }
}
