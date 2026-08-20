# Builds a zip of the three live apps without node_modules, vendor, or .env.
$root = Split-Path -Parent $PSScriptRoot
$stamp = Get-Date -Format "yyyyMMdd-HHmm"
$out = Join-Path $root "Nilufer-submission-$stamp.zip"
$stage = Join-Path $env:TEMP "nilufer-submit-stage"

if (Test-Path $stage) {
  Remove-Item $stage -Recurse -Force
}
New-Item $stage -ItemType Directory | Out-Null

function Copy-App($name) {
  $src = Join-Path $root $name
  $dest = Join-Path $stage $name
  New-Item $dest -ItemType Directory | Out-Null
  & robocopy $src $dest /E /NFL /NDL /NJH /NJS /NC /NS /NP `
    /XD node_modules vendor dist bin obj .git .vs `
    /XF .env .env.backup .env.production *.user
}

Copy-App "Nilufer-back"
Copy-App "Nilufer-website"
Copy-App "Nilufer-system"

Copy-Item (Join-Path $root "README.md") (Join-Path $stage "README.md") -ErrorAction SilentlyContinue
Copy-Item (Join-Path $root "DEMO.md") (Join-Path $stage "DEMO.md") -ErrorAction SilentlyContinue

if (Test-Path $out) {
  Remove-Item $out -Force
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($stage, $out)

Remove-Item $stage -Recurse -Force
Write-Output "Wrote $out"
Write-Output ("Size MB: {0:N1}" -f ((Get-Item $out).Length / 1MB))
