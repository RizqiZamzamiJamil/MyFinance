# Script utama untuk membangun React + .NET lalu membuat installer EXE Windows.
[CmdletBinding()]
param(
    # Nomor versi yang ditulis ke aplikasi dan installer, misalnya 1.1.0.
    [Parameter()]
    [ValidatePattern('^\d+\.\d+\.\d+([-.][0-9A-Za-z.-]+)?$')]
    [string]$Version = '1.1.0',

    # Arsitektur Windows tujuan; proyek ini saat ini menyediakan installer win-x64.
    [Parameter()]
    [ValidateSet('win-x64')]
    [string]$Runtime = 'win-x64'
)

$ErrorActionPreference = 'Stop'

$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$projectPrefix = $projectRoot.TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
$desktopProject = Join-Path $projectRoot 'src\RizamFinance.Desktop\RizamFinance.Desktop.csproj'
$frontendDirectory = Join-Path $projectRoot 'frontend'
$installerIcon = Join-Path $projectRoot 'src\RizamFinance.Desktop\Assets\RizamFinance.ico'
$packagingDirectory = Join-Path $projectRoot 'packaging'
$versionArtifacts = [System.IO.Path]::GetFullPath((Join-Path $projectRoot "artifacts\$Version"))
$installerDirectory = Join-Path $versionArtifacts 'installer'
# Folder kerja sementara untuk hasil publish dan file Velopack sebelum installer final disalin.
$stagingDirectory = [System.IO.Path]::Combine(
    [System.IO.Path]::GetTempPath(),
    "RizamFinance-package-$Version-$([System.Guid]::NewGuid().ToString('N'))"
)
$publishDirectory = Join-Path $stagingDirectory 'publish'
$stagingInstallerDirectory = Join-Path $stagingDirectory 'installer'

# Pastikan path artefak berada di dalam proyek sebelum folder lama dihapus.
function Assert-SafeProjectPath {
    param([Parameter(Mandatory)][string]$Path)

    $resolvedPath = [System.IO.Path]::GetFullPath($Path)
    if (-not $resolvedPath.StartsWith($projectPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Path packaging berada di luar project: $resolvedPath"
    }

    return $resolvedPath
}

# Pastikan folder staging benar-benar folder temporary yang dibuat oleh script ini.
function Assert-SafeStagingPath {
    param([Parameter(Mandatory)][string]$Path)

    $resolvedPath = [System.IO.Path]::GetFullPath($Path)
    $temporaryPrefix = [System.IO.Path]::GetFullPath([System.IO.Path]::GetTempPath()).TrimEnd(
        [System.IO.Path]::DirectorySeparatorChar
    ) + [System.IO.Path]::DirectorySeparatorChar

    if (-not $resolvedPath.StartsWith($temporaryPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Direktori staging berada di luar temporary path: $resolvedPath"
    }

    if (-not [System.IO.Path]::GetFileName($resolvedPath).StartsWith('RizamFinance-package-', [System.StringComparison]::Ordinal)) {
        throw "Nama direktori staging tidak valid: $resolvedPath"
    }

    return $resolvedPath
}

# Jalankan perintah npm atau dotnet dan hentikan packaging jika perintah tersebut gagal.
function Invoke-NativeCommand {
    param(
        [Parameter(Mandatory)][string]$Command,
        [Parameter(Mandatory)][string[]]$Arguments
    )

    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Perintah gagal dengan exit code $LASTEXITCODE`: $Command $($Arguments -join ' ')"
    }
}

$safeVersionArtifacts = Assert-SafeProjectPath -Path $versionArtifacts
$safeStagingDirectory = Assert-SafeStagingPath -Path $stagingDirectory

if (-not (Test-Path -LiteralPath $installerIcon -PathType Leaf)) {
    throw "Ikon executable belum tersedia: $installerIcon"
}

# Hapus installer versi yang sama agar hasil lama tidak tercampur dengan build baru.
if (Test-Path -LiteralPath $safeVersionArtifacts) {
    Remove-Item -LiteralPath $safeVersionArtifacts -Recurse -Force
}

New-Item -ItemType Directory -Path $publishDirectory, $stagingInstallerDirectory, $installerDirectory -Force | Out-Null

try {
    # Pulihkan tool .NET dan package frontend sebelum proses publish dimulai.
    Invoke-NativeCommand -Command 'dotnet' -Arguments @('tool', 'restore')
    Invoke-NativeCommand -Command 'npm' -Arguments @('install', '--prefix', $frontendDirectory)
    # Publish self-contained agar komputer pengguna tidak perlu memasang .NET secara terpisah.
    Invoke-NativeCommand -Command 'dotnet' -Arguments @(
        'publish',
        $desktopProject,
        '--configuration', 'Release',
        '--runtime', $Runtime,
        '--self-contained', 'true',
        '--artifacts-path', (Join-Path $stagingDirectory 'dotnet-artifacts'),
        '--output', $publishDirectory,
        "-p:Version=$Version"
    )

    # Bungkus hasil publish menjadi Setup.exe beserta shortcut desktop dan Start Menu.
    Invoke-NativeCommand -Command 'dotnet' -Arguments @(
        'vpk',
        '--yes', 'true',
        '--skip-updates', 'true',
        'pack',
        '--packId', 'RizamDev.RizamFinance',
        '--packVersion', $Version,
        '--packDir', $publishDirectory,
        '--mainExe', 'RizamFinance.exe',
        '--packAuthors', 'RizamDev',
        '--packTitle', 'RizamFinance',
        '--runtime', $Runtime,
        '--outputDir', $stagingInstallerDirectory,
        '--icon', $installerIcon,
        '--releaseNotes', (Join-Path $packagingDirectory 'release-notes.md'),
        '--instWelcome', (Join-Path $packagingDirectory 'installer-welcome.txt'),
        '--instReadme', (Join-Path $packagingDirectory 'installer-readme.md'),
        '--instConclusion', (Join-Path $packagingDirectory 'installer-conclusion.txt'),
        '--splashProgressColor', '#16d8f2',
        '--shortcuts', 'Desktop,StartMenuRoot'
    )

    $stagedSetup = Get-ChildItem -LiteralPath $stagingInstallerDirectory -Filter '*Setup.exe' | Select-Object -First 1
    if ($null -eq $stagedSetup) {
        throw 'Velopack tidak menghasilkan executable installer.'
    }

    # Penentuan nama hasil installer.
    $finalSetupPath = Join-Path $installerDirectory "RizamFinance-$Version-Setup.exe"
    Copy-Item -LiteralPath $stagedSetup.FullName -Destination $finalSetupPath
    Write-Host "Installer berhasil dibuat: $finalSetupPath"
}
finally {
    # Hapus folder kerja sementara, baik proses berhasil maupun gagal.
    if (Test-Path -LiteralPath $safeStagingDirectory) {
        Remove-Item -LiteralPath $safeStagingDirectory -Recurse -Force
    }
}
