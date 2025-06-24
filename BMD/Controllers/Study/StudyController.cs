using BMD.Activation;
using BMD.Controllers.Protocol;
using BMD.Controllers.Scan;
using BMD.Controllers.Tool;
using Database.Tools;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using System.Linq.Dynamic.Core;
using System.Text;
using BMD.Scan;
using static DataModel.PatientSchema;
using static DataModel.StudySchema;
using BMD.Forearm.Scan;

namespace BMD.Controllers.Study;

[ApiController]
[Route("api/[controller]")]
public class StudyController(BmdDb db, UserManager<UserSchema.IdentityUser> userManager, ScanService scanControlService, ILogger<StudyController> logger) : ControllerBase
{
    private IQueryable<HttpStudy> GetHttpStudys(bool containScanResult) => db.Study.Studies.GetHttpStudys(db, containScanResult);

    private Task<HttpStudy> GetHttpStudyByIdAsync(Guid id, bool containScanResult, CancellationToken cancel = default) => db.Study.Studies.Where(s => s.Id == id).GetHttpStudys(db, containScanResult).SingleAsync(cancel);


    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpStudy))]
    public async Task<IActionResult> GetStudy([FromRoute] Guid id, CancellationToken cancel, [FromQuery] bool? containScanResult = true)
    {
        var study = await db.Study.Studies.FindAsync(id, cancel);
        if (study == null)
        {
            return NotFound();
        }
        return Ok(await GetHttpStudyByIdAsync(study.Id, containScanResult ?? true, cancel));
    }


    [HttpGet("{id}/result-images")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpScanImageResult[]))]
    public async Task<IActionResult> GetStudyFullResultImages([FromRoute] Guid id, CancellationToken cancel)
    {
        var study = await db.Study.Studies.FindAsync(id, cancel);
        if (study == null)
        {
            return NotFound();
        }

        var imgs = await db.Study.Studies.Where(s => s.Id == id).GetStudyFullResultImagesByStudy(db).ToArrayAsync(cancel);

        return Ok(imgs);
    }

    [HttpPost("filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<HttpStudy[]>))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> Filter(CancellationToken cancel, [FromQuery] bool? containScanResult = false)
    {
        using var reader = new StreamReader(Request.Body, Encoding.UTF8);
        var listToFilter = await GetHttpStudys(containScanResult ?? false).ToArrayAsync();
        return await ControllerTool.FilterMethod(reader, listToFilter.AsQueryable(), fl => fl.OrderByDescending(f => f.CreatedAt), cancel);
    }

    [ActivationAuthorization]
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpStudy))]
    public async Task<IActionResult> AddStudy([FromBody] HttpStudy httpStudy, CancellationToken cancel)
    {
        using var transaction = await db.BeginTransactionAsync(cancel);
        var study = await httpStudy.ToStudy(db, cancel);
        //Check Operator ID for User
        var user = (await userManager.GetUserAsync(User)) ?? throw new Exception("_userManager.GetUserAsync is null");
        var opValid = await user.CheckOperatorExistByOpId(httpStudy.OperatorId, db, cancel);

        if (!opValid)
        {
            return BadRequest("invalid operator");
        }

        if (study.RiskFactorId == null)
        {
            var riskFactorId = await db.Patient.RiskFactors.PatientNewestRiskFactorsById(study.PatientId).Select(r => r.Id).SingleOrDefaultAsync(cancel);

            study.RiskFactorId = riskFactorId;

            /*            await study.InsertToDbAsync(db, cancel);
                        return Ok(study.ToHttpStudy(null));*/
        }

        await study.InsertToDbAsync(db, cancel);
        await study.InitProcess(db, cancel);

        var result = study.ToHttpStudy(null, false);
        await transaction.CommitAsync(cancel);

        return Ok(result);
    }

    [ActivationAuthorization]
    [HttpPost("{id}/add/protocol/{index}")]
    public async Task<IActionResult> AddProtocolToStudy([FromRoute] Guid id, [FromRoute] int index, [FromBody] HttpHQLProtocol httpHqlProtocol, CancellationToken cancel)
    {

        var protocol = httpHqlProtocol.ToProtocol();

        await using var transaction = await db.BeginTransactionAsync(cancel);

        await protocol.InsertAndBindStudyToDbAsync(id, index, db, cancel);
        var p = await db.Process.StudyProcesses.FindByStudyId(id).SingleAsync(cancel);
        await p.UpdateStatusAsync($"AddProtocolToStudy {index} {httpHqlProtocol.Id}", db, cancel);

        await transaction.CommitAsync(cancel);
        return Ok();
    }

    [ActivationAuthorization]
    [HttpPost("{id}/copy/protocol/{protocolId}/{index}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ProtocolSchema.Protocol))]
    public async Task<IActionResult> CopyProtocolToStudy([FromRoute] Guid id, [FromRoute] int index, [FromRoute] Guid protocolId, CancellationToken cancel)
    {
        var protocol = await db.Protocol.Protocols.FindAsync(protocolId, cancel);

        if (protocol == null)
        {
            return NotFound();
        }
        using var transaction = await db.BeginTransactionAsync(cancel);

        var copy = await protocol.CopyAndBindStudyAsync(Guid.NewGuid(), id, index, db, cancel);
        await protocol.InsertAndBindStudyToDbAsync(id, index, db, cancel);
        var p = await db.Process.StudyProcesses.FindByStudyId(id).SingleAsync(cancel);
        await p.UpdateStatusAsync($"CopyProtocolToStudy {index} {copy.Id}", db, cancel);
        await transaction.CommitAsync(cancel);
        return Ok(copy);
    }

    [ActivationAuthorization]
    [HttpPost("{id}/copy/protocol/{protocolId}/last")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ProtocolSchema.Protocol))]
    public async Task<IActionResult> CopyProtocolToStudyLast([FromRoute] Guid id, [FromRoute] Guid protocolId, CancellationToken cancel)
    {
        var protocol = await db.Protocol.Protocols.FindAsync(protocolId, cancel);

        if (protocol == null)
        {
            return NotFound();
        }
        using var transaction = await db.BeginTransactionAsync(cancel);

        var copy = await protocol.CopyAndBindStudyAsLastAsync(Guid.NewGuid(), id, db, cancel);

        var p = await db.Process.StudyProcesses.FindByStudyId(id).SingleAsync(cancel);
        await p.UpdateStatusAsync($"CopyProtocolToStudyLast {copy.Id}", db, cancel);
        await transaction.CommitAsync(cancel);
        return Ok(copy);
    }

    [ActivationAuthorization]
    [HttpPut]
    public async Task<IActionResult> UpdateStudy([FromBody] HttpStudy httpStudy, CancellationToken cancel)
    {
        if ((await db.Study.Studies.FindAsync(httpStudy.Id, cancel)) == null)
        {
            return NotFound();
        }

        var study = await httpStudy.ToStudy(db, cancel);

        using var transaction = await db.BeginTransactionAsync(cancel);

        await study.UpdateDbAsync(db, cancel);

        var p = await db.Process.StudyProcesses.FindByStudyId(httpStudy.Id).SingleAsync(cancel);
        await p.UpdateStatusAsync($"UpdateStudy", db, cancel);

        await transaction.CommitAsync(cancel);
        return Ok();
    }

    [ActivationAuthorization]
    [HttpPut("{id}/cancel")]
    public async Task<IActionResult> CancelStudy([FromRoute] Guid id, CancellationToken cancel)
    {
        var study = await db.Study.Studies.FindAsync(id, cancel);
        if (study == null)
        {
            return NotFound();
        }
        var p = await study.GetStudyProcess(db, cancel);

        using var transaction = await db.BeginTransactionAsync(cancel);

        await p.SetCancelAsync(db, cancel);
        await transaction.CommitAsync(cancel);
        return Ok();
    }

    public record StudyEndResult
    {
        public bool IsDeleted { get; init; }
    }

    [ActivationAuthorization]
    [HttpPut("{id}/end")]
    public async Task<StudyEndResult?> EndStudy([FromRoute] Guid id, CancellationToken cancel)
    {
        logger.LogInformation("Start EndStudy {Id}", id);
        // stop study scan
        var scanQuery = from st in db.Study.Studies
                        join stProtols in db.Protocol.StudyProtocols on st.Id equals stProtols.StudyId
                        join protocolScan in db.Scan.ProtocolScans on stProtols.ProtocolId equals protocolScan.ProtocolId
                        where st.Id == id
                        select protocolScan.ScanId;
        var scanIds = await scanQuery.ToArrayAsync(cancel);
        foreach (var scanId in scanIds)
        {
            await scanControlService.StopCurrentScan(scanId);
        }

        var study = await db.Study.Studies.FindAsync(id, cancel);
        if (study == null)
        {
            Response.StatusCode = 404;
            return null;
        }

        // delete study if no scan is done
        var q = from studyProtocol in db.Protocol.StudyProtocols
                join protocolScan in db.Scan.ProtocolScans on studyProtocol.ProtocolId equals protocolScan.ProtocolId
                join scanResult in db.Scan.ScanResults on protocolScan.ScanId equals scanResult.Id
                where studyProtocol.StudyId == id
                select new { scanResult };
        var scanResults = await q.ToArrayAsync(cancel);
        if (scanResults.Length == 0)
        {
            logger.LogInformation("Begin Delete Study {Id} due to no scan-results found", id);
            await using var trans = await db.BeginTransactionAsync(cancel);
            try
            {
                await study.FullDeleteDbAsync(db, cancel);
                await trans.CommitAsync(cancel);
                logger.LogInformation("Delete Study {Id} done", id);
                return new StudyEndResult
                {
                    IsDeleted = true
                };
            }
            catch (Exception)
            {
                logger.LogError("Delete Study {Id} failed", id);
                await trans.RollbackAsync(cancel);
                throw;
            }
        }

        var p = await study.GetStudyProcess(db, cancel);

        await using var transaction = await db.BeginTransactionAsync(cancel);

        await p.SetFinishedAsync(db, cancel);

        await transaction.CommitAsync(cancel);
        return new StudyEndResult
        {
            IsDeleted = false
        };
    }

    [ActivationAuthorization]

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteStudy([FromRoute] Guid id, CancellationToken cancel)
    {
        logger.LogInformation("Start DeleteStudy {Id}", id);
        // stop study scan
        var scanQuery = from st in db.Study.Studies
                        join stProtols in db.Protocol.StudyProtocols on st.Id equals stProtols.StudyId
                        join protocolScan in db.Scan.ProtocolScans on stProtols.ProtocolId equals protocolScan.ProtocolId
                        where st.Id == id
                        select protocolScan.ScanId;
        var scanIds = await scanQuery.ToArrayAsync(cancel);
        foreach (var scanId in scanIds)
        {
            await scanControlService.StopCurrentScan(scanId);
        }

        var study = await db.Study.Studies.FindAsync(id, cancel);

        if (study == null)
        {
            logger.LogInformation("Study {Id} not found", id);
            return NotFound();
        }

        using var transaction = await db.BeginTransactionAsync(cancel);

        await study.FullDeleteDbAsync(db, cancel);
        logger.LogInformation("Delete Study {Id} done", id);

        await transaction.CommitAsync(cancel);
        return Ok();
    }




    [HttpPost("export/data")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ExportStudyFilter[]))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> GetExportStudyDataByTimeRange([FromBody] TimeRangeFilter timeRange, CancellationToken cancel)
    {
        try
        {
            if (timeRange.Start > timeRange.End)
            {
                return BadRequest("开始时间不能大于结束时间");
            }

            var exportData = await db.Study.Studies
                .GetExportStudyDataByTimeRange(db, timeRange.Start, timeRange.End)
                .ToArrayAsync(cancel);

            return Ok(exportData);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error getting export study data by time range");
            return BadRequest("获取导出数据时发生错误");
        }
    }
    

    [HttpPost("export/excel")]
    public async Task<IActionResult> ExportStudyAsExcel([FromBody] TimeRangeFilter timeRange, CancellationToken cancel)
    {
        try
        {
            var chinaZone = TimeZoneInfo.FindSystemTimeZoneById("China Standard Time");
               
            if (timeRange.Start > timeRange.End)
            {
                return BadRequest("开始时间不能大于结束时间");
            }

            var exportData = await db.Study.Studies
                .GetExportStudyDataByTimeRange(db, timeRange.Start, timeRange.End)
                // .GetExportStudyDataByTimeRange(db, utcStart, utcEnd)
                .Where(x => x != null)
                .ToListAsync(cancel);

            using var workbook = new ClosedXML.Excel.XLWorkbook();
            var worksheet = workbook.Worksheets.Add("导出数据");

            // 表头
            worksheet.Cell(1, 2).Value = "医院";
            worksheet.Cell(1, 1).Value = "患者ID";
            worksheet.Cell(1, 3).Value = "登记时间";
            worksheet.Cell(1, 4).Value = "姓名";
            worksheet.Cell(1, 5).Value = "出生日期";
            worksheet.Cell(1, 6).Value = "身高";
            
            worksheet.Cell(1, 7).Value = "体重";
            worksheet.Cell(1, 8).Value = "性别";
            worksheet.Cell(1, 9).Value = "族裔";
            worksheet.Cell(1, 10).Value = "风险因素";
            worksheet.Cell(1, 11).Value = "检查部位";
            worksheet.Cell(1, 12).Value = "检查时间";
            worksheet.Cell(1, 13).Value = "桡骨33%骨密度值";
            worksheet.Cell(1, 14).Value = "T值";
            worksheet.Cell(1, 15).Value = "Z值";
            worksheet.Cell(1, 16).Value = "十年髋关节骨折概率";
            worksheet.Cell(1, 17).Value = "十年原发性骨质疏松概率";
            

            // 填充数据
            for (int i = 0; i < exportData.Count; i++)
            {
                var item = exportData[i];
                worksheet.Cell(i + 2, 2).Value = item.HospitalName??"";
                worksheet.Cell(i + 2, 1).Value = item.PatientId?.ToString();
                worksheet.Cell(i + 2, 3).Value = item.RegistrationTime?.ToString("yyyy-MM-dd HH:mm");
                worksheet.Cell(i + 2, 4).Value = item.PatientName;
                worksheet.Cell(i + 2, 5).Value = item.Birthday?.ToString("yyyy-MM-dd");
                worksheet.Cell(i + 2, 6).Value = item.PatientHeight;
                worksheet.Cell(i + 2, 7).Value = item.PatientWeight;
                worksheet.Cell(i + 2, 8).Value = item.PatientSex;
                worksheet.Cell(i + 2, 9).Value = item.Race;

                worksheet.Cell(i + 2, 10).Value = item.RiskFactor;

                worksheet.Cell(i + 2, 11).Value = item.ExaminationPart;
                worksheet.Cell(i + 2, 12).Value = item.ExaminationTime?.ToString("yyyy-MM-dd HH:mm");

                worksheet.Cell(i + 2, 13).Value = item.Radius33BoneDensity;
                worksheet.Cell(i + 2, 14).Value = item.TValue;
                worksheet.Cell(i + 2, 15).Value = item.ZValue;
                 // 第16\17列：十年髋关节骨折概率（保留一位小数+百分号）
                if (item.HipFracture.HasValue)
                {

                    double percentValue = Math.Round(item.HipFracture.Value, 1);
                    worksheet.Cell(i + 2, 16).Value = percentValue;
                    worksheet.Cell(i + 2, 16).Style.NumberFormat.Format = "0.0\"%\"";
                }
                else
                {
                    worksheet.Cell(i + 2, 16).Value = "";
                }

                if (item.MajorOsteoporotic.HasValue)
                {
                    
                    double percentValue = Math.Round(item.MajorOsteoporotic.Value, 1);
                    worksheet.Cell(i + 2, 17).Value = percentValue;
                    worksheet.Cell(i + 2, 17).Style.NumberFormat.Format = "0.0\"%\"";
                }
                else
                {
                    worksheet.Cell(i + 2, 17).Value = "";
                }

               
            }

            // 导出到内存流
            using var stream = new MemoryStream();
            workbook.SaveAs(stream);
            stream.Seek(0, SeekOrigin.Begin);

            var fileName = $"StudyExport_{DateTime.Now:yyyyMMddHHmmss}.xlsx";
            return File(stream.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fileName);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "导出 Excel 失败");
            return BadRequest("导出失败：" + ex.Message);
        }
    }


    
    
}
