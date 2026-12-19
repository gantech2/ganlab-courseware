param([string[]]$Ids = @())
$ErrorActionPreference = 'Stop'
$recFile = 'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-2\ganlab-g9\lessons-g9.json'
$recs = @(Get-Content -LiteralPath $recFile -Raw | ConvertFrom-Json)
$recs | ForEach-Object {
  $r = $_
  if ($Ids.Count -gt 0 -and $Ids -notcontains $r.id) { return }
  if ($r.meta_token) { Write-Host "SKIP [$($r.id)]"; return }
  $g = (& lark-cli apps +get --app-id $r.app_id | Out-String)
  if ($g -match '"ok":\s*false') { Write-Host "GET-FAIL [$($r.id)]"; return }
  $mt = $null
  $m = [regex]::Match($g, '"meta_token":\s*"([^"]+)"'); if ($m.Success) { $mt = $m.Groups[1].Value }
  if (-not $mt) { Write-Host "NO-TOKEN [$($r.id)]"; return }
  $p = (& lark-cli drive permission.public patch --token $mt --type apps --data '{"link_share_entity":"anyone_readable"}' --as user --yes | Out-String)
  if ($p -match '"ok":\s*false') { Write-Host "PATCH-FAIL [$($r.id)]"; return }
  $r | Add-Member -NotePropertyName meta_token -NotePropertyValue $mt -Force
  Write-Host "PUBLIC OK [$($r.id)]"
}
$recs | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $recFile -Encoding UTF8
Write-Host 'CHUNK DONE'
