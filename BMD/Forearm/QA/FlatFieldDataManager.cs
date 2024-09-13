using System.Diagnostics;
using DataModel;
using LinqToDB;

namespace BMD.Forearm.QA;

public record FlatFieldDataPath
{
    public string? DarkDataPath { get; set; }
    public string? LightLowEnergyDataPath { get; set; }
    public string? LightHighEnergyDataPath { get; set; }
}


public static class FlatFieldDataManager
{
    public static async Task SetNewCurrentFlatFieldData(BmdDb db, Guid scanId)
    {
        
        // make sure only one flat field data is used
        await db.QualityAssurance.CurrentUsedFlatFields.DeleteAsync();
        // delete any other scan data
        await db.QualityAssurance.FlatFieldScanResults
            .Where(f => f.Id != scanId && f.IsDefault == false)
            .DeleteAsync();
        await db.QualityAssurance.CurrentUsedFlatFields.InsertAsync(() => new QualityAssuranceSchema.CurrentUsedFlatField
        {
            Id = scanId
        });
    }
    
    public static async Task DeletePreviousFlatFieldData(BmdDb db, Guid scanId)
    {
        await SetNewCurrentFlatFieldData(db, scanId);
        
        await db.QualityAssurance.FlatFieldScanResults
            .Where(f => f.Id != scanId && f.IsDefault == false)
            .DeleteAsync();
    }
    
    public static async Task ResetToDefaultFlatFieldData(BmdDb db)
    {
        var defaultFlatField =
            await db.QualityAssurance.FlatFieldScanResults.Where(f => f.IsDefault == true).FirstAsync();
        await db.QualityAssurance.CurrentUsedFlatFields.DeleteAsync();
        await db.QualityAssurance.CurrentUsedFlatFields.InsertAsync(() =>new QualityAssuranceSchema.CurrentUsedFlatField
        {
            Id = defaultFlatField.Id
        });
    }
    
    public static async Task InsertFlatFieldScanResult(BmdDb db, Guid scanId, byte[]? darkData, byte[]? lightLowEnergyData, 
        byte[]? lightHighEnergyData)
    {
        var isExist = await db.QualityAssurance.FlatFieldScanResults.AnyAsync(f => f.Id == scanId);
        if (isExist)
        {
            // update if data is not null
            if (darkData is not null)
            {
                await db.QualityAssurance.FlatFieldScanResults
                    .Where(f => f.Id == scanId)
                    .Set(f => f.DarkData, darkData)
                    .UpdateAsync();
            }
            if (lightLowEnergyData is not null)
            {
                await db.QualityAssurance.FlatFieldScanResults
                    .Where(f => f.Id == scanId)
                    .Set(f => f.LightLowEnergyData, lightLowEnergyData)
                    .UpdateAsync();
            }
            if (lightHighEnergyData is not null)
            {
                await db.QualityAssurance.FlatFieldScanResults
                    .Where(f => f.Id == scanId)
                    .Set(f => f.LightHighEnergyData, lightHighEnergyData)
                    .UpdateAsync();
            }
            return;
        }
        
        var flatFieldScanResult = new QualityAssuranceSchema.FlatFieldScanResult
        {
            Id = scanId,
            IsDefault = false,
            DarkData = darkData,
            LightLowEnergyData = lightLowEnergyData,
            LightHighEnergyData = lightHighEnergyData,
            StartTime = DateTimeOffset.Now,
            EndTime = DateTimeOffset.Now
        };
        await db.InsertAsync(flatFieldScanResult);
    }
    
    public static async Task<FlatFieldDataPath> WriteFlatFieldDataToFile(BmdDb db, ILogger logger)
    {
        logger.LogInformation("begin write flat field data");
        var current = await db.QualityAssurance.CurrentUsedFlatFields.SingleOrDefaultAsync();
        if (current is null)
        {
            // use default
            var defaultFlatField = await db.QualityAssurance.FlatFieldScanResults.Where(f => f.IsDefault == true).FirstAsync();
            current = new QualityAssuranceSchema.CurrentUsedFlatField
            {
                Id = defaultFlatField.Id
            };
        }
        var flatFieldData = await db.QualityAssurance.FlatFieldScanResults.Where(f => f.Id == current.Id).FirstAsync();
        
        logger.LogInformation("begin kill forearm process");
        // kill any running forearm process
        Process.GetProcessesByName("forearm").ToList().ForEach(p =>
        {
            logger.LogInformation($"found forearm process with pid: {p.Id}");
            p.Kill();
        });
        Process.GetProcessesByName("forearm.exe").ToList().ForEach(p =>
        {
            logger.LogInformation($"found forearm process with pid: {p.Id}");
            p.Kill();
        });
        logger.LogInformation("forearm process killed");
        
        // generate path for three data, base on temp path
        string? darkPath = null;
        string? lightLowEnergyPath = null;
        string? lightHighEnergyPath = null;

        if (flatFieldData.DarkData is not null)
        {
            darkPath = Path.Join(Path.GetTempPath(), "dark.data");
            if (!File.Exists(darkPath))
            {
                await File.WriteAllBytesAsync(darkPath, flatFieldData.DarkData);
            }
            logger.LogInformation("dark data written to {DarkPath}", darkPath);
        }
        if (flatFieldData.LightLowEnergyData is not null)
        {
            lightLowEnergyPath = Path.Join(Path.GetTempPath(), "light_low_energy.data");
            if (!File.Exists(lightLowEnergyPath))
            {
                await File.WriteAllBytesAsync(lightLowEnergyPath, flatFieldData.LightLowEnergyData);
            }
            logger.LogInformation("light low energy data written to {LightLowEnergyPath}", lightLowEnergyPath);
        }
        if (flatFieldData.LightHighEnergyData is not null)
        {
            lightHighEnergyPath = Path.Join(Path.GetTempPath(), "light_high_energy.data");
            if (!File.Exists(lightHighEnergyPath))
            {
                await File.WriteAllBytesAsync(lightHighEnergyPath, flatFieldData.LightHighEnergyData);
            }
            logger.LogInformation("light high energy data written to {LightHighEnergyPath}", lightHighEnergyPath);
        }
        
        return new FlatFieldDataPath
        {
            DarkDataPath = darkPath,
            LightLowEnergyDataPath = lightLowEnergyPath,
            LightHighEnergyDataPath = lightHighEnergyPath
        };
    }
}