using DataModel;
using LinqToDB;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BMD.Tests
{
    public static class BMDConnection
    {
        const string TestConnStr = "Host=localhost;Port=5432;Username=postgres;Password=123456;Database=bmd";
        // [Fact(Skip = "not test")]
        public static BmdDb DB() => new(new DataOptions<BmdDb>(new DataOptions().UsePostgreSQL(TestConnStr)));
    }
}
