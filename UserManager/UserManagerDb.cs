using LinqToDB;
using LinqToDB.Identity;
using Microsoft.AspNetCore.Identity;

namespace UserManager
{
    public partial class UserManagerDB : IdentityDataConnection
    {
        public UserManagerDB()
        {
            InitSchemas();
            InitDataContext();
        }

        public UserManagerDB(string configuration)
            : base(configuration)
        {
            InitSchemas();
            InitDataContext();
        }
/*
        public UserManagerDB(DataOptions<IDataContext> options)
            : base(options.Options)
        {
            InitSchemas();
            InitDataContext();
        }*/

        partial void InitDataContext();

        #region Schemas
        public void InitSchemas()
        {
            User = new UserSchema.DataContext(this);
        }
        public UserSchema.DataContext User { get; set; } = null!;
        #endregion
    }
}