param([Parameter(Mandatory=$true)][string[]]$Ids)
$ErrorActionPreference = 'Stop'
$srcDir = 'D:\甘的实验室互动课件\九年级全'
$outRoot = 'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-2\ganlab-g9'
New-Item -ItemType Directory -Force -Path $outRoot | Out-Null

# 49 课配置表：id / 章 / 节 / 标题 / kicker / 文件名前缀
$cfg = @(
  @{id='g913011'; ch=13; sec=11; title='认识热量和比热容'; kick='第 1 节 · 内能'; file='13.1.1'}
  @{id='g913012'; ch=13; sec=12; title='比热容'; kick='第 1 节 · 内能'; file='13.1.2'}
  @{id='g913020'; ch=13; sec=2; title='分子动理论的初步知识'; kick='第 2 节 · 内能'; file='13.2'}
  @{id='g913030'; ch=13; sec=3; title='内能'; kick='第 3 节 · 内能'; file='13.3'}
  @{id='g913099'; ch=13; sec=99; title='内能'; kick='第十三章 · 单元复习'; file='第13章'}
  @{id='g914010'; ch=14; sec=1; title='能量的转化与守恒'; kick='第 1 节 · 内能的利用'; file='14.1'}
  @{id='g914020'; ch=14; sec=2; title='热机'; kick='第 2 节 · 内能的利用'; file='14.2'}
  @{id='g914030'; ch=14; sec=3; title='热机的效率'; kick='第 3 节 · 内能的利用'; file='14.3'}
  @{id='g914099'; ch=14; sec=99; title='内能的利用'; kick='第十四章 · 单元复习'; file='第14章'}
  @{id='g915010'; ch=15; sec=1; title='两种电荷'; kick='第 1 节 · 电流和电路'; file='15.1'}
  @{id='g915020'; ch=15; sec=2; title='电流和电路'; kick='第 2 节 · 电流和电路'; file='15.2'}
  @{id='g915030'; ch=15; sec=3; title='串联电路和并联电路'; kick='第 3 节 · 电流和电路'; file='15.3'}
  @{id='g915040'; ch=15; sec=4; title='电流的测量'; kick='第 4 节 · 电流和电路'; file='15.4'}
  @{id='g915050'; ch=15; sec=5; title='串、并联电路中电流的规律'; kick='第 5 节 · 电流和电路'; file='15.5'}
  @{id='g915099'; ch=15; sec=99; title='电流和电路'; kick='第十五章 · 单元复习'; file='第15章'}
  @{id='g916010'; ch=16; sec=1; title='电压'; kick='第 1 节 · 电压 电阻'; file='16.1'}
  @{id='g916020'; ch=16; sec=2; title='串、并联电路中电压的规律'; kick='第 2 节 · 电压 电阻'; file='16.2'}
  @{id='g916030'; ch=16; sec=3; title='电阻'; kick='第 3 节 · 电压 电阻'; file='16.3'}
  @{id='g916040'; ch=16; sec=4; title='变阻器'; kick='第 4 节 · 电压 电阻'; file='16.4'}
  @{id='g916099'; ch=16; sec=99; title='电压 电阻'; kick='第十六章 · 单元复习'; file='第16章'}
  @{id='g917010'; ch=17; sec=1; title='电流与电压、电阻的关系'; kick='第 1 节 · 欧姆定律'; file='17.1'}
  @{id='g917020'; ch=17; sec=2; title='欧姆定律'; kick='第 2 节 · 欧姆定律'; file='17.2'}
  @{id='g917030'; ch=17; sec=3; title='电阻的测量'; kick='第 3 节 · 欧姆定律'; file='17.3'}
  @{id='g917040'; ch=17; sec=4; title='欧姆定律在串、并联电路中的应用'; kick='第 4 节 · 欧姆定律'; file='17.4'}
  @{id='g917099'; ch=17; sec=99; title='欧姆定律'; kick='第十七章 · 单元复习'; file='第17章'}
  @{id='g918010'; ch=18; sec=1; title='电能 电功'; kick='第 1 节 · 电功率'; file='18.1'}
  @{id='g918020'; ch=18; sec=2; title='电功率'; kick='第 2 节 · 电功率'; file='18.2'}
  @{id='g918030'; ch=18; sec=3; title='为家庭节约用电提建议'; kick='跨学科实践 · 电功率'; file='18.3'}
  @{id='g918040'; ch=18; sec=4; title='焦耳定律'; kick='第 4 节 · 电功率'; file='18.4'}
  @{id='g918099'; ch=18; sec=99; title='电功率'; kick='第十八章 · 单元复习'; file='第18章'}
  @{id='g919010'; ch=19; sec=1; title='安全用电'; kick='第 1 节 · 生活用电'; file='19.1'}
  @{id='g919020'; ch=19; sec=2; title='家庭电路的基本组成'; kick='第 2 节 · 生活用电'; file='19.2'}
  @{id='g919030'; ch=19; sec=3; title='为家庭电路做设计'; kick='跨学科实践 · 生活用电'; file='19.3'}
  @{id='g919099'; ch=19; sec=99; title='生活用电'; kick='第十九章 · 单元复习'; file='第19章'}
  @{id='g920010'; ch=20; sec=1; title='磁现象 磁场'; kick='第 1 节 · 电与磁'; file='20.1'}
  @{id='g920020'; ch=20; sec=2; title='电生磁'; kick='第 2 节 · 电与磁'; file='20.2'}
  @{id='g920030'; ch=20; sec=3; title='电磁铁 电磁继电器'; kick='第 3 节 · 电与磁'; file='20.3'}
  @{id='g920040'; ch=20; sec=4; title='电动机'; kick='第 4 节 · 电与磁'; file='20.4'}
  @{id='g920050'; ch=20; sec=5; title='制作简易直流电动机'; kick='跨学科实践 · 电与磁'; file='20.5'}
  @{id='g920060'; ch=20; sec=6; title='磁生电'; kick='第 6 节 · 电与磁'; file='20.6'}
  @{id='g920099'; ch=20; sec=99; title='电与磁'; kick='第二十章 · 单元复习'; file='第20章'}
  @{id='g921010'; ch=21; sec=1; title='电磁波的海洋'; kick='第 1 节 · 电磁波及其应用'; file='21.1'}
  @{id='g921020'; ch=21; sec=2; title='广播、电视和移动通信'; kick='第 2 节 · 电磁波及其应用'; file='21.2'}
  @{id='g921030'; ch=21; sec=3; title='卫星通信和光纤通信'; kick='第 3 节 · 电磁波及其应用'; file='21.3'}
  @{id='g921099'; ch=21; sec=99; title='电磁波及其应用'; kick='第二十一章 · 单元复习'; file='第21章'}
  @{id='g922010'; ch=22; sec=1; title='能源利用的现状和面临的挑战'; kick='第 1 节 · 能源与可持续发展'; file='22.1'}
  @{id='g922020'; ch=22; sec=2; title='新能源的发展'; kick='第 2 节 · 能源与可持续发展'; file='22.2'}
  @{id='g922030'; ch=22; sec=3; title='为节约能源设计方案'; kick='跨学科实践 · 能源与可持续发展'; file='22.3'}
  @{id='g922099'; ch=22; sec=99; title='能源与可持续发展'; kick='第二十二章 · 单元复习'; file='第22章'}
)
$cfg | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $outRoot 'g9-config.json') -Encoding UTF8

