using DataModel;
using LinqToDB;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Cryptography;
using System.Text;

namespace BMD.Activation
{
    public class ActivationService(IServiceProvider service, IFingerprint fingerprintService)
    {
        public static ActivationStatus Status { get; private set; } = new();


        // CheckActivationHourly();

        // public Task CheckActivationHourly()
        // {
        //     return Task.Run(async delegate
        //     {
        //         while (true)
        //         {
        //             var db = _service.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
        //
        //             var systemInfo = await db.System.Infos.SingleAsync();
        //
        //             if (systemInfo.SystemActivationSecureTimeRecord < DateTimeOffset.Now)
        //             {
        //                 systemInfo.SystemActivationSecureTimeRecord = DateTimeOffset.Now;
        //                 await db.UpdateAsync(systemInfo);
        //             }
        //             await db.DisposeAsync();
        //
        //             await CheckActivationStatus();
        //
        //             Thread.Sleep(TimeSpan.FromHours(1));
        //         }
        //     });
        // }

        public async Task<ActivationStatus> UpdateActivationToken(string token)
        {
            await using var db = service.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
            var systemInfo = await db.System.Infos.SingleAsync();
            systemInfo.ActivationCode = token;

            var status = await CheckActivationStatus(systemInfo);

            if (status.IsActivated())
            {
                await db.UpdateAsync(systemInfo);
            }

            return status;
        }
        
        // private async Task ResetSerialNumber()
        // {
        //     await using var db = service.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
        //     var info = await db.System.Infos.SingleAsync();
        //     info.ProductSerialNumber = FingerPrint.Value(info.ProductUniqueNumber.ToString(), mainCode, fpgaCode);
        //     await db.UpdateAsync(info);
        // }

        public ActivationStatus BuildActivationStatus(ActivationState state, JwtSecurityToken token, SystemSchema.Info info, List<AdvanceFunctionality> advanceFunctionalities)
        {
            return new ActivationStatus
            {
                Subject = token.Subject,
                SerialNumber = info.ProductSerialNumber,
                State = state,
                NotBeforeTime = token.ValidFrom,
                ExpirationTime = token.ValidTo,
                AdvanceFunctionalities = advanceFunctionalities
            };
        }

        private async Task<ActivationStatus> CheckActivationStatus(SystemSchema.Info systemInfo)
        {
            // check fingerprint state first
            if (!fingerprintService.FingerprintResult.IsOk())
            {
                Status = new ActivationStatus { State = ActivationState.Blocked };
                return Status;
            }

            var fingerprint = fingerprintService.FingerprintResult switch
            {
                FingerprintOk v => v,
                _ => throw new Exception("fingerprint is not ready")
            };
            
            var activationToken = systemInfo.ActivationCode;

            if (activationToken is null)
            {
                Status = new ActivationStatus { State = ActivationState.Unactivated };
                return Status;
            }

            if (systemInfo.SystemActivationSecureTimeRecord > DateTimeOffset.Now)
            {
                Status = new ActivationStatus { State = ActivationState.InvalidToken };
                return Status;
            }

            var pubrsa = RSA.Create();
            await using var publicKeyFileStream = GetType().Assembly.GetManifestResourceStream("BMD.Activation.rsa.pem.pub") ?? throw new Exception("public key not found");
            using var sr = new StreamReader(publicKeyFileStream, Encoding.UTF8);

            var pubpem = await sr.ReadToEndAsync();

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

            var readToken = new JwtSecurityTokenHandler().ReadJwtToken(systemInfo.ActivationCode);
            var expirationTime = readToken.ValidTo;

            ActivationStatus getStatus(ActivationState state, List<AdvanceFunctionality> advanceFunctionalities) =>
                BuildActivationStatus(state, readToken, systemInfo, advanceFunctionalities);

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

                // Attention: now the product-serial-id is not from Db, just use the IFingerprint service 
                if (tokenSerialNumber == null || fingerprint.Value != tokenSerialNumber.Value)
                {
                    Status = getStatus(ActivationState.InvalidToken, advanceFunctionalities);
                    return Status;
                }
                if (readToken.ValidFrom > DateTime.Now)
                {
                    Status = getStatus(ActivationState.Blocked, advanceFunctionalities);
                    return Status;
                }

                Status = getStatus(ActivationState.Activated, advanceFunctionalities);

                return Status;
            }
            catch (SecurityTokenExpiredException)
            {
                Status = getStatus(ActivationState.Expired, []);
                return Status;
            }
            catch (SecurityTokenMalformedException)
            {
                Status = getStatus(ActivationState.InvalidToken, []);
                return Status;
            }
            catch (SecurityTokenException)
            {
                Status = getStatus(ActivationState.InvalidToken, []);
                return Status;
            }
        }

        public async Task<ActivationStatus> CheckActivationStatus()
        {
            await using var db = service.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
            var systemInfo = await
                db.System.Infos.SingleAsync();

            return await CheckActivationStatus(systemInfo);
        }
    }
}

