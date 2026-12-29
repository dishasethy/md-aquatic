Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null = [Windows.Media.Editing.MediaClip,Windows.Media.Editing,ContentType=WindowsRuntime]
$null = [Windows.Media.Editing.MediaComposition,Windows.Media.Editing,ContentType=WindowsRuntime]
$null = [Windows.Media.Editing.VideoFramePrecision,Windows.Media.Editing,ContentType=WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Wait-WinOperation($operation, [Type]$resultType) {
 $task = $asTask.MakeGenericMethod($resultType).Invoke($null, @($operation))
 $task.Wait()
 $task.Result
}
$file=Wait-WinOperation ([Windows.Storage.StorageFile]::GetFileFromPathAsync('C:\Users\disha\Videos\Screen Recordings\Screen Recording 2026-12-28 211806.mp4')) ([Windows.Storage.StorageFile])
$clip=Wait-WinOperation ([Windows.Media.Editing.MediaClip]::CreateFromFileAsync($file)) ([Windows.Media.Editing.MediaClip])
$composition=[Windows.Media.Editing.MediaComposition]::new()
$composition.Clips.Add($clip)
Write-Output "Duration $($composition.Duration.TotalSeconds)"
$null = [Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime]
foreach($fraction in @(0.05,0.2,0.35,0.5,0.65,0.8,0.95)) {
 $time=[TimeSpan]::FromSeconds($composition.Duration.TotalSeconds*$fraction)
 $operation=$composition.GetThumbnailAsync($time,960,540,[Windows.Media.Editing.VideoFramePrecision]::NearestFrame)
 $stream=Wait-WinOperation $operation ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
 $netStream=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
 $output=[System.IO.File]::Create((Join-Path (Resolve-Path work).Path "frame-$fraction.jpg"))
 $netStream.CopyTo($output)
 $output.Dispose()
 $netStream.Dispose()
}
