param([Parameter(Mandatory=$true)][string[]]$Ids)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath 'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat\ganlab-restore'
$lessons = @(Get-Content -LiteralPath .\lessons.json -Raw | ConvertFrom-Json)
foreach($l in ($lessons | Where-Object { $Ids -contains $_.id })){
  if(Test-Path -LiteralPath (Join-Path $l.id 'index.html')){ Write-Host "SKIP [$($l.id)] already exported"; continue }
  Write-Host "EXPORT [$($l.id)] $($l.app_id)"
  & lark-cli apps +export --app-id $l.app_id --output "./$($l.id).zip" | Out-Null
  if(-not (Test-Path -LiteralPath "./$($l.id).zip")){ Write-Host "FAIL [$($l.id)] no zip"; continue }
  Expand-Archive -LiteralPath "./$($l.id).zip" -DestinationPath "./$($l.id)" -Force
  Remove-Item -LiteralPath "./$($l.id).zip" -Force
  $n = (Get-ChildItem -LiteralPath (Join-Path $l.id 'assets') -Filter *.jpg -ErrorAction SilentlyContinue).Count
  Write-Host "OK [$($l.id)] images=$n"
}
Write-Host 'CHUNK DONE'
