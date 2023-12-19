using BMD.DeviceControl;
using BMD.SignalRHub;
using System.Reactive;
using System.Reactive.Linq;
using System.Reactive.Subjects;

namespace BMD.Camera
{
    public class CameraService
    {
        private readonly string testFilePath = "C:\\Users\\abell\\Desktop\\Dev\\aspnetcore-signalr\\6.Recepies\\VideoStreaming\\wwwroot\\vid0.webm";
        private readonly IPushVideo _videoPusher;

        private readonly Subject<Unit> open = new ();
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
                                var data0 = await File.ReadAllBytesAsync(vid0Dir, c);

                                var vid1Dir = "C:\\Users\\abell\\Desktop\\Dev\\aspnetcore-signalr\\6.Recepies\\VideoStreaming\\wwwroot\\vid1.webm";
                                var data1 = await File.ReadAllBytesAsync(vid1Dir, c);

                                var vid2Dir = "C:\\Users\\abell\\Desktop\\Dev\\aspnetcore-signalr\\6.Recepies\\VideoStreaming\\wwwroot\\vid2.webm";
                                var data2 = await File.ReadAllBytesAsync(vid2Dir, c);

                                var data = data0.Concat(data1).Concat(data2).ToArray();

                                var splitN = 5;
                                var chunckSize = data.Length / splitN;

                                for (int i = 0; i < data.Length; i += chunckSize)
                                {
                                    var dataChunkBound = i + chunckSize >= data.Length
                                        ? data.Length
                                        : i + chunckSize;

                                    var time = DateTimeOffset.Now;

#if DEBUG
                                    Console.WriteLine($"{time} : {i} to {dataChunkBound}");
#endif
                                    var dataChunk = data[i..dataChunkBound];

                                    var vdata = new VideoData
                                    {
                                        Time = time,
                                        Data = dataChunk
                                    };
                                    await _videoPusher.PushVideoAsync(vdata, c);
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
