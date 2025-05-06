using BMD.Activation;
using DataModel;
using FluentMigrator.Runner;
using LinqToDB;
using Microsoft.AspNetCore.Identity;
using Newtonsoft.Json;

namespace BMD.Initial
{
    public class InitialCheck : IDisposable
    {
        private readonly IServiceScope _scope;
        private readonly BmdDb db;
        public InitialCheck(IServiceProvider services, CancellationToken cancel = default)
        {
            _scope = services.CreateScope();
            db = _scope.ServiceProvider.GetRequiredService<BmdDb>();

            var migration = _scope.ServiceProvider.GetRequiredService<IMigrationRunner>();

            migration.MigrateUp();

            CreateRoles(services).Wait(cancel);
            InitSystemInfo(services).Wait(cancel);
        }

        private static async Task InitSystemInfo(IServiceProvider serviceProvider)
        {
            using var scope = serviceProvider.CreateScope();
            await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();

            var checkInfoExist = await db.System.Infos.AnyAsync();

            if (!checkInfoExist)
            {
                var uniqueId = Guid.NewGuid();
                var info = new SystemSchema.Info
                {
                    Manufacturer = "Innoray",
                    DeviceName = "Innoray Bone Densitometer",
                    DeviceModelNumber = "1.0.0.0.0",
                    SystemVersion = "0.0.0.0",
                    ProductUniqueNumber = uniqueId,
                    ProductSerialNumber = "NoProductSerialNumberInDatabase",
                    SystemActivationSecureTimeRecord = DateTimeOffset.Now
                };
                await db.InsertAsync(info);
            }
        }

        private static async Task CreateRoles(IServiceProvider serviceProvider)
        {
            //initializing custom roles
            using var RoleManager = serviceProvider.CreateScope().ServiceProvider.GetRequiredService<RoleManager<UserSchema.IdentityRole>>();
            using var UserManager = serviceProvider.CreateScope().ServiceProvider.GetRequiredService<UserManager<UserSchema.IdentityUser>>();

            string[] roleNames = ["Admin", "Manager", "Member"];
            IdentityResult roleResult;

            foreach (var roleName in roleNames)
            {
                var roleExist = await RoleManager.RoleExistsAsync(roleName);
                if (!roleExist)
                {
                    //create the roles and seed them to the database: Question 1
                    roleResult = await RoleManager.CreateAsync(new UserSchema.IdentityRole
                    {
                        Id = Guid.NewGuid(),
                        Name = roleName,
                        NormalizedName = roleName,
                    });
                }
            }

            //TODO
            //Here you could create a super user who will maintain the web app
            var poweruser = new UserSchema.IdentityUser
            {
                Id = Guid.NewGuid(),
                UserName = "Admin",
                ConcurrencyStamp = Guid.NewGuid().ToString(),
                PwdUpdatedAt = DateTimeOffset.Now
            };
            //Ensure you have these values in your appsettings.json file
            string userPWD = "Admin123!";
            var _user = await UserManager.FindByNameAsync("Admin");

            if (_user == null)
            {
                var createPowerUser = await UserManager.CreateAsync(poweruser, userPWD);
                if (createPowerUser.Succeeded)
                {
                    //here we tie the new user to the role
                    await UserManager.AddToRoleAsync(poweruser, "Admin");

                }
                else
                {
                    Console.WriteLine(JsonConvert.SerializeObject(createPowerUser.Errors));
                    throw new Exception("cannot init user");
                }
            }
        }

        public void Dispose()
        {
            db.Dispose();
            _scope?.Dispose();
        }
    }
}
