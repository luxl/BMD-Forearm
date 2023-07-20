using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using System.Runtime.Serialization;

namespace DataModel.Types.Image
{
    public enum RoiType
    {
        Test
    }

    public enum DataType
    {
        [Display(Name = "<i2")]
        [EnumMember(Value = "<i2")]
        SmallEndianInt16,

        [Display(Name = "?")]
        [EnumMember(Value = "?")]
        Unknown
    }
}
