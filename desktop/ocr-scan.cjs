'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const readline = require('readline');
const packVisual = require('./pack-visual.cjs');

const PS_WORKER = `
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public static class DpiAware{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();}'
$null = [DpiAware]::SetProcessDPIAware()
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public static class ImgFast {
  public static void BrightInvert(Bitmap bmp) {
    int w = bmp.Width, h = bmp.Height;
    Rectangle r = new Rectangle(0, 0, w, h);
    BitmapData bd = bmp.LockBits(r, ImageLockMode.ReadWrite, PixelFormat.Format24bppRgb);
    try {
      int st = Math.Abs(bd.Stride);
      byte[] raw = new byte[st * h];
      Marshal.Copy(bd.Scan0, raw, 0, raw.Length);
      for (int y = 0; y < h; y++) {
        int ro = y * st;
        for (int x = 0; x < w; x++) {
          int i = ro + x * 3;
          int b = raw[i], g = raw[i + 1], rd = raw[i + 2];
          int mx = rd > g ? (rd > b ? rd : b) : (g > b ? g : b);
          int mn = rd < g ? (rd < b ? rd : b) : (g < b ? g : b);
          int sat = mx - mn;
          int lum = (299 * rd + 587 * g + 114 * b) / 1000;
          int v = (mx * 2 + lum) / 3;
          if (mx >= 155 && sat >= 70) {
            int boost = mx + 20;
            if (boost > 255) boost = 255;
            if (boost > v) v = boost;
          }
          byte o = v >= 188 ? (byte)0 : (v <= 122 ? (byte)255 : (byte)(255 - (v - 122) * 255 / 66));
          raw[i] = o; raw[i + 1] = o; raw[i + 2] = o;
        }
      }
      Marshal.Copy(raw, 0, bd.Scan0, raw.Length);
    } finally {
      bmp.UnlockBits(bd);
    }
  }
  // R119：认暗的彩色字（如“20区的奇迹”的暗红字、没点到的卡包变暗时）：看颜色有多鲜明，不只看亮度
  public static void ColorInvert(Bitmap bmp) {
    int w = bmp.Width, h = bmp.Height;
    BitmapData bd = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format24bppRgb);
    try {
      int st = Math.Abs(bd.Stride);
      byte[] raw = new byte[st * h];
      Marshal.Copy(bd.Scan0, raw, 0, raw.Length);
      for (int y = 0; y < h; y++) {
        for (int x = 0; x < w; x++) {
          int i = y * st + x * 3;
          int mx = Math.Max(raw[i], Math.Max(raw[i + 1], raw[i + 2]));
          int mn = Math.Min(raw[i], Math.Min(raw[i + 1], raw[i + 2]));
          int v = Math.Max((mx + mx - mn) / 2, mx - 40);
          byte o = v >= 100 ? (byte)0 : (v <= 62 ? (byte)255 : (byte)(255 - (v - 62) * 255 / 38));
          raw[i] = o; raw[i + 1] = o; raw[i + 2] = o;
        }
      }
      Marshal.Copy(raw, 0, bd.Scan0, raw.Length);
    } finally {
      bmp.UnlockBits(bd);
    }
  }
  public static void OrangeInvert(Bitmap bmp) {
    int w = bmp.Width, h = bmp.Height;
    BitmapData bd = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format24bppRgb);
    try {
      int st = Math.Abs(bd.Stride);
      byte[] raw = new byte[st * h];
      Marshal.Copy(bd.Scan0, raw, 0, raw.Length);
      for (int y = 0; y < h; y++) {
        int ro = y * st;
        for (int x = 0; x < w; x++) {
          int i = ro + x * 3;
          int g = raw[i + 1], rd = raw[i + 2];
          int v = (rd + g) / 2;
          byte o = v >= 215 ? (byte)0 : (v <= 130 ? (byte)255 : (byte)(255 - (v - 130) * 255 / 85));
          raw[i] = o; raw[i + 1] = o; raw[i + 2] = o;
        }
      }
      Marshal.Copy(raw, 0, bd.Scan0, raw.Length);
    } finally { bmp.UnlockBits(bd); }
  }
  public static byte[] ToRgb24(Bitmap bmp) {
    int w = bmp.Width, h = bmp.Height;
    Rectangle r = new Rectangle(0, 0, w, h);
    BitmapData bd = bmp.LockBits(r, ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
    try {
      int st = Math.Abs(bd.Stride);
      byte[] raw = new byte[st * h];
      Marshal.Copy(bd.Scan0, raw, 0, raw.Length);
      byte[] rgb = new byte[w * h * 3];
      int oi = 0;
      for (int y = 0; y < h; y++) {
        int ro = y * st;
        for (int x = 0; x < w; x++) {
          int si = ro + x * 3;
          rgb[oi++] = raw[si + 2];
          rgb[oi++] = raw[si + 1];
          rgb[oi++] = raw[si];
        }
      }
      return rgb;
    } finally {
      bmp.UnlockBits(bd);
    }
  }
  public static byte[] YellowMap(Bitmap bmp, int sx, int sy, int sw, int sh, int gw, int gh) {
    int w = bmp.Width, h = bmp.Height;
    if (sx < 0) sx = 0;
    if (sy < 0) sy = 0;
    if (sx + sw > w) sw = w - sx;
    if (sy + sh > h) sh = h - sy;
    byte[] map = new byte[gw * gh];
    if (sw <= 0 || sh <= 0) return map;
    Rectangle r = new Rectangle(sx, sy, sw, sh);
    BitmapData bd = bmp.LockBits(r, ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
    try {
      int st = Math.Abs(bd.Stride);
      byte[] raw = new byte[st * sh];
      Marshal.Copy(bd.Scan0, raw, 0, raw.Length);
      int[] hits = new int[gw * gh];
      int[] cnts = new int[gw * gh];
      for (int y = 0; y < sh; y++) {
        int gy = (y * gh) / sh;
        if (gy >= gh) gy = gh - 1;
        int ro = y * st;
        int grow = gy * gw;
        for (int x = 0; x < sw; x++) {
          int gx = (x * gw) / sw;
          if (gx >= gw) gx = gw - 1;
          int idx = grow + gx;
          cnts[idx]++;
          int si = ro + x * 3;
          int b = raw[si], g = raw[si + 1], rd = raw[si + 2];
          if (rd >= 170 && g >= 135 && b <= 95 && (rd - b) >= 85 && (g - b) >= 55) hits[idx]++;
        }
      }
      for (int i = 0; i < map.Length; i++) {
        map[i] = cnts[i] > 0 ? (byte)Math.Min(255, (hits[i] * 255) / cnts[i]) : (byte)0;
      }
      return map;
    } finally {
      bmp.UnlockBits(bd);
    }
  }
}
'@
$null = [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType=WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType=WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
})[0]
function Await-Op($op, [Type]$t) {
  return $asTaskGeneric.MakeGenericMethod($t).Invoke($null, @($op)).GetAwaiter().GetResult()
}

$langZh = [Windows.Globalization.Language]::new('zh-Hans-CN')
$engZh = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($langZh)
if (-not $engZh) {
  $engZh = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
}
$engEn = $null
try { $engEn = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('en-US')) } catch { $engEn = $null }
if (-not $engZh -and -not $engEn) {
  [Console]::Out.WriteLine('{"ok":false,"error":"系统未安装可用 OCR 语言包"}')
  [Console]::Out.Flush()
  exit 1
}
if (-not $engZh) { $engZh = $engEn }

function Invoke-Ocr($eng, [Windows.Graphics.Imaging.SoftwareBitmap]$soft, [double]$scale, [double]$offsetY) {
  $out = New-Object System.Collections.ArrayList
  if (-not $eng -or -not $soft) { return $out }
  $res = Await-Op ($eng.RecognizeAsync($soft)) ([Windows.Media.Ocr.OcrResult])
  foreach ($ln in $res.Lines) {
    $words = @($ln.Words)
    if ($words.Count -eq 0) { continue }
    $minX = [double]::MaxValue; $minY = [double]::MaxValue
    $maxX = 0.0; $maxY = 0.0
    foreach ($w in $words) {
      $r = $w.BoundingRect
      if ($r.X -lt $minX) { $minX = $r.X }
      if ($r.Y -lt $minY) { $minY = $r.Y }
      if (($r.X + $r.Width) -gt $maxX) { $maxX = $r.X + $r.Width }
      if (($r.Y + $r.Height) -gt $maxY) { $maxY = $r.Y + $r.Height }
    }
    $null = $out.Add(@{
      text = $ln.Text
      x = [Math]::Round($minX / $scale)
      y = [Math]::Round($offsetY + ($minY / $scale))
      w = [Math]::Round(($maxX - $minX) / $scale)
      h = [Math]::Round(($maxY - $minY) / $scale)
    })
  }
  return $out
}

function Decode-Soft([byte[]]$bytes) {
  $ras = [Windows.Storage.Streams.InMemoryRandomAccessStream]::new()
  try {
    $writer = [Windows.Storage.Streams.DataWriter]::new($ras.GetOutputStreamAt(0))
    $writer.WriteBytes($bytes)
    Await-Op ($writer.StoreAsync()) ([uint32]) | Out-Null
    $writer.DetachStream() | Out-Null
    $writer.Dispose()
    $ras.Seek(0)
    $decoder = Await-Op ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($ras)) ([Windows.Graphics.Imaging.BitmapDecoder])
    return Await-Op ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  } finally {
    $ras.Dispose()
  }
}

function Run-OcrOnPngBytes([byte[]]$bytes) {
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $soft = $null
  $softBand = $null
  $softInv = $null
  try {
    $soft = Decode-Soft $bytes
    $pw = [int]$soft.PixelWidth
    $ph = [int]$soft.PixelHeight
    $packBand = $null
    $all = New-Object System.Collections.ArrayList
    foreach ($ln in (Invoke-Ocr $engZh $soft 1.0 0.0)) { $null = $all.Add($ln) }
    if ($pw -ge 400 -and $ph -ge 300) {
      $cy = [int]($ph * 0.55)
      $ch = [int]($ph * 0.23)
      if ($ch -ge 40 -and ($cy + $ch) -le $ph) {
        $msIn = [System.IO.MemoryStream]::new($bytes)
        $src = [System.Drawing.Bitmap]::new($msIn)
        $dst = [System.Drawing.Bitmap]::new($pw * 2, $ch * 2)
        $g = [System.Drawing.Graphics]::FromImage($dst)
        $msBand = [System.IO.MemoryStream]::new()

        $invY = [int]($ph * 0.60)
        $invH = [int]($ph * 0.19)
        $invSc = if ($pw -lt 1400) { 3 } else { 2 }
        $invDst = [System.Drawing.Bitmap]::new($pw * $invSc, $invH * $invSc, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
        $invG = [System.Drawing.Graphics]::FromImage($invDst)
        $msInv = [System.IO.MemoryStream]::new()

        $pbW = 240; $pbH = 108
        $pbDst = [System.Drawing.Bitmap]::new($pbW, $pbH, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
        $pbG = [System.Drawing.Graphics]::FromImage($pbDst)
        try {
          $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
          $g.DrawImage($src, [System.Drawing.Rectangle]::new(0, 0, $dst.Width, $dst.Height), [System.Drawing.Rectangle]::new(0, $cy, $pw, $ch), [System.Drawing.GraphicsUnit]::Pixel)
          $g.Dispose(); $g = $null
          $dst.Save($msBand, [System.Drawing.Imaging.ImageFormat]::Png)
          $softBand = Decode-Soft ($msBand.ToArray())
          foreach ($ln in (Invoke-Ocr $engZh $softBand 2.0 $cy)) { $null = $all.Add($ln) }

          $invG.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
          $invG.DrawImage($src, [System.Drawing.Rectangle]::new(0, 0, $invDst.Width, $invDst.Height), [System.Drawing.Rectangle]::new(0, $invY, $pw, $invH), [System.Drawing.GraphicsUnit]::Pixel)
          $invG.Dispose(); $invG = $null
          $colDst = $invDst.Clone()
          [ImgFast]::BrightInvert($invDst)
          $invDst.Save($msInv, [System.Drawing.Imaging.ImageFormat]::Png)
          $softInv = Decode-Soft ($msInv.ToArray())
          foreach ($ln in (Invoke-Ocr $engZh $softInv ([double]$invSc) $invY)) { $null = $all.Add($ln) }
          $msCol = [System.IO.MemoryStream]::new()
          $softCol = $null
          try {
            [ImgFast]::ColorInvert($colDst)
            $colDst.Save($msCol, [System.Drawing.Imaging.ImageFormat]::Png)
            $softCol = Decode-Soft ($msCol.ToArray())
            foreach ($ln in (Invoke-Ocr $engZh $softCol ([double]$invSc) $invY)) { $null = $all.Add($ln) }
          } finally {
            if ($softCol) { $softCol.Dispose() }
            $msCol.Dispose()
            $colDst.Dispose()
          }

          $pbRx = 0.04; $pbRy = 0.20; $pbRw = 0.92; $pbRh = 0.65
          $pbSx = [int][Math]::Round($pw * $pbRx); $pbSy = [int][Math]::Round($ph * $pbRy)
          $pbSw = [Math]::Max(1, [int][Math]::Round($pw * $pbRw)); $pbSh = [Math]::Max(1, [int][Math]::Round($ph * $pbRh))
          $pbG.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::Bilinear
          $pbG.DrawImage($src, [System.Drawing.Rectangle]::new(0, 0, $pbW, $pbH), [System.Drawing.Rectangle]::new($pbSx, $pbSy, $pbSw, $pbSh), [System.Drawing.GraphicsUnit]::Pixel)
          $pbG.Dispose(); $pbG = $null
          $pbRgb = [ImgFast]::ToRgb24($pbDst)
          $goldW = 120; $goldH = 45
          $goldMap = [ImgFast]::YellowMap($src, $pbSx, $pbSy, $pbSw, $pbSh, $goldW, $goldH)
          $packBand = @{ w = $pbW; h = $pbH; rx = $pbRx; ry = $pbRy; rw = $pbRw; rh = $pbRh; rgbB64 = [Convert]::ToBase64String($pbRgb); goldW = $goldW; goldH = $goldH; goldB64 = [Convert]::ToBase64String($goldMap) }
        } finally {
          if ($pbG) { $pbG.Dispose() }
          $pbDst.Dispose()
          if ($invG) { $invG.Dispose() }
          $invDst.Dispose()
          $msInv.Dispose()
          if ($g) { $g.Dispose() }
          $msBand.Dispose()
          $dst.Dispose()
          $src.Dispose()
          $msIn.Dispose()
        }
      }
    }
    $dedup = New-Object System.Collections.ArrayList
    $seen = New-Object 'System.Collections.Generic.HashSet[string]'
    foreach ($ln in $all) {
      $k = (($ln.text -replace '\\s+', '').ToUpperInvariant()) + '|' + [Math]::Round($ln.x / 40) + '|' + [Math]::Round($ln.y / 30)
      if ($seen.Add($k)) { $null = $dedup.Add($ln) }
    }
    $sw.Stop()
    $langTag = $engZh.RecognizerLanguage.LanguageTag
    $ret = @{
      ok = $true
      ms = [int]$sw.ElapsedMilliseconds
      width = $pw
      height = $ph
      lang = $langTag
      lines = @($dedup)
    }
    if ($packBand) { $ret.packBand = $packBand }
    return $ret
  } finally {
    if ($softInv) { $softInv.Dispose() }
    if ($softBand) { $softBand.Dispose() }
    if ($soft) { $soft.Dispose() }
  }
}

[Console]::Out.WriteLine('{"ready":true,"lang":"' + $engZh.RecognizerLanguage.LanguageTag + '"}')
[Console]::Out.Flush()

while ($true) {
  $raw = [Console]::In.ReadLine()
  if ($null -eq $raw) { break }
  if (-not $raw.Trim()) { continue }
  $reqId = $null
  try {
    $req = $raw | ConvertFrom-Json
    $reqId = $req.id
    if ($req.mode -eq 'pngBase64') {
      $bytes = [Convert]::FromBase64String([string]$req.b64)
      $out = Run-OcrOnPngBytes $bytes
      $out.id = $reqId
      [Console]::Out.WriteLine(($out | ConvertTo-Json -Compress -Depth 5))
    } elseif ($req.mode -eq 'plain') { # R115/R250：只认字（商店饰品名字条），中英分轨返回防拼接污染
      $soft = Decode-Soft ([Convert]::FromBase64String([string]$req.b64))
      try {
        $lines = @(Invoke-Ocr $engZh $soft 1.0 0.0)
        $enLines = if ($engEn -and ($engEn -ne $engZh)) { @(Invoke-Ocr $engEn $soft 1.0 0.0) } else { @() }
      } finally { $soft.Dispose() }
      [Console]::Out.WriteLine((@{ id = $reqId; ok = $true; lines = $lines; enLines = $enLines } | ConvertTo-Json -Compress -Depth 5))
    } elseif ($req.mode -eq 'roi') { # R250：轻量局部 ROI OCR（自动补白+低分放大+橙字反色+中英分轨，低负载高准度）
      $swRoi = [System.Diagnostics.Stopwatch]::StartNew()
      $bytes = [Convert]::FromBase64String([string]$req.b64)
      $msIn = [System.IO.MemoryStream]::new($bytes)
      $src = [System.Drawing.Bitmap]::new($msIn)
      $invMode = if ($req.invert) { [string]$req.invert } else { 'none' }
      $langMode = if ($req.lang) { [string]$req.lang } else { 'both' }
      $sc = if ($src.Width -lt 420) { 3 } elseif ($src.Width -lt 760) { 2 } else { 1 }
      while (($src.Width * $sc -gt 1800 -or $src.Height * $sc -gt 1400) -and $sc -gt 1) { $sc-- }
      $pad = 24
      $dst = [System.Drawing.Bitmap]::new($src.Width * $sc + $pad * 2, $src.Height * $sc + $pad * 2, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
      $g = [System.Drawing.Graphics]::FromImage($dst)
      $msOut = [System.IO.MemoryStream]::new()
      $softR = $null
      try {
        $g.Clear([System.Drawing.Color]::Black)
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.DrawImage($src, [System.Drawing.Rectangle]::new($pad, $pad, $src.Width * $sc, $src.Height * $sc))
        $g.Dispose(); $g = $null
        if ($invMode -eq 'orange') { [ImgFast]::OrangeInvert($dst) }
        $dst.Save($msOut, [System.Drawing.Imaging.ImageFormat]::Png)
        $softR = Decode-Soft ($msOut.ToArray())
        $zhL = if ($langMode -eq 'zh' -or $langMode -eq 'both') { @(Invoke-Ocr $engZh $softR ([double]$sc) (-[double]$pad / $sc)) } else { @() }
        $enL = if (($langMode -eq 'en' -or $langMode -eq 'both') -and $engEn -and ($engEn -ne $engZh)) { @(Invoke-Ocr $engEn $softR ([double]$sc) (-[double]$pad / $sc)) } else { @() }
        $swRoi.Stop()
        [Console]::Out.WriteLine((@{ id = $reqId; ok = $true; ms = [int]$swRoi.ElapsedMilliseconds; lines = $zhL; enLines = $enL } | ConvertTo-Json -Compress -Depth 5))
      } finally {
        if ($softR) { $softR.Dispose() }
        $msOut.Dispose()
        if ($g) { $g.Dispose() }
        $dst.Dispose()
        $src.Dispose()
        $msIn.Dispose()
      }
    } elseif ($req.mode -eq 'file') {
      $p = [string]$req.path
      if (-not (Test-Path -LiteralPath $p)) { throw "找不到截图文件" }
      $bmp = [System.Drawing.Bitmap]::new($p)
      $ms = [System.IO.MemoryStream]::new()
      try {
        $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
        $out = Run-OcrOnPngBytes ($ms.ToArray())
        $out.id = $reqId
        [Console]::Out.WriteLine(($out | ConvertTo-Json -Compress -Depth 5))
      } finally {
        $ms.Dispose()
        $bmp.Dispose()
      }
    } elseif ($req.mode -eq 'screen') {
      $x = [int]$req.x; $y = [int]$req.y; $w = [int]$req.w; $h = [int]$req.h
      if ($w -lt 100 -or $h -lt 100) { throw "无效截屏区域" }
      $bmp = [System.Drawing.Bitmap]::new($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $ms = [System.IO.MemoryStream]::new()
      try {
        $g.CopyFromScreen($x, $y, 0, 0, [System.Drawing.Size]::new($w, $h), [System.Drawing.CopyPixelOperation]::SourceCopy)
        $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
        $out = Run-OcrOnPngBytes ($ms.ToArray())
        $out.id = $reqId
        [Console]::Out.WriteLine(($out | ConvertTo-Json -Compress -Depth 5))
      } finally {
        $ms.Dispose()
        $g.Dispose()
        $bmp.Dispose()
      }
    } else {
      throw "未知识屏模式"
    }
  } catch {
    $msg = $_.Exception.Message
    [Console]::Out.WriteLine((@{ id = $reqId; ok = $false; error = $msg } | ConvertTo-Json -Compress))
  }
  [Console]::Out.Flush()
}
`;

