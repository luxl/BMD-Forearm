using BMD.Controllers.Protocol;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace BMD.Tests
{
    public static class Tool
    {
        public static T AssertOkResultAndGetReturn<T> (this IActionResult actionResult) 
        {
            Assert.IsType<OkObjectResult>(actionResult);
            var okResult = (OkObjectResult)actionResult;
            Assert.NotNull(okResult.Value);
            Assert.IsType<T>(okResult.Value);
            return (T)okResult.Value;
        }
    }
}
