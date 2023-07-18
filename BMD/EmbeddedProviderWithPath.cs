using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Primitives;

namespace BMD;

public class EmbeddedProviderWithPath: IFileProvider
{
    private readonly EmbeddedFileProvider _embeddedFileProvider;
    private readonly string _entry;
    
    public EmbeddedProviderWithPath(EmbeddedFileProvider embeddedFileProvider, string entry)
    {
        _embeddedFileProvider = embeddedFileProvider;
        _entry = entry;
    }

    public IDirectoryContents GetDirectoryContents(string subpath)
    {
        return _embeddedFileProvider.GetDirectoryContents(_entry + subpath);
    }

    public IFileInfo GetFileInfo(string subpath)
    {        
        return _embeddedFileProvider.GetFileInfo(_entry + subpath);
    }

    public IChangeToken Watch(string filter)
    {
        return _embeddedFileProvider.Watch(filter);
    }
}