let worker = null;
let readyPromise = null;
let workerPsFile = null;
const pending = new Map();
let nextReqId = 1;
let idleTimer = null;
let queue = Promise.resolve();

function resetIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => dispose(), 5 * 60 * 1000);
}

function removeWorkerPsFile() {
  if (workerPsFile) {
    try { fs.rmSync(workerPsFile, { force: true }); } catch {}
    workerPsFile = null;
  }
}

function cleanupWorker(err, targetWorker) {
  clearTimeout(idleTimer);
  const items = [...pending.values()];
  pending.clear();
  for (const p of items) p.reject(err || new Error('OCR worker exited'));
  if (!targetWorker || worker === targetWorker) {
    worker = null;
    readyPromise = null;
    removeWorkerPsFile();
  }
}

// R322：这台电脑能不能认简体中文。ok=识字功能能启动，zh=有简体中文；fresh=玩家刚装好，重新启动再查
let workerLang = '';
async function check(fresh) {
  if (fresh && worker && !pending.size) dispose();
  let timer;
  try {
    await Promise.race([ensureWorker(), new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('启动超时')), 20000); })]);
    resetIdle();
    return { ok: true, zh: /^zh-(Hans|CN)/i.test(workerLang) };
  } catch (e) { return { ok: /OCR 语言包/.test(e?.message || ''), zh: false }; } finally { clearTimeout(timer); }
}

