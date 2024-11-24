using BMD;
using BMD.Activation;
using BMD.Analysis;
using BMD.Cache;
using BMD.Controllers.User;
using BMD.Dicom;
using BMD.Forearm;
using BMD.His;
using BMD.Image;
using BMD.Initial;
using BMD.QualityAssurance;
using BMD.Scan;
using BMD.SignalRHub;
using BMD.Tools;
using Database;
using Database.Migrations;
using DataModel;
using FluentMigrator.Runner;
using HIS;
using LinqToDB;
using LinqToDB.AspNet;
using LinqToDB.Data;
using MessagePack;
using MessagePack.Resolvers;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.Extensions.FileProviders;
using Microsoft.OpenApi.Models;
using Serilog;
using Serilog.Events;
using Serilog.Filters;
using Serilog.Formatting.Json;
using Storage;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography.X509Certificates;
using System.Text.Json.Serialization;

// var builder = WebApplication.CreateBuilder(args);

Console.WriteLine("Start");

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    //    WebRootPath = "frontend_ui_dist"
});
var entry = Assembly.GetEntryAssembly() ?? throw new Exception("entry is empty");
var appPath = Path.GetDirectoryName(entry.Location) ?? throw new Exception("appPath is empty"); ;

Log.Logger =
    new LoggerConfiguration()
/*        .Filter
        .ByExcluding(lc => {
            if (!lc.Properties.ContainsKey("Path"))
                return false;
            var check = !lc.Properties["Path"].ToString().StartsWith("/api")
            return check;
        })*/
        .WriteTo.Logger(lc =>
            lc
                .Filter
                //.ByIncludingOnly(Matching.FromSource<DeviceStatusStreamHub>())
                .ByIncludingOnly(Matching.FromSource("BMD.DeviceControl"))
                .WriteTo.File(Path.Combine(appPath, "log", "device", "device.log"), rollingInterval: RollingInterval.Day)
        )
        .WriteTo.Logger(lc =>
            lc
                .Filter
                //.ByIncludingOnly(Matching.FromSource<DeviceStatusStreamHub>())
                .ByExcluding(Matching.FromSource("BMD.DeviceControl"))
                .WriteTo.File(new JsonFormatter(), Path.Combine(appPath, "log", "general", "general.log"), rollingInterval: RollingInterval.Day)
                .WriteTo.Console()
                .Filter
                .ByExcluding(e =>
                {
                    if (e.Level <= LogEventLevel.Information && Matching.FromSource("Microsoft.AspNetCore")(e))
                    {
                        return true;
                    }

                    return false;
                })
        )
        .CreateLogger();

builder.Host.UseSerilog();
// builder.Logging.AddSerilog();
// builder.Logging.AddFile(Path.Combine(appPath, "log", "{Date}.log"), retainedFileCountLimit: 90);
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
    options.MimeTypes =
        ResponseCompressionDefaults.MimeTypes.Concat(
            ["image/svg+xml", "application/octet-stream"]);
});

builder.Services.Configure<BrotliCompressionProviderOptions>(options =>
{
    options.Level = CompressionLevel.Fastest;
});

builder.Services.Configure<GzipCompressionProviderOptions>(options =>
{
    options.Level = CompressionLevel.SmallestSize;
});

// Add services to the container.
builder.Services.AddMemoryCache();
builder.Services.AddDicomService();

builder.WebHost.ConfigureKestrel(options =>
{
    var embeddedFile = new EmbeddedFileProvider(Assembly.GetExecutingAssembly());
    var cert = X509Certificate2.CreateFromPem(
        new StreamReader(embeddedFile.GetFileInfo("Resources/Cert/innoary.cert").CreateReadStream()).ReadToEnd()
            .AsSpan(),
        new StreamReader(embeddedFile.GetFileInfo("Resources/Cert/innoary.key").CreateReadStream()).ReadToEnd().AsSpan()
    );

    // On Windows, the certificate loading inside Kestrel assumes you are always using a PFX-format certificate - PKCS12.
    // so have to use cert.export() method, or it will fail on windows(connection closed error). stupid error in x509cert and windows
    options.ConfigureEndpointDefaults(o => o.UseHttps(new X509Certificate2(cert.Export(X509ContentType.Pkcs12))));
    options.Limits.MaxRequestBodySize = 1024 * 1024 * 100; // 100MB
    var http2 = options.Limits.Http2;
    http2.InitialConnectionWindowSize = 1024 * 1024 * 64; // 64 MB
    http2.InitialStreamWindowSize = 1024 * 1024 * 64; // 64 MB
});

