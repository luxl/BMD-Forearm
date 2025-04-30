using System.Globalization;
using FluentMigrator;

namespace Database.Migrations._0._0._0._0._202504;

[Migration(202504171405)]
public class _202504171405AddPwdUpdated: Migration {
    public override void Up()
    {
        //在用户表添加密码修改时间
        Alter.Table("identity_user").InSchema("user")
            .AddColumn("pwd_updated_at").AsDateTimeOffset().Nullable();
        
        // 将密码更新时间设置为现在
        Update.Table("identity_user").InSchema("user")
            .Set(new { pwd_updated_at = DateTimeOffset.Now.ToString("yyyy-MM-dd HH:mm:ss.ffffffK") })
            .AllRows();
    }

    public override void Down()
    {
        //删除密码修改时间
        Delete.Column("pwd_updated_at").FromTable("identity_user").InSchema("user");
    }
}