function ensureWorker() {
  if (worker && !worker.killed && readyPromise) return readyPromise;
  readyPromise = new Promise((resolve, reject) => {
    workerPsFile = path.join(os.tmpdir(), `mdo-ocr-worker-${process.pid}.ps1`);
    fs.writeFileSync(workerPsFile, '\ufeff' + PS_WORKER, 'utf8');
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', workerPsFile], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    worker = child;
    let bootResolved = false;
    let stderr = '';
    child.stderr.on('data', d => { stderr += d.toString(); });
    const rl = readline.createInterface({ input: child.stdout, crlfDelay: Infinity });
    rl.on('line', line => {
      if (worker !== child) return;
      const s = line.trim();
      if (!s) return;
      let msg;
      try { msg = JSON.parse(s); } catch { return; }
      if (!bootResolved && msg.ready) {
        bootResolved = true;
        workerLang = String(msg.lang || '');
        resolve();
        return;
      }
      if (!bootResolved && msg.ok === false) {
        bootResolved = true;
        reject(new Error(msg.error || 'OCR init failed'));
        return;
      }
      if (msg.id == null) return;
      const cur = pending.get(msg.id);
      if (cur) {
        pending.delete(msg.id);
        cur.resolve(msg);
      }
    });
    child.on('exit', code => {
      const err = new Error(stderr.trim() || `OCR worker exited (${code})`);
      if (!bootResolved) {
        bootResolved = true;
        reject(err);
      }
      cleanupWorker(err, child);
    });
    child.on('error', err => {
      if (!bootResolved) {
        bootResolved = true;
        reject(err);
      }
      cleanupWorker(err, child);
    });
  });
  return readyPromise;
}

