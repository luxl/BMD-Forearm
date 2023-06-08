using BMD.DeviceControl;

using LinqToDB.AspNet;
using static HQLHttpLibrary.DB;
using System;
using LinqToDB;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var connStr = builder.Configuration.GetConnectionString("BMD") ?? throw new Exception("connStr is empty, check config section");

AddPostgresDatabaseConnection(connStr, builder);
/*builder.Services.AddLinqToDBContext<DatabaseConnection>
        ((provider, options) => options.UsePostgreSQL(connStr));*/

builder.Services.AddBmdGrpcClients(builder.Configuration);

var app = builder.Build();

if (app.Environment.IsProduction())
{
    // 'UseDefaultFiles' will default to use 'index.html', should before 'UseStaticFiles'
    app.UseDefaultFiles();
    app.UseStaticFiles();
}


app.UseRouting();
app.UseAuthorization();


// 'UseEndpoints' should be put before 'UseSpa' 
app.UseEndpoints(endpoints =>
{
    endpoints.MapControllers();
});


// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.UseSpa(spa =>
    {
        spa.UseProxyToSpaDevelopmentServer("http://localhost:6600");
    });
}

app.UseHttpsRedirection();


app.MapControllers();

Storage.Apis.LocalStorage.LocalStorage.registerLocalStorageEndpoints("api", app);

app.Run();