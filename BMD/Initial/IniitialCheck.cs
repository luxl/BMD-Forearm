using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Identity;
using Newtonsoft.Json;

namespace BMD.Initial
{
    public class IniitialCheck : IDisposable
    {
        private readonly IServiceScope _scope;
        private readonly BmdDb db;
        public IniitialCheck(IServiceProvider services, CancellationToken cancel = default)
        {
            _scope = services.CreateScope();
            db = _scope.ServiceProvider.GetService<BmdDb>() ?? throw new Exception("BmdDb is null");

            CreateRoles(services).Wait();

            CheckEnum<DataModel.Types.Patient.Sex>(db.Patient.Sexes.Select(s => s.Sex1), async (s, cancel) =>
            {
                var sex = new PatientSchema.Sex { Sex1 = s.ToString() };
                await db.InsertAsync(sex);
            }).Wait();

            CheckEnum<DataModel.Types.Patient.Race>(db.Patient.Races.Select(r => r.Race1), async (r, cancel) =>
            {
                var race = new PatientSchema.Race { Race1 = r.ToString() };
                await db.InsertAsync(race);
            }).Wait();

            CheckEnum<DataModel.Types.Patient.Race>(db.Patient.Races.Select(r => r.Race1), async (r, cancel) =>
            {
                var race = new PatientSchema.Race { Race1 = r.ToString() };
                await db.InsertAsync(race);
            }).Wait();

            CheckEnum<DataModel.Types.ImageRoiType>(db.Image.RoiTypes.Select(r => r.RoiType1), async (r, cancel) =>
            {
                var roiType = new ImageSchema.RoiType { RoiType1 = r.ToString() };
                await db.InsertAsync(roiType);
            }).Wait();

            CheckEnum<DataModel.Types.ImageDataType>(db.Image.DataTypes.Select(d => d.DataType1), async (d, cancel) =>
            {
                var dataType = new ImageSchema.DataType { DataType1 = d.ToString() };
                await db.InsertAsync(dataType);
            }).Wait();

            CheckEnum<DataModel.Types.BlobType>(db.Storage.BlobTypes.Select(b => b.Type), async (b, cancel) =>
            {
                var blobType = new StorageSchema.BlobType { Type = b.ToString() };
                await db.InsertAsync(blobType);
            }).Wait();

            CheckEnum<DataModel.Types.AnalyzeType>(db.Analysis.Types.Select(a => a.Type1), async (a, cancel) =>
            {
                var analyzeType = new AnalysisSchema.Type { Type1 = a.ToString() };
                await db.InsertAsync(analyzeType);
            }).Wait();
        }
        private async Task CheckEnum<TEnum>(IQueryable<string> table, Func<TEnum,CancellationToken,Task> lostValueHandler,CancellationToken cancel = default) where TEnum : struct , Enum 
        {
            var enumTypes = Enum.GetValues<TEnum>();
            IList<string> tableValues = await table.ToArrayAsync(cancel);
            var lostVal = enumTypes.Where(s => !tableValues.Contains(s.ToString()));
            foreach (var val in lostVal)
            {
                await lostValueHandler(val,cancel);
            }
        }

        private async Task CreateRoles(IServiceProvider serviceProvider)
        {
            //initializing custom roles 
            var RoleManager = serviceProvider.CreateScope().ServiceProvider.GetRequiredService<RoleManager<UserSchema.IdentityRole>>();
            var UserManager = serviceProvider.CreateScope().ServiceProvider.GetRequiredService<UserManager<UserSchema.IdentityUser>>();
            string[] roleNames = { "Admin", "Manager", "Member" };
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
