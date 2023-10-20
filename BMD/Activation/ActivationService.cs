using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.DataProtection.KeyManagement;
using Microsoft.IdentityModel.Tokens;
using STAN.Client;
using System.IdentityModel.Tokens.Jwt;
using System.Management;
using System.Security.Cryptography;

namespace BMD.Activation
{
    public class ActivationService
    {
        private readonly IServiceProvider _service;
        public static ActivationStatus Status { get; private set; } = new();

        private readonly string publicKeyFilePath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Activation", "rsa.pem.pub");

        public ActivationService(IServiceProvider service)
        {
            _service = service;
            CheckActivationHourly();
        }

        public Task CheckActivationHourly() 
        {
            return Task.Run(async delegate {
                while(true)
                {
                    await CheckActivationStatus();
                    Thread.Sleep(TimeSpan.FromHours(1));
                }
            });
        }

        public async Task<ActivationStatus> UpdateActivationToken(string token)
        {
            await using var db = _service.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
            var systemInfo = await db.System.Infos.SingleAsync();
            systemInfo.ActivationCode = token;
            await db.UpdateAsync(systemInfo);

            return await CheckActivationStatus();
        }

        private async Task ResetSerialNumber()
        {
            await using var db = _service.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
            var info = await db.System.Infos.SingleAsync();
            info.ProductSerialNumber = FingerPrint.Value(info.ProductUniqueNumber.ToString());
            await db.UpdateAsync(info);
        }

        public async Task<ActivationStatus> CheckActivationStatus()
        {
            await ResetSerialNumber();
            await using var db = _service.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
            var systemInfo = await
                db.System.Infos.SingleAsync();
            var activationToken = systemInfo.ActivationCode;

            if (activationToken == null)
            {
                return new ActivationStatus { State = ActivationState.Unactivated };
            }

            var pubrsa = RSA.Create();
            var pubpem = File.ReadAllText(publicKeyFilePath);

            pubrsa.ImportFromPem(pubpem);

            var publicKey = new RsaSecurityKey(pubrsa);

            var validationParameters = new TokenValidationParameters
            {
                ValidateIssuer = false,
                ValidateAudience = false,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = publicKey,
                ValidateLifetime = true
            };

            var readToken = new JwtSecurityTokenHandler().ReadJwtToken(activationToken);
            var expirationTime = readToken.ValidTo;
            try
            {
                // This will throw if the signature is invalid
                var token = new JwtSecurityTokenHandler().ValidateToken(activationToken, validationParameters, out _);
               
                var tokenSerialNumber = token.Claims.Where(c => c.Type == "product-serial-id").SingleOrDefault();
                var advanceFunctionalities = 
                    token.Claims
                        .Where(c => c.Type == "function")
                        .Select(c => Enum.Parse<AdvanceFunctionality>(c.Value))
                        .ToList();

                if (tokenSerialNumber == null || systemInfo.ProductSerialNumber != tokenSerialNumber.Value)
                {
                    Status = new ActivationStatus
                    {
                        SerialNumber = systemInfo.ProductSerialNumber,
                        State = ActivationState.InvalidToken,
                        ExpirationTime = expirationTime,
                    };
                    return Status;
                }

                Status = new ActivationStatus
                {
                    SerialNumber = systemInfo.ProductSerialNumber,
                    State = ActivationState.Activated,
                    ExpirationTime = expirationTime,
                    AdvanceFunctionalities = advanceFunctionalities
                };

                return Status;
            }
            catch (SecurityTokenExpiredException)
            {
                Status = new ActivationStatus
                {
                    SerialNumber = systemInfo.ProductSerialNumber,
                    State = ActivationState.Expired,
                    ExpirationTime = expirationTime
                };
                return Status;
            }
            catch (SecurityTokenException e)
            {
                Console.WriteLine(e.Message);
                Status =  new ActivationStatus
                {
                    SerialNumber = systemInfo.ProductSerialNumber,
                    State = ActivationState.InvalidToken,
                    ExpirationTime = expirationTime
                };
                return Status;
            }
        }
    
        public async Task<string> GetSerialNumber()
        {
            //
            await using var db = _service.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
            var info = await db.System.Infos.SingleAsync();
            return info.ProductSerialNumber;
        }
    }
}

