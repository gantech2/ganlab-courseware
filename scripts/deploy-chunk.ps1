param([int]$From = 0, [int]$To = 999)
$ErrorActionPreference = 'Continue'
$G8B = 'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-1\ganlab-g8b'
$G9  = 'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-2\ganlab-g9'
$OUT = 'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-9\tidy'
$rows = Get-Content -LiteralPath (Join-Path $OUT 'trimmed.json') -Raw | ConvertFrom-Json
$recs = @()
$recs += Get-Content -LiteralPath (Join-Path $G8B 'lessons-g8b.json') -Raw | ConvertFrom-Json
$recs += Get-Content -LiteralPath (Join-Path $G9 'lessons-g9.json') -Raw | ConvertFrom-Json
$appMap = @{}
foreach($r in $recs){ if($r.app_id){ $appMap[$r.id] = $r.app_id } }
$cutRel = [int64]7718802873606491315

$i = -1
foreach($row in $rows){
  $i++
  if($i -lt $From -or $i -gt $To){ continue }
  $id = $row.id
  $app = $appMap[$id]
  $rawL = (& lark-cli apps +release-list --app-id $app | Out-String)
  $fresh = $false; $latestId = ''
  try{
    $j = $rawL | ConvertFrom-Json
    $best = @($j.data.releases) | Sort-Object { [int64]$_.created_at } -Descending | Select-Object -First 1
    if($best){ $latestId = $best.release_id; if([int64]$best.release_id -ge $cutRel -and $best.status -eq 'finished'){ $fresh = $true } }
  }catch{}
  if($fresh){ Write-Host "SKIP-FRESH [$id] $latestId"; continue }
  $dir = if($id.StartsWith('g8b')){ Join-Path $G8B $id } else { Join-Path $G9 $id }
  Set-Location -LiteralPath $dir
  $raw = (& lark-cli apps +deploy --file-path ./index.html --app-id $app | Out-String)
  $m = [regex]::Match($raw, '"release_id":\s*"?(\d+)"?')
  if(-not $m.Success){
    $s = ($raw -replace '\s+',' ')
    Write-Host "FAIL [$id] rawLen=$($raw.Length) :: $($s.Substring(0,[Math]::Min(160,$s.Length)))"
    continue
  }
  $rel = $m.Groups[1].Value
  $status = 'pending'
  for($t=0; $t -lt 40; $t++){
    Start-Sleep -Seconds 3
    $rg = (& lark-cli apps +release-get --app-id $app --release-id $rel | Out-String)
    if($rg -match '"status":\s*"finished"'){ $status='finished'; break }
    if($rg -match '"status":\s*"failed"'){ $status='failed'; break }
  }
  Write-Host "$status [$id] rel=$rel"
}
Write-Host "CHUNK DONE $From-$To"
