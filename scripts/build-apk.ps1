#requires -version 5.1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Find-Jdk {
  if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) { return $env:JAVA_HOME }
  $candidates = @(
    'C:\Program Files\Android\Android Studio\jbr',
    (Join-Path $env:LOCALAPPDATA 'Programs\Android Studio\jbr'),
    'C:\Users\Lenovo\AppData\Local\Temp\acremote-build\jdk\jdk-17.0.21.1+2'
  )
  foreach ($c in $candidates) {
    if (Test-Path (Join-Path $c 'bin\java.exe')) { return $c }
  }
  throw '找不到 JDK 17，请设置 JAVA_HOME'
}

function Find-Sdk {
  if ($env:ANDROID_HOME -and (Test-Path $env:ANDROID_HOME)) { return $env:ANDROID_HOME }
  $candidates = @(
    (Join-Path $env:LOCALAPPDATA 'Android\Sdk'),
    'C:\Users\Lenovo\AppData\Local\Temp\acremote-build\sdk'
  )
  foreach ($c in $candidates) {
    if (Test-Path (Join-Path $c 'platforms')) { return $c }
  }
  throw '找不到 Android SDK，请设置 ANDROID_HOME'
}

$env:JAVA_HOME = Find-Jdk
$env:ANDROID_HOME = Find-Sdk
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME

# esbuild 在系统临时目录偶尔会被安全软件拒绝删除，改用项目内临时目录
$tmp = Join-Path $root '.tmp'
New-Item -ItemType Directory -Path $tmp -Force | Out-Null
$env:TEMP = $tmp
$env:TMP = $tmp

Write-Host "JDK: $env:JAVA_HOME"
Write-Host "SDK: $env:ANDROID_HOME"

npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'web build failed' }

npx.cmd cap sync android
if ($LASTEXITCODE -ne 0) { throw 'cap sync failed' }

$gradle = Join-Path $root 'android\gradlew.bat'
if (Test-Path $gradle) {
  & $gradle -p android assembleDebug
} else {
  $local = 'C:\Users\Lenovo\AppData\Local\Temp\acremote-build\gradle-8.2\bin\gradle.bat'
  if (-not (Test-Path $local)) { throw '找不到 gradlew.bat 或本机 gradle' }
  & $local -p android assembleDebug
}
if ($LASTEXITCODE -ne 0) { throw 'gradle build failed' }

$apk = Join-Path $root 'android\app\build\outputs\apk\debug\app-debug.apk'
Write-Host ''
Write-Host "APK: $apk" -ForegroundColor Green
Write-Host '安装： adb install -r "' + $apk + '"'
Write-Host '隧道： adb reverse tcp:8787 tcp:8787'
