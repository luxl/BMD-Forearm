using BMD.DeviceControl;
using BMD.Initial;
using BMD.Tools;
using DataModel;
using LinqToDB;
using LinqToDB.AspNet;
using LinqToDB.Data;
using Microsoft.AspNetCore.Authorization;
using System.Text.Json.Serialization;
using BMD.Scan;
using BMD.SignalRHub;
using MessagePack;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services
    .AddControllers()
    .AddJsonOptions(
        options =>
        {
           // options.JsonSerializerOptions.PropertyNamingPolicy = new SnakeCaseNamingPolicy();
            options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        });

// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.CustomSchemaIds(type => type.FullName?.Replace('+','.'));
});

var connStr = builder.Configuration.GetConnectionString("BMD") ?? throw new Exception("connStr is empty, check config section");

builder.Services.AddLinqToDBContext<BmdDb>
    ((provider, options) =>
    {
        return options.UsePostgreSQL(connStr);
    });

/*builder.Services.AddAuthorization(options =>
{
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();
});*/

builder.Services.AddTransient(typeof(DataConnection), typeof(BmdDb));

builder.Services.AddSingleton<IniitialCheck>();

//AddPostgresDatabaseConnection(connStr, builder);
/*builder.Services.AddLinqToDBContext<DatabaseConnection>
        ((provider, options) => options.UsePostgreSQL(connStr));*/

builder.Services.AddBmdGrpcClients(builder.Configuration);
builder.Services.AddFullBodyControlService();
builder.Services.AddScanControlService();

// signalR
builder.Services.AddSignalR().AddMessagePackProtocol(options =>
{
    options.SerializerOptions = MessagePackSerializerOptions.Standard
        .WithSecurity(MessagePackSecurity.UntrustedData);
});
builder.Services.AddEventNotificatorService();


var app = builder.Build();

if (app.Environment.IsProduction())
{
    // 'UseDefaultFiles' will default to use 'index.html', should before 'UseStaticFiles'
    app.UseDefaultFiles();
    app.UseStaticFiles();
}


app.UseRouting();
app.UseAuthorization();

app.MapHub<ServerEventsHub>("/events");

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

var apiRoute =
    app
        .MapGroup("api")
        .WithOpenApi();

Storage.Apis.LocalStorage.LocalStorage.registerLocalStorageEndpoints(apiRoute);
app.Services.GetService<IniitialCheck>();

app.Run();
