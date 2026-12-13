# Regenerate the three original voice parts with the installed Mandarin
# Windows speech voices. The game itself plays pre-rendered local MP3s.
param([string]$OutputDirectory = "assets", [string[]]$Names = @())
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$SynthType=[Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType=WindowsRuntime]
$StreamType=[Windows.Media.SpeechSynthesis.SpeechSynthesisStream, Windows.Media.SpeechSynthesis, ContentType=WindowsRuntime]
$AsyncMethod=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq "AsTask" -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq "IAsyncOperation" + [char]96 + "1"
} | Select-Object -First 1
$Convert = $AsyncMethod.MakeGenericMethod($StreamType)
$Root = Split-Path -Parent $PSScriptRoot
[System.IO.Directory]::CreateDirectory((Join-Path $Root "checks")) | Out-Null
[System.IO.Directory]::CreateDirectory((Join-Path $Root $OutputDirectory)) | Out-Null
$Text = Get-Content -LiteralPath "$PSScriptRoot/voices.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$Synth=[Activator]::CreateInstance($SynthType)
try {
    ForEach ($Line in $Text.PSObject.Properties) {
        $key = $Line.Name
        if($Names.Count -and $key -notin $Names){continue}
        $VoiceName="Microsoft Yaoyao"
        if($key -in "first","power","phone","forget"){$VoiceName="Microsoft Huihui"}
        if($key -in "edit","roll","name"){$VoiceName="Microsoft Kangkang"}
        $Synth.Voice=($SynthType::AllVoices | Where-Object {$_.DisplayName -eq $VoiceName} | Select-Object -First 1)
        $Synth.Options.SpeakingRate = if ($VoiceName -eq "Microsoft Yaoyao") {0.91} else {1.0}
        $Synth.Options.AudioPitch = if ($VoiceName -eq "Microsoft Kangkang") {1.07} else {0.988}
        $Async=$Synth.SynthesizeTextToStreamAsync($Line.Value)
        $Task=$Convert.Invoke($null,@($Async))
        $Stream=$Task.GetAwaiter().GetResult()
        $Wave=Join-Path $Root ("checks/voice_" + $key + ".wav")
        $Mp3=Join-Path $Root ($OutputDirectory + "/" + $key + ".mp3")
        $InputStream=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($Stream)
        $FileStream=[System.IO.File]::Create($Wave)
        try {$InputStream.CopyTo($FileStream)} finally {$FileStream.Dispose();$InputStream.Dispose();$Stream.Dispose()}
        ffmpeg -y -loglevel error -i $Wave -af "highpass=f=209,lowpass=f=4280,acompressor=threshold=0.054:ratio=3:attack=9:release=127:makeup=2.18" -ar 24000 -ac 1 -b:a 64k $Mp3
        if ($LASTEXITCODE -ne 0) { throw "Audio encoding failed" }
        Remove-Item -LiteralPath $Wave
        Write-Output "$key   $VoiceName"
    }
} finally { $Synth.Dispose() }

