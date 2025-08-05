using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using AForge.Video.DirectShow;

namespace BMDDevice.Service.CameraControl;

public class AdvancedVideoCaptureDevice(string deviceMoniker): VideoCaptureDevice(deviceMoniker)
{
    private readonly object _sync = new();
    
    public bool SetCameraProcAmp(VideoProcAmpProperty property, int value, VideoProcAmpFlags controlFlags)
    {
        bool ret = true;

        // check if source was set
        if ((Source == null) || (string.IsNullOrEmpty(Source)))
        {
            throw new ArgumentException("Video source is not specified.");
        }

        lock (_sync)
        {
            object tempSourceObject = null;

            // create source device's object
            try
            {
                tempSourceObject = FilterInfo.CreateFilter(Source);
            }
            catch
            {
                throw new ApplicationException("Failed creating device object for moniker.");
            }

            if (!(tempSourceObject is IAMCameraControl))
            {
                throw new NotSupportedException("The video source does not support camera control.");
            }

            IAMVideoProcAmp videoProcAmp = (IAMVideoProcAmp)tempSourceObject;
            int hr = videoProcAmp.Set(property, value, controlFlags);

            ret = (hr >= 0);

            Marshal.ReleaseComObject(tempSourceObject);
        }

        return ret;
    }
    
    public bool GetPropertyRangeAmp(VideoProcAmpProperty property, out int minValue, out int maxValue, out int stepSize, 
        out int defaultValue, out VideoProcAmpFlags controlFlags)
    {
        bool cameraPropertyRange = true;
        if (Source == null || string.IsNullOrEmpty(Source))
            throw new ArgumentException("Video source is not specified.");
        lock (_sync)
        {
            object filter;
            try
            {
                filter = FilterInfo.CreateFilter(Source);
            }
            catch
            {
                throw new ApplicationException("Failed creating device object for moniker.");
            }
            if (!(filter is IAMCameraControl))
                throw new NotSupportedException("The video source does not support camera control.");
            cameraPropertyRange = ((IAMVideoProcAmp) filter).GetRange(property, out minValue, out maxValue, out stepSize, out defaultValue, out controlFlags) >= 0;
            Marshal.ReleaseComObject(filter);
        }
        return cameraPropertyRange;
    }

    public bool GetCameraProcAmp(VideoProcAmpProperty property, out int value, out VideoProcAmpFlags controlFlags)
    {
        bool cameraProperty = true;
        
        // check if source was set
        if ((Source == null) || (string.IsNullOrEmpty(Source)))
        {
            throw new ArgumentException("Video source is not specified.");
        }

        lock (_sync)
        {
            object filter;
            try
            {
                filter = FilterInfo.CreateFilter(Source);
            }
            catch (Exception e)
            {
                throw new ApplicationException("Failed creating device object for moniker.");
            }
            
            if (!(filter is IAMCameraControl))
            {
                throw new NotSupportedException("The video source does not support camera control.");
            }
            
            cameraProperty = ((IAMVideoProcAmp) filter).Get(property, out value, out controlFlags) >= 0;
            Marshal.ReleaseComObject(filter);
        }

        return cameraProperty;
    }
}

public enum VideoProcAmpProperty
{
    /// <summary>
    /// 亮度
    /// </summary>
    Brightness,
    /// <summary>
    /// 对比度
    /// </summary>
    Contrast,
    /// <summary>
    /// 色相
    /// </summary>
    Hue,
    /// <summary>
    /// 饱和度
    /// </summary>
    Saturation,
    /// <summary>
    /// 清晰度
    /// </summary>
    Sharpness,
    /// <summary>
    /// 伽马
    /// </summary>
    Gamma,
    /// <summary>
    /// 白平衡
    /// </summary>
    WhiteBalance,
    /// <summary>
    /// 逆光对比
    /// </summary>
    BacklightCompensation,
    /// <summary>
    /// 增益
    /// </summary>
    Gain,
    /// <summary>
    /// 缩放
    /// </summary>
    Zoom,
    /// <summary>
    /// 焦点
    /// </summary>
    Focus
}

[ComImport, System.Security.SuppressUnmanagedCodeSecurity,
 Guid("C6E13360-30AC-11d0-A18C-00A0C9118956"),
 InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAMVideoProcAmp
{
    [PreserveSig]
    int GetRange(
        [In] VideoProcAmpProperty Property,
        [Out] out int pMin,
        [Out] out int pMax,
        [Out] out int pSteppingDelta,
        [Out] out int pDefault,
        [Out] out VideoProcAmpFlags pCapsFlags
    );

    [PreserveSig]
    int Set(
        [In] VideoProcAmpProperty Property,
        [In] int lValue,
        [In] VideoProcAmpFlags Flags
    );

    [PreserveSig]
    int Get(
        [In] VideoProcAmpProperty Property,
        [Out] out int lValue,
        [Out] out VideoProcAmpFlags Flags
    );
}

/// <summary>
/// From VideoProcAmpFlags
/// </summary>
[Flags]
public enum VideoProcAmpFlags
{
    /// <summary>
    /// 默认
    /// </summary>
    None = 0,
    /// <summary>
    /// 自动
    /// </summary>
    Auto = 0x0001,
    /// <summary>
    /// 手动
    /// </summary>
    Manual = 0x0002
}

[Guid("C6E13370-30AC-11d0-A18C-00A0C9118956")]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
[ComImport]
interface IAMCameraControl
{
    [MethodImpl(MethodImplOptions.PreserveSig)]
    int GetRange(
        [In] VideoProcAmpProperty Property,
        out int pMin,
        out int pMax,
        out int pSteppingDelta,
        out int pDefault,
        out CameraControlFlags pCapsFlags);

    [MethodImpl(MethodImplOptions.PreserveSig)]
    int Set([In] VideoProcAmpProperty Property, [In] int lValue, [In] CameraControlFlags Flags);

    [MethodImpl(MethodImplOptions.PreserveSig)]
    int Get([In] VideoProcAmpProperty Property, out int lValue, out CameraControlFlags Flags);
}