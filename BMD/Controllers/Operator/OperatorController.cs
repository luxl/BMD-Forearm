using BMD.Controllers.Operator;
using BMD.Controllers.Study;
using BMD.Controllers.Tool;
using Database.Tools;
using DataModel;
using HQLHttpLibrary;
using LinqToDB;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using System.Text;

namespace BMD.Controllers.User.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OperatorController : ControllerBase
{
    private readonly BmdDb _db;
    private readonly UserManager<UserSchema.IdentityUser> _userManager;
    public OperatorController(BmdDb db, UserManager<UserSchema.IdentityUser> userManager)
    {
        _db = db;
        _userManager = userManager;
    }



    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpWorker[]))]
    public async Task<IActionResult> GetUserOperators(CancellationToken cancellation)
    {
        var user = (await _userManager.GetUserAsync(User)) ?? throw new Exception("_userManager.GetUserAsync is null");

        var opList =
            from op in _db.User.Operators
            //where op.UserId == user.Id
            join worker in _db.User.Workers on op.OperatorId equals worker.Id
            select worker.ToHttpWorker();

        var result = await opList.ToArrayAsync(cancellation);
        return Ok(result);
    }

    [HttpPost("filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<HttpWorker[]>))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> Filter(CancellationToken cancel)
    { 
        var opList =
            from op in _db.User.Operators
                //where op.UserId == user.Id
            join worker in _db.User.Workers on op.OperatorId equals worker.Id
            select worker.ToHttpWorker();

        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var listToFilter = await opList.ToArrayAsync();
            return await ControllerTool.FilterMethod(reader, listToFilter.AsQueryable(), fl => fl.OrderByDescending(f => f.WorkId), cancel);
        }
    }

    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpWorker))]
    public async Task<IActionResult> GetUserOperator([FromRoute] Guid id, CancellationToken cancellation)
    {
        var user = (await _userManager.GetUserAsync(User)) ?? throw new Exception("_userManager.GetUserAsync is null");

        var opList =
            from op in _db.User.Operators
            join worker in _db.User.Workers on op.OperatorId equals worker.Id
            where op.OperatorId == id
            select worker.ToHttpWorker();

        var result = await opList.SingleOrDefaultAsync(cancellation);

        if (result == null)
        {
            return NotFound();
        }

        return Ok(result);
    }

    [HttpPost]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> AddOperator([FromBody] HttpWorker worker, CancellationToken cancellation)
    {
        var opList =
            from _operator in _db.User.Operators
            join _worker in _db.User.Workers on _operator.OperatorId equals _worker.Id
            select new { _operator.OperatorId, _worker.WorkId };

        var checkExist = await opList.Where(op => op.WorkId == worker.WorkId || op.OperatorId == worker.Id).AnyAsync(cancellation);

        if (checkExist)
        {
            return BadRequest("operator exist");

        }

        var user = (await _userManager.GetUserAsync(User)) ?? throw new Exception("_userManager.GetUserAsync is null");
        using var transaction = await _db.BeginTransactionAsync(cancellation);
        await user.AddOperator(worker.ToWorker(DateTimeOffset.Now), _db, cancellation);
        await transaction.CommitAsync(cancellation);
        return Ok();
    }

    [HttpPut]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> UpdateOperator([FromBody] HttpWorker worker, CancellationToken cancellation)
    {
        var opList =
            from _operator in _db.User.Operators
            join _worker in _db.User.Workers on _operator.OperatorId equals _worker.Id
            select new { _operator.OperatorId, _worker.WorkId, _worker.RegisteredAt };
        
        var targetOp = await opList.Where(op => op.WorkId == worker.WorkId || op.OperatorId == worker.Id).ToArrayAsync(cancellation);
        var checkExist = targetOp.Any();

        if (!checkExist)
        {
            return NotFound();
        }

        var user = (await _userManager.GetUserAsync(User)) ?? throw new Exception("_userManager.GetUserAsync is null");
        using var transaction = await _db.BeginTransactionAsync(cancellation);
        await user.UpdateOperator(worker.ToWorker(targetOp.Single().RegisteredAt), _db, cancellation);
        await transaction.CommitAsync(cancellation);
        return Ok();
    }
}
