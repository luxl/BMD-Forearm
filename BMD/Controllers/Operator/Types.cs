using DataModel;

namespace BMD.Controllers.Operator
{
    public record HttpWorker
    {
        public required Guid Id { get; init; }

        public required string WorkId { get; init; }

        public required string Name { get; init; }
        public required bool ActiveState { get; init; }
        public required string Department { get; init; }
        public DateTimeOffset? RegisteredAt { get; init; }

        public string? Detail { get; init; }

    }

    public static class Types
    {
        public static HttpWorker ToHttpWorker(this UserSchema.Worker worker)
        => new HttpWorker
        {
            Id = worker.Id,
            WorkId = worker.WorkId,
            Name = worker.Name,
            ActiveState = worker.ActiveState,
            Department = worker.Department,
            RegisteredAt = worker.RegisteredAt,
            Detail = worker.Detail,
        };

        public static UserSchema.Worker ToWorker(this HttpWorker worker, DateTimeOffset registeredAt, bool isDeleted)
            => new UserSchema.Worker
            {
                Id = worker.Id,
                WorkId = worker.WorkId,
                Name = worker.Name,
                IsDeleted = isDeleted,
                ActiveState = worker.ActiveState,
                Department = worker.Department,
                RegisteredAt = registeredAt,
                Detail = worker.Detail,
            };

    }
}