function runRequest(payload, timeoutMs = 15000) {
  const task = queue.then(async () => {
    await ensureWorker();
    resetIdle();
    const id = nextReqId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        dispose();
        reject(new Error('OCR 识别超时'));
      }, timeoutMs);
      const wrappedResolve = res => {
        clearTimeout(timer);
        if (res && res.ok) {
          if (res.lines && !Array.isArray(res.lines)) res.lines = [res.lines];
          if (res.enLines && !Array.isArray(res.enLines)) res.enLines = [res.enLines];
        }
        if (res && res.ok && res.packBand) {
          try { res.visualSlots = packVisual.matchPackBand(res.packBand, res.width, res.height, res.lines); } catch {}
          delete res.packBand;
        }
        resolve(res);
      };
      const wrappedReject = err => { clearTimeout(timer); reject(err); };
      pending.set(id, { resolve: wrappedResolve, reject: wrappedReject });
      worker.stdin.write(JSON.stringify({ ...payload, id }) + '\n', 'utf8');
    });
  });
  queue = task.catch(() => {});
  return task;
}

function scanPngBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 64) {
    return Promise.resolve({ ok: false, error: '无效截图数据' });
  }
  return runRequest({ mode: 'pngBase64', b64: buf.toString('base64') });
}

function readPlain(buf) {
  return runRequest({ mode: 'plain', b64: buf.toString('base64') }, 12000);
}

