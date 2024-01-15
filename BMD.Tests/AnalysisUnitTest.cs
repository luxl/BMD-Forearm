using BMD.Controllers.Scan;
using DataModel.Types.Scan;
using DataModel;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using BMD.Analysis.Controllers;
using BMD.Controllers.Analyze;
using BMD.Controllers.Operator;
using LinqToDB;
using DataModel.Types.Analyze;
using HQLHttpLibrary;

namespace BMD.Tests
{
    public class AnalysisUnitTest
    {
        private Guid AnalysisId;

        internal static async Task<HttpWorker> GetOperatorAsync()
        {
            using var db = BMDConnection.DB();
            using var cancelSource = new CancellationTokenSource();

            var opList =
                from op in db.User.Operators
                        //where op.UserId == user.Id
                join worker in db.User.Workers on op.OperatorId equals worker.Id
                where worker.ActiveState == true
                where worker.IsDeleted == false
                select worker.ToHttpWorker();

            var oprator = await opList.FirstAsync(cancelSource.Token);
            return oprator;
        }

        internal static async void AssertFindAnalysisEqual(AnalysisSchema.Analysis analysis)
        {
            using var db = BMDConnection.DB();
            using var cancelSource = new CancellationTokenSource();
            var analyzeService = new AnalyzeController(db);
            var getAnalyze = await analyzeService.GetAnalyze(analysis.Id, cancelSource.Token);

            var httpAnalyze = getAnalyze.AssertOkResultAndGetReturn<HttpAnalyze>();

            Assert.Equivalent(httpAnalyze.ToAnalyze(),analysis);
        }

        [Fact]
        public async void TestAddAnalysis()
        {
            using var db = BMDConnection.DB();
            using var cancelSource = new CancellationTokenSource();
            var analyzeService = new AnalyzeController(db);
            AnalysisId = Guid.NewGuid();


            var analysis = new AnalysisSchema.Analysis
            {
                Id = AnalysisId,
                OperatorId = (await GetOperatorAsync()).Id,
                Type = AnalyzeType.Test.ToString()
            };
            var addAnalysisResult = await analyzeService.AddAnalyze(analysis, cancelSource.Token);
            Assert.IsType<OkObjectResult>(addAnalysisResult);
            AssertFindAnalysisEqual(analysis);
        }

        [Fact]
        public async void TestAddInvalidAnalysis()
        {
            using var db = BMDConnection.DB();
            using var cancelSource = new CancellationTokenSource();
            var analyzeService = new AnalyzeController(db);
            AnalysisId = Guid.NewGuid();

            var oprator = await GetOperatorAsync();
            var analysis = new AnalysisSchema.Analysis
            {
                Id = Guid.NewGuid(),
                OperatorId = oprator.Id,
                Type = "invalid type"
            };
            var addAnalysisResult = await analyzeService.AddAnalyze(analysis, cancelSource.Token);
            Assert.IsNotType<OkObjectResult>(addAnalysisResult);
            AssertFindAnalysisEqual(analysis);
        }
    }
}