$allFiles = Get-ChildItem $srcDir -Filter '*.pptx'

function Export-One($c, $files) {
  $dir = Join-Path $outRoot $c.id
  $assets = Join-Path $dir 'assets'
  New-Item -ItemType Directory -Force -Path $assets | Out-Null
  $f = $files | Where-Object { $_.Name.StartsWith($c.file) } | Select-Object -First 1
  if (-not $f) { throw "source not found for prefix '$($c.file)'" }
  $ppt = $null; $pres = $null
  try {
    $ppt = New-Object -ComObject PowerPoint.Application
    $pres = $ppt.Presentations.Open($f.FullName, $true, $false, $false)
    $n = $pres.Slides.Count
    if ($n -eq 0) { throw 'zero slides exported (COM glitch)' }
    for ($i = 1; $i -le $n; $i++) {
      $jpg = Join-Path $assets ('{0:000}.jpg' -f $i)
      $pres.Slides.Item($i).Export($jpg, 'JPG', 1600, 900)
    }
    "slides=$n" | Set-Content -LiteralPath (Join-Path $assets 'manifest.done') -Encoding UTF8
    Write-Host "OK $($c.id) slides=$n"
  } finally {
    if ($pres) { $pres.Close() | Out-Null }
    if ($ppt) { $ppt.Quit() | Out-Null }
    [GC]::Collect(); [GC]::WaitForPendingFinalizers()
  }
}

foreach ($id in $Ids) {
  $c = $cfg | Where-Object { $_.id -eq $id }
  if (-not $c) { Write-Host "NO-CFG [$id]"; continue }
  $done = Join-Path $outRoot "$id\assets\manifest.done"
  if (Test-Path -LiteralPath $done) { Write-Host "SKIP [$id]"; continue }
  Write-Host "EXPORT $id <- prefix=$($c.file)"
  try {
    Export-One $c $allFiles
  } catch {
    Write-Host "RETRY $id attempt=1 err=$($_.Exception.Message)"
    Start-Sleep -Seconds 2
    try { Export-One $c $allFiles } catch { Write-Host "FAIL $id :: $($_.Exception.Message)" }
  }
}
Write-Host 'CHUNK DONE'
