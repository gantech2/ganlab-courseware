param([Parameter(Mandatory=$true)][string[]]$Ids)
$ErrorActionPreference = 'Stop'
$src = 'D:\甘的实验室互动课件\八年级下册\1 课件'
$out = 'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-1\ganlab-g8b'
New-Item -ItemType Directory -Force -Path $out | Out-Null

# 配置：id, 节序(0=复习), 章, 章, 节内序, 标题, kicker, 文件前缀
$config = @(
 @{id='g8b0701';ch=7;sec=1;title='力';kick='第 1 节 · 力';file='7.1'},
 @{id='g8b0702';ch=7;sec=2;title='弹力';kick='第 2 节 · 力';file='7.2'},
 @{id='g8b0703';ch=7;sec=3;title='重力';kick='第 3 节 · 力';file='7.3'},
 @{id='g8b0799';ch=7;sec=99;title='力';kick='第七章 · 单元复习';file='第七章'},
 @{id='g8b0801';ch=8;sec=1;title='牛顿第一定律';kick='第 1 节 · 运动和力';file='8.1'},
 @{id='g8b0802';ch=8;sec=2;title='二力平衡';kick='第 2 节 · 运动和力';file='8.2'},
 @{id='g8b0803';ch=8;sec=3;title='摩擦力';kick='第 3 节 · 运动和力';file='8.3'},
 @{id='g8b0804';ch=8;sec=4;title='同一直线上二力的合成';kick='第 4 节 · 运动和力';file='8.4'},
 @{id='g8b0899';ch=8;sec=99;title='运动和力';kick='第八章 · 单元复习';file='第八章'},
 @{id='g8b0901';ch=9;sec=1;title='压强';kick='第 1 节 · 压强';file='9.1'},
 @{id='g8b0902';ch=9;sec=2;title='液体的压强';kick='第 2 节 · 压强';file='9.2'},
 @{id='g8b0903';ch=9;sec=3;title='大气压强';kick='第 3 节 · 压强';file='9.3'},
 @{id='g8b0904';ch=9;sec=4;title='制作简易活塞式抽水机';kick='跨学科实践 · 压强';file='9.4'},
 @{id='g8b0905';ch=9;sec=5;title='流体压强与流速的关系';kick='第 5 节 · 压强';file='9.5'},
 @{id='g8b0999';ch=9;sec=99;title='压强';kick='第九章 · 单元复习';file='第九章'},
 @{id='g8b1001';ch=10;sec=1;title='浮力';kick='第 1 节 · 浮力';file='10.1'},
 @{id='g8b1002';ch=10;sec=2;title='阿基米德原理';kick='第 2 节 · 浮力';file='10.2'},
 @{id='g8b1003';ch=10;sec=3;title='物体的浮沉条件及应用';kick='第 3 节 · 浮力';file='10.3'},
 @{id='g8b1004';ch=10;sec=4;title='制作微型密度计';kick='跨学科实践 · 浮力';file='10.4'},
 @{id='g8b1099';ch=10;sec=99;title='浮力';kick='第十章 · 单元复习';file='第十章'},
 @{id='g8b1101';ch=11;sec=1;title='功';kick='第 1 节 · 功和机械能';file='11.1'},
 @{id='g8b1102';ch=11;sec=2;title='功率';kick='第 2 节 · 功和机械能';file='11.2'},
 @{id='g8b1103';ch=11;sec=3;title='动能和势能';kick='第 3 节 · 功和机械能';file='11.3'},
 @{id='g8b1104';ch=11;sec=4;title='机械能及其转化';kick='第 4 节 · 功和机械能';file='11.4'},
 @{id='g8b1199';ch=11;sec=99;title='功和机械能';kick='第十一章 · 单元复习';file='第十一章'},
 @{id='g8b1201';ch=12;sec=1;title='杠杆';kick='第 1 节 · 简单机械';file='12.1'},
 @{id='g8b1202';ch=12;sec=2;title='制作简易杆秤';kick='跨学科实践 · 简单机械';file='12.2'},
 @{id='g8b1203';ch=12;sec=3;title='滑轮';kick='第 3 节 · 简单机械';file='12.3'},
 @{id='g8b1204';ch=12;sec=4;title='机械效率';kick='第 4 节 · 简单机械';file='12.4'},
 @{id='g8b1299';ch=12;sec=99;title='简单机械';kick='第十二章 · 单元复习';file='第十二章'}
)

# 保存配置清单（供后续生成/发布脚本复用）
$config | ConvertTo-Json | Out-File -LiteralPath (Join-Path $out 'g8b-config.json') -Encoding utf8

foreach($c in ($config | Where-Object { $Ids -contains $_.id })){
    $dir = Join-Path $out $c.id
    $assets = Join-Path $dir 'assets'
    if(Test-Path -LiteralPath (Join-Path $assets 'manifest.done')){ Write-Host "SKIP $($c.id)"; continue }
    New-Item -ItemType Directory -Force -Path $assets | Out-Null
    $files = Get-ChildItem -LiteralPath $src -Filter '*.pptx' | Where-Object { $_.Name.StartsWith($c.file, [StringComparison]::Ordinal) }
    if($files.Count -eq 0){ Write-Host "MISS $($c.id) no file for prefix $($c.file)"; continue }
    if($files.Count -gt 1){ Write-Host "WARN $($c.id) multiple matches, using first: $($files[0].Name)" }
    $f = $files[0]
    Write-Host "EXPORT $($c.id) <- $($f.Name)"

    $done = $false
    foreach($attempt in 1..2){
      $pp = $null; $pres = $null
      try{
        $pp = New-Object -ComObject PowerPoint.Application
        $pres = $pp.Presentations.Open($f.FullName, $true, $false, $false)
        $n = 0
        foreach($slide in $pres.Slides){ $n++; $slide.Export((Join-Path $assets ('{0:D3}.jpg' -f $n)), 'JPG', 1600, 900) }
        if($n -eq 0){ throw "zero slides exported (COM glitch)" }
        $meta = @{ id=$c.id; chapter=$c.ch; section=$c.sec; title=$c.title; kicker=$c.kick; slides=$n; w=1600; h=900 }
        $meta | ConvertTo-Json | Out-File -LiteralPath (Join-Path $assets 'manifest.done') -Encoding utf8
        Write-Host "OK $($c.id) slides=$n"
        $done = $true; break
      }catch{
        Write-Host "RETRY $($c.id) attempt=$attempt err=$($_.Exception.Message)"
        Start-Sleep -Seconds 3
      }finally{
        if($pres){ try{ $pres.Close() }catch{} }
        if($pp){ try{ $pp.Quit() }catch{} }
        [GC]::Collect(); [GC]::WaitForPendingFinalizers()
      }
    }
    if(-not $done){ Write-Host "FAIL $($c.id)" }
  }
Write-Host 'CHUNK DONE'
