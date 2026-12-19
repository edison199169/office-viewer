$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location (Resolve-Path (Join-Path $here '..\..\..'))
Write-Host 'Generating demo samples (docx/xlsx/pdf/zip and the other text fixtures)...'
node packages/core/scripts/generate-demo-samples.mjs
if (Get-Command winword -ErrorAction SilentlyContinue) {
  Write-Host 'Microsoft Word is installed. The Node fixture already wrote a minimal docx; Word COM is optional.'
}
