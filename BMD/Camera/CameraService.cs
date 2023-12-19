using BMD.DeviceControl;
using BMD.SignalRHub;
using System.Reactive;
using System.Reactive.Linq;
using System.Reactive.Subjects;
using static LinqToDB.Common.Configuration;

namespace BMD.Camera
{
    public class CameraService
    {
        private readonly string testFilePath = "C:\\juice\\project-map\\BMD\\vid0.webm";
        private readonly IPushVideo _videoPusher;

        private readonly Subject<Unit> open = new();
        private readonly Subject<Unit> close = new();

        public CameraService(IPushVideo videoPusher)
        {
            _videoPusher = videoPusher;

            CameraOb().Subscribe();
        }

        private IObservable<Unit> CameraOb()
        {
            return
                open
                    .ExhaustMap(_ =>
                        Observable.FromAsync(async c =>
                        {
                            while (true)
                            {
                                var vid0Dir = "C:\\Users\\abell\\Desktop\\Dev\\aspnetcore-signalr\\6.Recepies\\VideoStreaming\\wwwroot\\vid0.webm";
                                var data = await File.ReadAllBytesAsync(vid0Dir, c);

                                //var base64Data = Convert.ToBase64String(data);

                                Console.WriteLine($"total : {data.Length}");

                                var splitN = 1;
                                var chunckSize = data.Length / splitN;
                                var index = 0;
                                Console.WriteLine($"chunckSize : {chunckSize}");

                                for (int i = 0; i < data.Length; i += chunckSize)
                                {

                                    var dataChunkBound = i + chunckSize >= data.Length
                                        ? data.Length
                                        : i + chunckSize;

                                    Console.WriteLine($"{i} to {dataChunkBound}");


                                    var dataChunk = data[i..dataChunkBound];

                                    var vdata = new VideoData
                                    {
                                        Time = DateTimeOffset.Now,
                                        Data = data
                                    };

                                    await _videoPusher.PushVideoAsync(vdata);

                                    index++;

                                    Thread.Sleep(TimeSpan.FromSeconds(4));
                                }


                                Thread.Sleep(TimeSpan.FromSeconds(5));
                            }

                        })
                        .Merge(close.SelectMany(_ => Observable.Throw<Unit>(new Exception("camera close"))))
                        .Catch(Observable.Empty<Unit>())
                    );
        }

        public void OpenCamera()
        {
            open.OnNext(Unit.Default);
        }

        public void CloseCamera()
        {
            close.OnNext(Unit.Default);
        }
    }
}
