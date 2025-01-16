using System.Diagnostics;
using System.IO.Ports;

namespace BMD.Forearm.Tube
{
    public class TubePortControl : ITubePortControl<TubePayload>
    {
        private readonly SerialPort ComDevice;
        private const int _BaudRate = 115200;
        private const int _DataBits = 8;
        private const StopBits _StopBits = StopBits.One;
        private const Parity _Parity = Parity.None;

        public TubePortControl(IConfiguration config)
        {
            var portName = config.GetRequiredSection("BmdTubePort").GetValue<string>("Name") ?? throw new ArgumentException("BmdTubePort Name Config is Empty", "portName");
            Console.WriteLine($"portName is {portName}");

            ComDevice = new SerialPort
            {
                PortName = portName,
                BaudRate = _BaudRate,
                DataBits = _DataBits,
                StopBits = _StopBits,
                Parity = _Parity
            };
        }

        public static void AutoGetTubePort()
        {
            /*            using var searcher = new ManagementObjectSearcher("SELECT * FROM Win32_PnPEntity WHERE Caption like '%(COM%'");
                        var portnames = SerialPort.GetPortNames();
                        var ports = searcher.Get().Cast<ManagementBaseObject>().ToList().Select(p => p["Caption"].ToString());

                        var portList = portnames.Select(n => n + " - " + ports.FirstOrDefault(s => s.Contains(n))).ToList();

                        foreach (string s in portList)
                        {
                            Console.WriteLine(s);
                        }*/
        }

        public void OpenPort()
        {
            if (!ComDevice.IsOpen)
            {
                ComDevice.Open();
            }
        }

        public void SendData(byte[] data)
        {
            if (!ComDevice.IsOpen)
            {
                throw new Exception("ComDevice not open!");
            }

            ComDevice.Write(data, 0, data.Length);
            Debug.WriteLine("port send data " + data);
        }

        public void Start(TubePayload payload)
        {
            var commandBytes = TubeProtocol.StartCommand(payload);
            SendData(commandBytes);
        }

        public void Stop()
        {
            if (!ComDevice.IsOpen) return;
            var commandBytes = TubeProtocol.EndCommand();
            SendData(commandBytes);
        }

        public void ClosePort()
        {
            if (ComDevice.IsOpen)
            {
                ComDevice.Close();
            }
        }
    }
}
