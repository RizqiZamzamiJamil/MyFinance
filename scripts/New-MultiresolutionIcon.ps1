# Script untuk membuat file ICO Windows berisi beberapa ukuran dari favicon PNG.
[CmdletBinding()]
param(
    [Parameter()]
    [string]$Source,

    [Parameter()]
    [string]$Destination
)

$ErrorActionPreference = 'Stop'

$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$projectPrefix = $projectRoot.TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar

# Jika path tidak diberikan, gunakan favicon frontend sebagai sumber ikon.
if ([string]::IsNullOrWhiteSpace($Source)) {
    $Source = Join-Path $projectRoot 'frontend\public\favicon.png'
}

if ([string]::IsNullOrWhiteSpace($Destination)) {
    $Destination = Join-Path $projectRoot 'src\RizamFinance.Desktop\Assets\RizamFinance.ico'
}

$sourcePath = (Resolve-Path -LiteralPath $Source).Path
$destinationPath = [System.IO.Path]::GetFullPath($Destination)

# Tolak lokasi output di luar proyek agar file lain tidak tertimpa.
if (-not $destinationPath.StartsWith($projectPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Tujuan ikon berada di luar project: $destinationPath"
}

Add-Type -AssemblyName System.Drawing

# Sediakan ukuran yang biasa dipakai Explorer, taskbar, title bar, dan shortcut.
$iconSizes = @(16, 20, 24, 32, 40, 48, 64, 128, 256)
$sourceImage = [System.Drawing.Image]::FromFile($sourcePath)

try {
    $frames = foreach ($iconSize in $iconSizes) {
        $bitmap = [System.Drawing.Bitmap]::new(
            $iconSize,
            $iconSize,
            [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
        )
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $memoryStream = [System.IO.MemoryStream]::new()

        try {
            $graphics.Clear([System.Drawing.Color]::Transparent)
            $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
            $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
            $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
            $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality

            # Sesuaikan gambar ke setiap ukuran tanpa memotong atau mengubah rasio logo.
            $scale = [Math]::Min($iconSize / $sourceImage.Width, $iconSize / $sourceImage.Height)
            $renderWidth = [Math]::Max(1, [int][Math]::Round($sourceImage.Width * $scale))
            $renderHeight = [Math]::Max(1, [int][Math]::Round($sourceImage.Height * $scale))
            $renderX = [int][Math]::Floor(($iconSize - $renderWidth) / 2)
            $renderY = [int][Math]::Floor(($iconSize - $renderHeight) / 2)

            $graphics.DrawImage(
                $sourceImage,
                [System.Drawing.Rectangle]::new($renderX, $renderY, $renderWidth, $renderHeight),
                0,
                0,
                $sourceImage.Width,
                $sourceImage.Height,
                [System.Drawing.GraphicsUnit]::Pixel
            )

            $bitmap.Save($memoryStream, [System.Drawing.Imaging.ImageFormat]::Png)

            [PSCustomObject]@{
                Size = $iconSize
                Bytes = $memoryStream.ToArray()
            }
        }
        finally {
            $memoryStream.Dispose()
            $graphics.Dispose()
            $bitmap.Dispose()
        }
    }
}
finally {
    $sourceImage.Dispose()
}

$destinationDirectory = Split-Path -Parent $destinationPath
New-Item -ItemType Directory -Path $destinationDirectory -Force | Out-Null

# Tulis daftar frame ICO terlebih dahulu, kemudian data PNG untuk setiap ukuran.
$fileStream = [System.IO.File]::Create($destinationPath)
$writer = [System.IO.BinaryWriter]::new($fileStream)

try {
    $writer.Write([uint16]0)
    $writer.Write([uint16]1)
    $writer.Write([uint16]$frames.Count)

    $imageOffset = 6 + (16 * $frames.Count)
    foreach ($frame in $frames) {
        $dimensionByte = if ($frame.Size -eq 256) { 0 } else { $frame.Size }
        $writer.Write([byte]$dimensionByte)
        $writer.Write([byte]$dimensionByte)
        $writer.Write([byte]0)
        $writer.Write([byte]0)
        $writer.Write([uint16]1)
        $writer.Write([uint16]32)
        $writer.Write([uint32]$frame.Bytes.Length)
        $writer.Write([uint32]$imageOffset)
        $imageOffset += $frame.Bytes.Length
    }

    foreach ($frame in $frames) {
        $writer.Write([byte[]]$frame.Bytes)
    }
}
finally {
    # Tutup BinaryWriter dan file output setelah seluruh frame selesai ditulis.
    $writer.Dispose()
    $fileStream.Dispose()
}

Write-Host "Ikon multiresolusi berhasil dibuat: $destinationPath"
