using BMD.Controllers.Operator;
using DataModel;
using HQLHttpLibrary;
using LinqToDB;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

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
            where op.UserId == user.Id
            join worker in _db.User.Workers on op.OperatorId equals worker.Id
            select worker.ToHttpWorker();

        var result = await opList.ToArrayAsync(cancellation);
        return Ok(result);
    }

    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpWorker))]
    public async Task<IActionResult> GetUserOperator([FromRoute] Guid id, CancellationToken cancellation)
    {
        var user = (await _userManager.GetUserAsync(User)) ?? throw new Exception("_userManager.GetUserAsync is null");

        var opList =
            from op in _db.User.Operators
            where op.UserId == user.Id
            where op.OperatorId == id
            join worker in _db.User.Workers on op.OperatorId equals worker.Id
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
        var user = (await _userManager.GetUserAsync(User)) ?? throw new Exception("_userManager.GetUserAsync is null");

        if(await user.CheckOperatorExistByWorkId(worker.WorkId,_db,cancellation)) 
        {
            return BadRequest("operator exist");
        }

        using var transaction = await _db.BeginTransactionAsync(cancellation);

        await user.AddOperator(worker.ToWorker(), _db, cancellation);
        await transaction.CommitAsync(cancellation);
        return Ok();
    }
}

