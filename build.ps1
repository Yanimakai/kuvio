$exclude = @(
  'dist',
  'docs',
  'node_modules',
  '.git',
  '.gitignore',
  'LICENSE',
  'PRIVACY.md',
  'README.md',
  'store-assets',
  'build.mjs',
  'build.ps1',
  'manifest.json',
  'manifest.firefox.json'
)

foreach ($target in @('chrome', 'firefox')) {
  $out = Join-Path 'dist' $target
  if (Test-Path $out) { Remove-Item -Recurse -Force $out }
  New-Item -ItemType Directory -Force -Path $out | Out-Null

  $targetExclude = if ($target -eq 'firefox') { $exclude + @('offscreen') } else { $exclude }
  Get-ChildItem | Where-Object { $targetExclude -notcontains $_.Name } | ForEach-Object {
    Copy-Item -Path $_.FullName -Destination $out -Recurse -Force
  }

  $manifestSrc = if ($target -eq 'firefox') { 'manifest.firefox.json' } else { 'manifest.json' }
  Copy-Item -Path $manifestSrc -Destination (Join-Path $out 'manifest.json') -Force
  Write-Host "Build pret : dist\$target\" -ForegroundColor Green
}