builder.Services
    .AddControllers()
    .AddApplicationPart(typeof(HisClient).Assembly)
    .AddJsonOptions(
        options =>
        {
            options.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
            // options.JsonSerializerOptions.PropertyNamingPolicy = new SnakeCaseNamingPolicy();
            options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        });

// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.CustomSchemaIds(type => type.FullName?.Replace('+', '.'));
    options.SwaggerDoc("v1", new OpenApiInfo { Title = "BMD API", Version = "v1" });
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        In = ParameterLocation.Header,
        Description = "Please enter a valid token",
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        BearerFormat = "Cookie",
        Scheme = "Bearer"
    });
    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type=ReferenceType.SecurityScheme,
                    Id="Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var connStr = builder.Configuration.GetConnectionString("BMD");// ?? throw new Exception("con null");

if (connStr == null)
{
    var server = new MysticMind.PostgresEmbed.PgServer("15.3.0", "bbmmdd-admin", appPath, Guid.Parse("8af78e6c-f928-4630-8ba4-81880a2c3524"));
    Log.Logger.Information($"PSQL PORT {server.PgPort}");
    server.Stop();
    server.Start();
    builder.Services.AddHostedService(_ => new EmbeddedPsqlServerHostService(server));

    connStr = $"Server=localhost;Port={server.PgPort};User Id={server.PgUser};Database=postgres";
}

Func<DataOptions, DataOptions> dbConfig = new((options) =>
{
    return options.UsePostgreSQL(connStr);
});

builder.Services.AddLinqToDBContext<BmdDb>((provicer, option) => dbConfig(option));

builder.Services.AddTransient(typeof(DataConnection), typeof(BmdDb));

builder.Services.AddIdentity<UserSchema.IdentityUser, UserSchema.IdentityRole>(options =>
{
    // Password settings.
    options.Password.RequireDigit = true;
    options.Password.RequireLowercase = true;
    options.Password.RequireNonAlphanumeric = true;
    options.Password.RequireUppercase = true;
    options.Password.RequiredLength = 6;
    options.Password.RequiredUniqueChars = 1;

    // Lockout settings.
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(1);
    options.Lockout.MaxFailedAccessAttempts = 10;
    options.Lockout.AllowedForNewUsers = true;

    // User settings.
    options.User.AllowedUserNameCharacters =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._@+";
    options.User.RequireUniqueEmail = false;
})
    .AddRoles<UserSchema.IdentityRole>()
    .AddLinqToDBStores<
        Guid,
        UserSchema.IdentityUserClaim,
        UserSchema.IdentityUserRole,
        UserSchema.IdentityUserLogin,
        UserSchema.IdentityUserToken,
        UserSchema.IdentityRoleClaim
        >(new BmdConnectionFactory(dbConfig)) //here
    .AddDefaultTokenProviders();

builder.Services.ConfigureApplicationCookie(options =>
{
    // Cookie settings
    options.Cookie.Name = "hql-bmd";
    options.Cookie.HttpOnly = true;
    options.ExpireTimeSpan = TimeSpan.FromHours(12);

    options.Events = new CookieAuthenticationEvents
    {
        OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.FromResult(0);
        },
        OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.FromResult(0);
        }
    };

    options.SlidingExpiration = true;
});


builder.Services.AddSingleton<InitialCheck>();

// builder.Services.AddBmdGrpcClients(builder.Configuration);
builder.Services.AddFingerprintService();
//builder.Services.AddFullBodyControlService();
//builder.Services.AddScanControlService();
//builder.Services.AddReconService(builder.Configuration);
builder.Services.AddImageQueryService();
builder.Services.AddAnalysisService();
builder.Services.AddActivationService();
//builder.Services.AddQaService();

