using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Reflection;
using System.Text;
using System.Threading.Tasks;

namespace DataModel.Types
{
    public static class Common
    {
        /// <summary>
        /// Gets human-readable version of enum.
        /// </summary>
        /// <returns>effective DisplayAttribute.Name of given enum.</returns>
        public static string GetEnumDisplayName<T>(this T enumValue) where T : IComparable, IFormattable, IConvertible // C# 7.3+: where T : struct, Enum
        {
            if (!typeof(T).IsEnum) // Not needed in C# 7.3+ with above updated constraint
                throw new ArgumentException("Argument must be of type Enum");

            var enumStr = enumValue.ToString() ?? throw new Exception("GetDisplayName enumValue.ToString() is null");

            DisplayAttribute? displayAttribute = 
                enumValue.GetType()?
                    .GetMember(enumStr)?
                    .First()?
                    .GetCustomAttribute<DisplayAttribute>();

            string? displayName = displayAttribute?.GetName();

            return displayName ?? enumStr;
        }
    }
}
