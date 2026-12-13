# Windows release packer. Run npm run verify first. Only the ship list below
# is included, without node_modules, local browser builds or runtime saves.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = Split-Path -Parent $PSScriptRoot
$readme = Join-Path $root 'README.md'
if (-not (Test-Path -LiteralPath $readme -PathType Leaf)) {
    $readme = Join-Path (Split-Path -Parent $root) 'README.md'
}
$files = [ordered]@{
    'index.html' = Join-Path $root 'index.html'
    'README.md' = $readme
}
foreach ($name in 'package.json', 'package-lock.json', '.gitignore') {
    $files["source/$name"] = Join-Path $root $name
}
foreach ($folder in 'assets', 'src', 'tests', 'tools') {
    foreach ($file in (Get-ChildItem -LiteralPath (Join-Path $root $folder) -File | Sort-Object Name)) {
        $files["source/$folder/$($file.Name)"] = $file.FullName
    }
}
$path = Join-Path $root 'The-Last-Bell.zip'
$stream = [System.IO.MemoryStream]::new()
$zip = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Create, $true)
try {
    foreach ($entry in $files.GetEnumerator()) {
        $item = $zip.CreateEntry($entry.Key, [System.IO.Compression.CompressionLevel]::Optimal)
        # Use the story date, so matching builds also yield matching archives.
        $item.LastWriteTime = [DateTimeOffset]::new(2003, 8, 29, 23, 47, 0, [TimeSpan]::FromHours(8))
        $target = $item.Open()
        try {
            $source = [System.IO.File]::OpenRead($entry.Value)
            try { $source.CopyTo($target) } finally { $source.Dispose() }
        } finally { $target.Dispose() }
    }
} finally { $zip.Dispose() }
try {
    $stream.Position = 0
    $test = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Read, $true)
    try {
        if ($test.Entries.Count -ne $files.Count) { throw 'Archive file count mismatch' }
        foreach ($item in $test.Entries) {
            $inputStream = $item.Open()
            try {
                $original = Get-FileHash -LiteralPath $files[$item.FullName] -Algorithm SHA256
                $packed = Get-FileHash -InputStream $inputStream -Algorithm SHA256
                if ($original.Hash -ne $packed.Hash) { throw "Mismatch in $($item.FullName)" }
            } finally { $inputStream.Dispose() }
        }
    } finally { $test.Dispose() }
    [System.IO.File]::WriteAllBytes($path, $stream.ToArray())
    Write-Output "$path   $($files.Count) files verified   $($stream.Length) bytes"
} finally { $stream.Dispose() }

