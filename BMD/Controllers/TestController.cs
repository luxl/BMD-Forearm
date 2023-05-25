using Microsoft.AspNetCore.Mvc;

namespace BMD.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TestController
{
    [HttpGet("get-count")]
    public async Task<int> Test()
    {
        return 0;
    }
}