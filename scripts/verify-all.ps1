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
$cut = [int64]7718802873606491315
$bad = @()
foreach($row in $rows){
  $id = $row.id; $app = $appMap[$id]
  $raw = (& lark-cli apps +release-list --app-id $app | Out-String)
  try{
    $j = $raw | ConvertFrom-Json
    $best = @($j.data.releases) | Sort-Object { [int64]$_.release_id } -Descending | Select-Object -First 1
    $ok = $best -and ([int64]$best.release_id -ge $cut) -and $best.status -eq 'finished'
    if(-not $ok){ $bad += "$id/$app/$($best.release_id)/$($best.status)" }
  }catch{ $bad += "$id/$app/PARSE-ERR" }
}
"checked=$($rows.Count) bad=$($bad.Count)"
$bad
