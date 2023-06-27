using BMD.DeviceControl;
using BMD.Initial;
using BMD.Tools;
using Database;
using DataModel;
using LinqToDB;
using LinqToDB.AspNet;
using LinqToDB.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.OpenApi.Models;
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
            new string[]{}
        }
    });
});

var connStr = builder.Configuration.GetConnectionString("BMD") ?? throw new Exception("connStr is empty, check config section");

Func<DataOptions, DataOptions> dbConfig = new((options) =>
{
    return options.UsePostgreSQL(connStr);
});


builder.Services.AddLinqToDBContext<BmdDb>((provicer, option) => dbConfig(option));

builder.Services.AddTransient(typeof(DataConnection), typeof(BmdDb));

//builder.Services.AddSingleton<BmdConnectionFactory>();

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
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
    options.Lockout.MaxFailedAccessAttempts = 5;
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
            context.Response.StatusCode = 403;
            return Task.FromResult(0);
        },
/*        OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = 401;
            return Task.FromResult(0);
        }*/
    };

    options.LoginPath = "/login";
    options.SlidingExpiration = true;
});

// builder.Services.AddAuthorization(options =>
// {
//     options.FallbackPolicy = new AuthorizationPolicyBuilder()
//         .RequireAuthenticatedUser()
//         .Build();
// });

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

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

/*app.UseWhen(context =>
    context.Request.Path.StartsWithSegments("/api"),
    appBuilder =>
    {
        appBuilder.UseAuthentication();
        appBuilder.UseAuthorization();
    }
);*/

app.UseWhen(context => context.Request.Path.StartsWithSegments("/api"),
    appBuilder =>
    {
        appBuilder.UseAuthentication();
        appBuilder.UseAuthorization();
    }
);


// app.UseAuthentication();
// app.UseAuthorization();

app.MapHub<ServerEventsHub>("/events").AllowAnonymous();

// 'UseEndpoints' should be put before 'UseSpa' 
app.UseEndpoints(e =>
{
    e.MapControllers();
});

app.UseHttpsRedirection();

app.MapControllers().RequireAuthorization();


var apiRoute =
    app
        .MapGroup("api")
        .WithOpenApi();

Storage.Apis.LocalStorage.LocalStorage.registerLocalStorageEndpoints(apiRoute);
app.Services.GetService<IniitialCheck>();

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
