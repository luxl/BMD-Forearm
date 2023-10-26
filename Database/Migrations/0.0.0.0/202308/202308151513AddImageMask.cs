using FluentMigrator;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static LinqToDB.Reflection.Methods.LinqToDB;

namespace Database.Migrations._0._0._0._0
{
    [Migration(202308151513)]

    public class _202308151513AddImageMask : Migration
    {
        public override void Up()
        {
            Create
                .Table("image_mask")
                .InSchema("image")
                .WithColumn("mask_id").AsGuid().PrimaryKey()
                .WithColumn("image_id").AsGuid().ForeignKey(null,"image","image", "id");
        }

        public override void Down()
        {
            Delete.Table("image_mask").InSchema("image");
        }

    }
}