function readRoi(buf, opts) {
  if (!Buffer.isBuffer(buf) || buf.length < 32) return Promise.resolve({ ok: false, error: '无效局部截图' });
  const o = opts && typeof opts === 'object' ? opts : {};
  const invert = o.invert === 'orange' ? 'orange' : 'none';
  const lang = (o.lang === 'zh' || o.lang === 'en') ? o.lang : 'both';
  return runRequest({ mode: 'roi', b64: buf.toString('base64'), invert, lang }, 12000);
}

function scanScreen(bounds) {
  const b = bounds || {};
  return runRequest({
    mode: 'screen',
    x: Math.round(Number(b.x) || 0),
    y: Math.round(Number(b.y) || 0),
    w: Math.round(Number(b.width) || 0),
    h: Math.round(Number(b.height) || 0),
  });
}

function scanFile(filePath) {
  return runRequest({ mode: 'file', path: String(filePath || '') });
}

function dispose() {
  clearTimeout(idleTimer);
  const w = worker;
  cleanupWorker(new Error('OCR worker disposed'), w);
  if (w && !w.killed) {
    try { w.stdin.end(); } catch {}
    try { w.kill(); } catch {}
  }
}

module.exports = { scanPngBuffer, scanScreen, scanFile, readPlain, readRoi, check, busy: () => pending.size > 0, // 返回这次是不是新启动的
  warm: () => { const fresh = !worker; return ensureWorker().then(() => { resetIdle(); return fresh; }, () => false); }, dispose };
