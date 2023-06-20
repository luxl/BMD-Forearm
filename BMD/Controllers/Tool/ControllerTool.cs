using Database.Tools;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;

namespace BMD.Controllers.Tool
{
    public static class ControllerTool
    {
        public static async Task<IActionResult> FilterMethod<T>(StreamReader reader, IQueryable<T> listToFilter, Func<IQueryable<T>, IOrderedQueryable<T>>? defaultOrder, CancellationToken cancel = default)
        {
            var filter = await reader.ReadToEndAsync(cancel);
            var postDbFilter = JsonConvert.DeserializeObject<PostDbFilter>(filter) ?? throw new BadHttpRequestException("invalid filter");

            if (postDbFilter.Page != null && (postDbFilter.Page.PageSize <= 0 || postDbFilter.Page.PageIndex <= 0))
            {
                return new BadRequestObjectResult("PageSize or PageIndex cannot be negative");
            }

            var resFilter = await DbFilter.ApplyFilter(listToFilter, postDbFilter, defaultOrder);

            return new OkObjectResult(resFilter);

        }
    }
}
