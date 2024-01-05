namespace BMD.QualityAssurance.QaType;

public record CalibrationQaProgress: IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind => QaKindTypes.Calibration.ToString();
    public int HighBmdProgress { get; init; }
    public int MidBmdProgress { get; init; }
    public int LowBmdProgress { get; init; }
    public int TsuMusProgress { get; init; }  // 组织肌肉比
    public int TsuProgress { get; init; }  // 组织
    public int TsuFatProgress { get; init; }  // 组织脂肪比
    public int TrendProgress { get; init; } // 趋势分析
}

public class CalibrationQualityAssurance: IQaOperation
{
    public async IAsyncEnumerable<IQaProgress> DoQa(Guid QaId)
    {
        await Task.Delay(TimeSpan.FromSeconds(1));
        yield return new CalibrationQaProgress
        {
            QaId = QaId,
            HighBmdProgress = 100,
            MidBmdProgress = 100,
            LowBmdProgress = 100,
            TsuMusProgress = 100,
            TsuProgress = 100,
            TsuFatProgress = 100,
            TrendProgress = 100
        };
    }

    public async Task StopQa(Guid qaId)
    {
        throw new NotImplementedException();
    }
}