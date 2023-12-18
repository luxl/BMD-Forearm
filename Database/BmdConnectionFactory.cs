using LinqToDB;
using LinqToDB.Data;
using LinqToDB.Identity;

namespace Database
{
    public class BmdConnectionFactory : IConnectionFactory
    {
        private readonly DataOptions dbOptions;

        public BmdConnectionFactory(Func<DataOptions, DataOptions> dbConfig)
        {
            dbOptions = dbConfig(new DataOptions());
        }
        /*        public TestDb GetConnection()
                {
                    return new TestDb();
                }*/

        /// <summary>
        ///     Creates <see cref="DataContext" /> with default parameters
        /// </summary>
        /// <returns>
        ///     <see cref="DataContext" />
        /// </returns>
        public IDataContext GetContext()
        {
            return new DataContext(dbOptions);
        }

        public DataConnection GetConnection()
        {
            return new DataConnection(dbOptions);
        }
    }
}
