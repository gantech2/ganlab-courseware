param([Parameter(Mandatory=$true)][string[]]$Ids)
$ErrorActionPreference = 'Stop'
$base = 'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-1\ganlab-g8b'
$cfg = Get-Content -LiteralPath (Join-Path $base 'g8b-config.json') -Raw | ConvertFrom-Json
$recFile = Join-Path $base 'lessons-g8b.json'
$recs = @()
if (Test-Path -LiteralPath $recFile) { $recs = @(Get-Content -LiteralPath $recFile -Raw | ConvertFrom-Json) }

function Pick([string]$text, [string]$pattern) {
  $m2 = [regex]::Match($text, $pattern)
  if ($m2.Success) { return $m2.Groups[1].Value } else { return $null }
}
function Poll-Finished([string]$appId, [string]$relId) {
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 4
    $rg = (& lark-cli apps +release-get --app-id $appId --release-id $relId | Out-String)
    if ($rg -match '"status":\s*"finished"') { return $true }
    if ($rg -match '"status":\s*"failed"') { return $false }
  }
  return $false
}

foreach ($id in $Ids) {
  $c = $cfg | Where-Object { $_.id -eq $id }
  if (-not $c) { Write-Host "NO-CFG [$id]"; continue }
  if ($recs | Where-Object { $_.id -eq $id }) { Write-Host "SKIP [$id] already deployed"; continue }
  $dir = Join-Path $base $id
  Set-Location -LiteralPath $dir
  Write-Host "DEPLOY-NEW [$id] $($c.title)"
  $raw = (& lark-cli apps +deploy --file-path ./index.html | Out-String)
  if ($raw -match '"ok":\s*false') {
    $s = ($raw -replace '\s+',' ')
    Write-Host "FAIL [$id] :: $($s.Substring(0,[Math]::Min(260,$s.Length)))"
    continue
  }
  $appId = Pick $raw '"app_id":\s*"(app_[^"]+)"'
  if (-not $appId) { $appId = Pick $raw 'publishing to app (app_[^ )]+)' }
  if (-not $appId) { Write-Host "NO-APPID [$id] :: $(($raw -replace '\s+',' ').Substring(0,[Math]::Min(200,($raw -replace '\s+',' ').Length)))"; continue }
  $url  = Pick $raw '"online_url":\s*"([^"]+)"'
  $relId = Pick $raw '"release_id":\s*"(\d+)"'
  if ($relId) {
    if (Poll-Finished $appId $relId) { Write-Host "OK [$id] app=$appId" }
    else { Write-Host "TIMEOUT [$id] app=$appId rel=$relId"; }
  }
  if (-not $url) {
    $g = (& lark-cli apps +get --app-id $appId | Out-String)
    $url = Pick $g '"url":\s*"([^"]+)"'
    if (-not $url) { $url = Pick $g '"online_url":\s*"([^"]+)"' }
  }
  $recs += [pscustomobject]@{ id=$id; app_id=$appId; url=$url; title=$c.title; kick=$c.kick; ch=$c.ch; sec=$c.sec }
  $recs | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $recFile -Encoding UTF8
  Write-Host "SAVED [$id] app=$appId url=$url"
}
Write-Host 'CHUNK DONE'
