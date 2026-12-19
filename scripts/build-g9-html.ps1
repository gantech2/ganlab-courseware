$ErrorActionPreference = 'Stop'
$root  = 'C:\Users\Administrator\Doubao\chats\2026-12-13\new-chat-2\ganlab-g9'
$cfg   = Get-Content -LiteralPath (Join-Path $root 'g9-config.json') -Raw | ConvertFrom-Json
# 章主题色 accent / deep
$colors = @{
 13 =@{a='#FF8A7A';d='#E04A3A'}   # 内能·珊瑚红
 14 =@{a='#FF9A3D';d='#E0731D'}   # 内能的利用·橙
 15 =@{a='#FFD84D';d='#E0B000'}   # 电流和电路·金黄
 16 =@{a='#52E5A6';d='#0FA36B'}   # 电压电阻·青绿
 17 =@{a='#5CA8FF';d='#2F6FE0'}   # 欧姆定律·钴蓝
 18 =@{a='#B28CFF';d='#7A4BE0'}   # 电功率·紫
 19 =@{a='#FF7AB8';d='#E0408A'}   # 生活用电·玫红
 20 =@{a='#7A9BFF';d='#4A5FE0'}   # 电与磁·靛蓝
 21 =@{a='#4FD8E8';d='#0FA8C0'}   # 电磁波·天青
 22 =@{a='#7CE88A';d='#2FB84A'}   # 能源·绿
}
foreach($c in $cfg){
  $id    = $c.id
  $dir   = Join-Path $root $id
  $n     = @(Get-ChildItem -LiteralPath (Join-Path $dir 'assets') -Filter '*.jpg' | Where-Object { $_.BaseName -match '^\d+$' }).Count
  $a     = $colors[[int]$c.ch].a
  $d     = $colors[[int]$c.ch].d
  $title = $c.title
  $kick  = $c.kick
  $len   = $title.Length
  $fs    = if($len -le 7){128}elseif($len -le 10){104}else{84}
  $ls    = if($fs -eq 128){10}elseif($fs -eq 104){8}else{5}
  $docTitle = if([int]$c.sec -eq 99){ "$($c.file) $($title)（单元复习） · 甘的实验室" } else { "$($c.file) $($title) · 甘的实验室" }
  $slides = New-Object System.Text.StringBuilder
  for($i=2; $i -le $n; $i++){
    $nn = $i.ToString('000')
    [void]$slides.AppendLine("    <div class=`"sl`" data-title=`"$i`"><img src=`"assets/$nn.jpg`" alt=`"第 $i 页`"></div>")
  }
  $html = @"
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>$docTitle</title>
<style>
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#05070D;}
body{font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif;}
#stage{position:absolute;left:0;top:0;width:1600px;height:900px;transform-origin:0 0;background:#000;}
.sl{position:absolute;left:0;top:0;width:1600px;height:900px;
  opacity:0;visibility:hidden;transform:translateY(16px) scale(1.015);
  transition:opacity .5s cubic-bezier(.25,.6,.3,1),transform .5s cubic-bezier(.25,.6,.3,1),visibility 0s linear .5s;}
.sl.on{opacity:1;visibility:visible;transform:none;z-index:2;
  transition:opacity .5s cubic-bezier(.25,.6,.3,1),transform .5s cubic-bezier(.25,.6,.3,1),visibility 0s;}
.sl img{position:absolute;left:0;top:0;width:1600px;height:900px;-webkit-user-select:none;user-select:none;-webkit-user-drag:none;}
.foot{position:absolute;left:0;right:0;bottom:0;height:5px;background:rgba(124,255,79,.14);z-index:19;}
.foot i{display:block;height:100%;background:linear-gradient(90deg,$d,$a);transition:width .35s;}
.pgno{position:absolute;right:26px;bottom:18px;z-index:20;background:rgba(8,12,24,.62);color:#d5e6ff;
  border-radius:999px;padding:7px 15px;font-weight:600;font-size:15px;letter-spacing:1px;}
.hint{position:absolute;left:26px;bottom:18px;z-index:20;color:rgba(213,230,255,.55);font-size:13px;letter-spacing:1px;}
.hint b{color:$a;}
.sl.cov{background:url(assets/cover.jpg) center/cover no-repeat #05070D;}
.sl.cov::after{content:'';position:absolute;left:0;top:0;right:0;bottom:0;
  background:linear-gradient(78deg,rgba(3,7,16,.94) 0%,rgba(3,7,16,.78) 38%,rgba(3,7,16,.18) 78%);}
.cov-box{position:absolute;left:110px;bottom:150px;z-index:3;color:#F2F7FF;
  font-family:"Noto Serif SC","Songti SC","STSong",serif;}
.cov-no{display:flex;align-items:center;gap:16px;margin-bottom:30px;
  font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif;}
.cov-no i{width:12px;height:12px;background:$a;box-shadow:0 0 14px $a;}
.cov-no span{font-size:24px;font-weight:600;letter-spacing:8px;color:$a;}
.cov-title{font-size:${fs}px;font-weight:900;letter-spacing:${ls}px;line-height:1.14;margin:0;
  text-shadow:0 6px 46px rgba(0,0,0,.75);}
.cov-sub{margin-top:30px;font-size:22px;font-weight:600;letter-spacing:14px;
  color:rgba(200,220,248,.65);font-family:"Noto Sans SC",sans-serif;}
</style>
<link rel="stylesheet" href="https://miaoda.feishu.cn/fonts/css2?family=Noto+Serif+SC:wght@600;900&family=Noto+Sans+SC:wght@500;600;800&display=swap">
</head>
<body>
<div id="stage">
    <div class="sl on cov" data-title="1">
      <div class="cov-box">
        <div class="cov-no"><i></i><span>$kick</span></div>
        <div class="cov-title">$title</div>
        <div class="cov-sub">人教版 · 九年级物理 · 全一册</div>
      </div>
    </div>
$($slides.ToString())    <div class="foot"><i id="prog" style="width:0"></i></div>
    <div class="hint">← → / 空格翻页</div>
    <div class="pgno" id="pgno">1 / $n</div>
</div>
<script>
var stage=document.getElementById('stage'),
    S=[].slice.call(document.querySelectorAll('.sl')),
    cur=0,N=S.length,W=1600,H=900;
function fit(){
  var k=Math.min(window.innerWidth/W,window.innerHeight/H);
  stage.style.transform='translate('+((window.innerWidth-W*k)/2)+'px,'+((window.innerHeight-H*k)/2)+'px) scale('+k+')';
  document.getElementById('prog').style.width=(100*(cur+1)/N)+'%';
}
function apply(){
  document.getElementById('pgno').textContent=(cur+1)+' / '+N;
  var nx=S[cur+1]&&S[cur+1].querySelector('img');
  if(nx)nx.src=nx.getAttribute('src');
}
function go(i){
  if(i<0||i>=N)return;
  S[cur].classList.remove('on');
  cur=i;S[cur].classList.add('on');apply();
  try{history.replaceState(null,'','#'+(cur+1));}catch(e){}
}
function next(){go(cur+1)}
function prev(){go(cur-1)}
document.addEventListener('keydown',function(e){
  var k=e.keyCode;
  if(k===34||k===39||k===40||k===32||k===13){e.preventDefault();next();}
  else if(k===33||k===37||k===38||k===8){e.preventDefault();prev();}
  else if(k===36){go(0);}
  else if(k===35){go(N-1);}
});
var lastTouch=0;
stage.addEventListener('touchstart',function(e){lastTouch=+new Date();tap(e.changedTouches[0].clientX);},{passive:true});
stage.addEventListener('mousedown',function(e){
  if(+new Date()-lastTouch<800)return;
  if(e.button!==0)return;
  tap(e.clientX);
});
function tap(clientX){
  var r=stage.getBoundingClientRect();
  if((clientX||0)-r.left<r.width/5)prev();else next();
}
window.addEventListener('resize',fit);
fit();apply();
var h=parseInt((location.hash||'').slice(1),10);
if(h>1&&h<=N)go(h-1);
</script>
</body>
</html>
"@
  [System.IO.File]::WriteAllText((Join-Path $dir 'index.html'), $html)
  Write-Host "OK $id pages=$n fs=$fs title=$title"
}
Write-Host 'ALL DONE'
