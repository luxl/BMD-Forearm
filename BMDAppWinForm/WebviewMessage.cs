using Microsoft.Web.WebView2.WinForms;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace BMDAppWinForm
{
    public static class WebviewMessageExtensions
    {
        public static void PostJsonMessage<T>(this WebView2 sender, T message)
        {
            var msg = JsonSerializer.Serialize(message);
            sender.CoreWebView2.PostWebMessageAsJson(msg);
        }

        public static void SendErrorResult(this WebView2 sender, string message)
        {
            sender.PostJsonMessage(new ResultPickerMessage
            {
                Tag = ResultTag.Error,
                Result = message
            });
        }
    }

    public record WebviewMessage
    {
        //   public string Subject { get; set; }
    }

    public enum ResultTag
    {
        Ok,
        Error
    }

    public record ResultPickerMessage : WebviewMessage
    {
        [JsonConverter(typeof(JsonStringEnumConverter))]
        public ResultTag Tag { get; set; }
        public string Result { get; set; }
    }

}
