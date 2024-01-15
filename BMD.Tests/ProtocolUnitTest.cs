using BMD.Controllers.Protocol;
using DataModel;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Tests
{
    public class ProtocolUnitTest
    {
        private Guid ProtocolId;

        internal static async void AssertFindProtocolEqual(ProtocolSchema.Protocol protocol)
        {
            using var db = BMDConnection.DB();
            using var cancelSource = new CancellationTokenSource();
            var protocolService = new ProtocolController(db);
            var getProtocol = await protocolService.GetProtocol(protocol.Id, cancelSource.Token);

            Assert.IsType<OkObjectResult>(getProtocol);

            var okProtocol = (OkObjectResult)getProtocol;

            Assert.NotNull(okProtocol.Value);
            Assert.IsType<HttpHQLProtocol>(okProtocol.Value);

            var httpProtocol = (HttpHQLProtocol)okProtocol.Value;
            Assert.Equivalent(httpProtocol.ToProtocol(), protocol);
        }

        [Fact]
        public async void TestAddProtocol()
        {
            using var db = BMDConnection.DB();
            using var cancelSource = new CancellationTokenSource();
            var protocolService = new ProtocolController(db);
            var displayedTemplatesResult = await protocolService.GetDisplayableTemplates(cancelSource.Token);
            var displayedTemplates = displayedTemplatesResult.AssertOkResultAndGetReturn<HttpHQLProtocol[]>();
            var firstTemplate = displayedTemplates.First();
            var addProtocolResult = await protocolService.CopyProtocol(firstTemplate.Id, cancelSource.Token);

            var addedProtocol = addProtocolResult.AssertOkResultAndGetReturn<ProtocolSchema.Protocol>();

            ProtocolId = addedProtocol.Id;

            AssertFindProtocolEqual(addedProtocol);
        }
    }
}
