using BMD.Activation;
using BMD.Controllers.Operator;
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
public class OperatorController(BmdDb db, UserManager<UserSchema.IdentityUser> userManager) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpWorker[]))]
    public async Task<IActionResult> GetUserActiveOperators(CancellationToken cancellation)
    {
        var user = await userManager.GetUserAsync(User);

        if (user is null)
        {
            return Unauthorized();
        }

        var opList =
            from op in db.User.Operators
                //where op.UserId == user.Id
            join worker in db.User.Workers on op.OperatorId equals worker.Id
            where worker.ActiveState == true
            where worker.IsDeleted == false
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
            from op in db.User.Operators
                //where op.UserId == user.Id
            join worker in db.User.Workers on op.OperatorId equals worker.Id
            where worker.IsDeleted == false
            select worker.ToHttpWorker();

        using StreamReader reader = new(Request.Body, Encoding.UTF8);
        var listToFilter = await opList.ToArrayAsync(token: cancel);
        return await ControllerTool.FilterMethod(reader, listToFilter.AsQueryable(), fl => fl.OrderByDescending(f => f.WorkId), cancel);
    }

    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpWorker))]
    public async Task<IActionResult> GetUserOperator([FromRoute] Guid id, CancellationToken cancellation)
    {
        var user = await userManager.GetUserAsync(User);

        if (user is null)
        {
            return Unauthorized();
        }

        var opList =
            from op in db.User.Operators
            join worker in db.User.Workers on op.OperatorId equals worker.Id
            where op.OperatorId == id
            select worker.ToHttpWorker();

        var result = await opList.SingleOrDefaultAsync(cancellation);

        if (result == null)
        {
            return NotFound();
        }

        return Ok(result);
    }

    [ActivationAuthorization]
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> AddOperator([FromBody] HttpWorker worker, CancellationToken cancellation)
    {
        var opList =
            from _operator in db.User.Operators
            join _worker in db.User.Workers on _operator.OperatorId equals _worker.Id
            select new { _operator.OperatorId, _worker };

        var checkExist = await opList.Where(op => op._worker.WorkId == worker.WorkId || op.OperatorId == worker.Id).ToArrayAsync(cancellation);
        var user = await userManager.GetUserAsync(User);

        if (user is null)
        {
            return Unauthorized();
        }

        using var transaction = await db.BeginTransactionAsync(cancellation);
        if (checkExist.Length != 0)
        {
            if (checkExist.Where(c => !c._worker.IsDeleted).Any())
            {
                return BadRequest("operator exist");
            }
            else
            {
                var op = checkExist.Where(op => op._worker.WorkId == worker.WorkId).Single();
                var updateWorker = worker with { Id = op._worker.Id };
                await user.AddOperator(worker.ToWorker(op._worker.RegisteredAt, false), db, cancellation);
            }
        }
        else
        {
            await user.AddOperator(worker.ToWorker(DateTimeOffset.Now, false), db, cancellation);
        }
        await transaction.CommitAsync(cancellation);
        return Ok();
    }

    [ActivationAuthorization]
    [HttpPut]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> UpdateOperator([FromBody] HttpWorker worker, CancellationToken cancellation)
    {
        var opList = await (
            from _operator in db.User.Operators
            join _worker in db.User.Workers on _operator.OperatorId equals _worker.Id
            where _worker.IsDeleted == false
            where _worker.WorkId == worker.WorkId
            where _operator.OperatorId == worker.Id
            select new { _operator.OperatorId, _worker.WorkId, _worker.RegisteredAt })
            .ToArrayAsync(cancellation);

        var checkExist = opList.Length != 0;

        if (!checkExist)
        {
            return NotFound();
        }

        var user = await userManager.GetUserAsync(User);

        if (user is null)
        {
            return Unauthorized();
        }
        using var transaction = await db.BeginTransactionAsync(cancellation);
        await user.UpdateOperator(worker.ToWorker(opList.Single().RegisteredAt, false), db, cancellation);
        await transaction.CommitAsync(cancellation);
        return Ok();
    }

    [ActivationAuthorization]
    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> DeleteOperator([FromRoute] Guid id, CancellationToken cancellation)
    {
        var user = await userManager.GetUserAsync(User);

        if (user is null)
        {
            return Unauthorized();
        }

        var opList = await (
            from _operator in db.User.Operators
            join _worker in db.User.Workers on _operator.OperatorId equals _worker.Id
            where _worker.IsDeleted == false
            where _worker.Id == id
            select _worker).ToArrayAsync(cancellation);

        var checkExist = opList.Length != 0;

        if (!checkExist)
        {
            return NotFound();
        }

        var worker = opList.Single();
        worker.IsDeleted = true;
        await worker.UpdateDbAsync(db, cancellation);

        return Ok();
    }
}