builder.Services.AddForearmService();
builder.Services.AddScoped<LocalStorage.LocalStorage>(p => new LocalStorage.LocalStorage(new IStorage.StorageManagerEnvironment(
    dB: p.CreateScope().ServiceProvider.GetRequiredService<BmdDb>(),
    storageDirectory: new DirectoryInfo(p.GetRequiredService<IConfiguration>()
            .GetSection("Storage")
            .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null"))
    )));
builder.Services.AddQaService();
builder.Services.AddHisService();

builder.Services.AddSingleton<ImageFormatTransformService>();

// signalR
builder.Services.AddSignalR().AddMessagePackProtocol(options =>
{
    // config composite resolver, the 'DynamicEnumAsStringResolver' must be in front of 'ContractlessStandardResolver'.
    // 'DynamicEnumAsStringResolver' is useful for [EnumMember] attribute
    options.SerializerOptions = MessagePackSerializerOptions.Standard
        .WithResolver(CompositeResolver.Create(
            BuiltinResolver.Instance,
            AttributeFormatterResolver.Instance,
            DynamicEnumAsStringResolver.Instance,
            ContractlessStandardResolver.Instance
            ))
        .WithSecurity(MessagePackSecurity.UntrustedData);
});
builder.Services.AddEventNotificatorService();

builder
    .Services
    .AddFluentMigratorCore()
    .ConfigureRunner(rb =>
        rb
            .AddPostgres()
            .WithGlobalConnectionString(connStr)
            .ScanIn(typeof(_0_initDB).Assembly)
            .For.Migrations());
// .AddLogging(lb => lb.AddFluentMigratorConsole());

builder.Services.AddSingleton<ImageCacheService>();
builder.Services.AddForearmService();
builder.Services.AddSingleton<IAuthorizationHandler, EnsureUserNotNullHandler>();
builder.Services.AddScoped<LocalStorage.LocalStorage>(p => new LocalStorage.LocalStorage(new IStorage.StorageManagerEnvironment(
    dB: p.CreateScope().ServiceProvider.GetRequiredService<BmdDb>(),
    storageDirectory: new DirectoryInfo(p.GetRequiredService<IConfiguration>()
            .GetSection("Storage")
            .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null"))
    )));

var app = builder.Build();

// add no cache header to response
app.Use(async (context, next) =>
{
    context.Response.Headers.Append("Cache-Control", "no-cache");
    await next();
});

app.UseResponseCompression();

if (app.Environment.IsProduction())
{
    var embeddedFile = new EmbeddedFileProvider(Assembly.GetExecutingAssembly());
    var wwwRootFiles = new EmbeddedProviderWithPath(embeddedFile, "frontend_ui_dist");
    // 'UseDefaultFiles' will default to use 'index.html', should before 'UseStaticFiles'
    app.UseDefaultFiles(new DefaultFilesOptions
    {
        FileProvider = wwwRootFiles,
    });
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = wwwRootFiles,
        OnPrepareResponse = context => { context.Context.Response.Headers.Append("Cache-Control", "no-cache"); }
    });

    // this line is important, or the page will be 404 if you refresh pages when serving static files in wwwroot
    app.MapFallbackToFile("index.html", new StaticFileOptions
    {
        FileProvider = wwwRootFiles,
    });
}

app.UseRouting();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseWhen(context => context.Request.Path.StartsWithSegments("/api"),
    appBuilder =>
    {
        appBuilder.UseAuthentication();
        appBuilder.UseAuthorization();
        appBuilder.UseSerilogRequestLogging();
    }
);

app.MapHub<ServerEventsHub>("/events").AllowAnonymous();
//app.MapHub<DeviceStatusStreamHub>("/device-status").AllowAnonymous();
app.MapHub<ForeDeviceStatusStreamHub>("/forearm/device-status").AllowAnonymous();

app.MapHub<BmdImageHub>("/bmd-image").AllowAnonymous();
app.MapHub<CameraHub>("/camera").AllowAnonymous();
app.MapHub<ForearmBatteryInfoHub>("/forearm-battery-info");

// 'UseEndpoints' should be put before 'UseSpa'
app.UseEndpoints(e =>
{
    e.MapControllers();
});

app.UseHttpsRedirection();

app.Services.GetService<InitialCheck>();
// warm up services
//app.Services.GetService<ImagePusher>();
app.Services.GetService<ScanEventPusher>();
app.Services.GetService<ScanDataHandler>();
app.Services.GetService<AnalysisStatePusher>();
app.Services.GetService<IQaStatePusher>();
app.InitForearmService();
app.Services.InitActivationService();
await app.Services.InitHisServiceAsync();
app.InitHISClient<HisClient>();
var fingerprint = app.Services.GetRequiredService<IFingerprint>();
await fingerprint.CalculateFingerprint();
app.MapControllers().RequireAuthorization(p => p.AddRequirements(new EnsureUserNotNullRequierement()));
var apiRoute =
    app
        .MapGroup("api")
        .WithOpenApi();

Storage.Apis.LocalStorage.LocalStorage.registerLocalStorageEndpoints(apiRoute);

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSpa(spa =>
    {
        spa.UseProxyToSpaDevelopmentServer("http://localhost:6600");
    });
}
else
{
    app.UseHsts();
}


app.Run();

