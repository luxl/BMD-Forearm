using System.Buffers.Binary;
using System.IO.Ports;

namespace BMD.Forearm.Led;

public class Usart(SerialPort serialPort)
{
    private readonly byte[] _readInfoCmd = [0x01, 0x03, 0, 0, 0, 0x04, 0x44, 0x09];
    private readonly byte[] _respBytes = new byte[13];
    private readonly byte[] _setLightLevelCmd = [0x01, 0x06, 0x00, 0x00, 0x00, 0x00, 0x89, 0xCA];
    
    public async Task<DeviceInfo?> ReadDeviceInfo(CancellationToken token)
    {
        if (!serialPort.IsOpen)
        {
            serialPort.Open();
            await Task.Delay(TimeSpan.FromMilliseconds(10), token);
        }
        Array.Clear(_respBytes);
        Console.Write("Send: ");
        PrintBytesHex(_readInfoCmd);
        serialPort.DiscardInBuffer();
        serialPort.Write(_readInfoCmd, 0, _readInfoCmd.Length);
        await Task.Delay(TimeSpan.FromMilliseconds(50));
        serialPort.Read(_respBytes, 0, _respBytes.Length);
        serialPort.Close();
        return ParseDeviceInfo();
    }

    public async Task SetLightLevel(ushort level, CancellationToken token)
    {
        if (level > 100)
        {
            throw new Exception("LED light max value is 100");
        }
        if (!serialPort.IsOpen)
        {
            serialPort.Open();
            await Task.Delay(TimeSpan.FromMilliseconds(10), token);
        }

        BinaryPrimitives.WriteUInt16BigEndian(_setLightLevelCmd.AsSpan(4, 2), level);
        var crc = ComputeCrc16(_setLightLevelCmd, (ushort)(_setLightLevelCmd.Length - 2));
        BinaryPrimitives.WriteUInt16BigEndian(_setLightLevelCmd.AsSpan(6, 2), crc);
        
        Console.Write("set light level send: ");
        PrintBytesHex(_setLightLevelCmd);
        serialPort.Write(_setLightLevelCmd, 0, _setLightLevelCmd.Length);
        serialPort.Close();
    }

    private DeviceInfo? ParseDeviceInfo()
    {
        Console.Write("Recv: ");
        PrintBytesHex(_respBytes);
        var crcOk = CheckCrc(_respBytes);
        if (!crcOk)
        {
            Console.WriteLine("crc failed");
            return null;
        }

        var lightLevel = BinaryPrimitives.ReadUInt16BigEndian(_respBytes.AsSpan(3, 2));
        var addr = BinaryPrimitives.ReadUInt16BigEndian(_respBytes.AsSpan(7, 2));
        var baudRate = BinaryPrimitives.ReadUInt16BigEndian(_respBytes.AsSpan(9, 2));

        return new DeviceInfo
        {
            LightLevel = lightLevel,
            DeviceAddr = addr,
            BaudRate = baudRate
        };
    }
    
    private static ushort ComputeCrc16(byte[] bytes,ushort len)
    {
        ushort crc = 0xFFFF;
        for (int i = 0; i < len; i++)
        {
            crc = (ushort)(crc ^ bytes[i]);
            for (int j = 0; j < 8; j++)
            {
                crc = (crc & 0x0001) != 0 ? (ushort)((crc >> 1) ^ 0xA001) : (ushort)(crc >> 1);
            }
        }

        return BinaryPrimitives.ReverseEndianness(crc);
    }
    
    private bool CheckCrc(byte[] datas)
    {
        var dataCrc = BinaryPrimitives.ReadUInt16BigEndian(datas.AsSpan(datas.Length - 2));
        var expectedCrc = ComputeCrc16(datas, (ushort)(datas.Length - 2));
        Console.WriteLine($"dataCrc: {dataCrc}, computedCrc: {expectedCrc}");
        return dataCrc == expectedCrc;
    }

    private static void PrintBytesHex(byte[] data)
    {
        Console.WriteLine(BitConverter.ToString(data));
    }
}