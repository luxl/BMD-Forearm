using DataModel;

namespace BMD.Forearm.QA
{
    public enum QaMessageEnum
    {
        Ok,
        Error
    }

    [SignalRHub.SignalRSubject("forearm.qa")]
    public record QaMessage (QaMessageEnum Kind);

    public record QaOkMessage() : QaMessage(QaMessageEnum.Ok)
    {
        public required string Result {  get; init; }
    }

    public record QaErrorMessage() : QaMessage(QaMessageEnum.Error)
    {
        public required string Message { get; init; }
    }

}
