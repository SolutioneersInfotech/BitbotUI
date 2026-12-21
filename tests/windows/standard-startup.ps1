$ErrorActionPreference = 'Stop'
$env:CAROOT = Join-Path $env:RUNNER_TEMP 'tradeastra-test-ca'
$env:LOCALAPPDATA = Join-Path $env:RUNNER_TEMP 'tradeastra-test-local'
$env:TA_DEV_PORT = '3443'
$env:TA_API_TARGET = 'http://127.0.0.1:3000'
Remove-Item Env:TA_DEV_TLS_KEY_FILE, Env:TA_DEV_TLS_CERT_FILE -ErrorAction SilentlyContinue
# Bootstrap only this ephemeral runner's CA into LocalMachine Root to avoid the
# interactive CurrentUser trust prompt. Normal developer setup uses mkcert -install.
if (!(Test-Path (Join-Path $env:CAROOT 'rootCA.pem'))) {
 & $env:TA_MKCERT_BIN -key-file "$env:RUNNER_TEMP\bootstrap-key.pem" -cert-file "$env:RUNNER_TEMP\bootstrap.pem" 127.0.0.1
 if ($LASTEXITCODE -ne 0) { throw 'mkcert CA bootstrap failed' }
 Import-Certificate -FilePath (Join-Path $env:CAROOT 'rootCA.pem') -CertStoreLocation Cert:\LocalMachine\Root | Out-Null
}
npm run tls:setup
if ($LASTEXITCODE -ne 0) { throw 'TLS setup failed' }
$key = Join-Path $env:LOCALAPPDATA 'TradeAstra\tls\127.0.0.1-key.pem'
$cert = Join-Path $env:LOCALAPPDATA 'TradeAstra\tls\127.0.0.1.pem'
$before = (Get-FileHash $key -Algorithm SHA256).Hash
npm run tls:setup
if ($LASTEXITCODE -ne 0 -or (Get-FileHash $key -Algorithm SHA256).Hash -ne $before) { throw 'TLS setup is not idempotent' }
$backend = $null; $dev = $null
try {
 $backend = Start-Process node -ArgumentList 'tests/windows/proxy-backend.mjs' -PassThru -RedirectStandardOutput "$env:RUNNER_TEMP\proxy.log" -RedirectStandardError "$env:RUNNER_TEMP\proxy-error.log"
 $dev = Start-Process cmd.exe -ArgumentList '/c npm run dev' -PassThru -RedirectStandardOutput "$env:RUNNER_TEMP\standard.log" -RedirectStandardError "$env:RUNNER_TEMP\standard-error.log"
 $ready = $false
 for ($i = 0; $i -lt 80; $i++) {
  try { $r = Invoke-WebRequest 'https://127.0.0.1:3443/' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { $ready = $true; break } } catch { Start-Sleep -Milliseconds 500 }
 }
 if (!$ready) { Get-Content "$env:RUNNER_TEMP\standard.log", "$env:RUNNER_TEMP\standard-error.log"; throw 'Trusted HTTPS startup failed' }
 $denied = $false
 try { Invoke-WebRequest ('https://127.0.0.1:3443/@fs/'+$key.Replace('\','/')) -UseBasicParsing -TimeoutSec 5 | Out-Null } catch { if ([int]$_.Exception.Response.StatusCode -eq 403) { $denied = $true } else { throw } }
 if (!$denied) { throw 'Private TLS key path must not be served by Vite' }
 $p = Invoke-RestMethod 'https://127.0.0.1:3443/api/transport-probe' -Headers @{Origin='https://127.0.0.1:3443'; 'X-CSRF-Token'='synthetic-proof'} -TimeoutSec 5
 if ($p.host -ne '127.0.0.1:3443' -or $p.origin -ne 'https://127.0.0.1:3443' -or $p.forwarded -or !$p.csrf) { throw 'Proxy header isolation failed' }
 $ws = New-Object System.Net.WebSockets.ClientWebSocket
 try {
  $cts = [System.Threading.CancellationTokenSource]::new(5000)
  $ws.ConnectAsync([Uri]'wss://127.0.0.1:3443/ws/transport-probe', $cts.Token).GetAwaiter().GetResult()
  $buffer = New-Object byte[] 32
  $received = $ws.ReceiveAsync([ArraySegment[byte]]::new($buffer),$cts.Token).GetAwaiter().GetResult()
  if ([Text.Encoding]::UTF8.GetString($buffer,0,$received.Count) -ne 'ready') { throw 'WebSocket proxy failed' }
 } finally { $ws.Abort(); $ws.Dispose() }
 Write-Output 'PASS: actual Windows npm dev, OS-trusted HTTPS, idempotent external TLS, same-origin API/WS proxy'
} finally {
 foreach ($p in @($dev,$backend)) { if ($null -ne $p) { taskkill /PID $p.Id /T /F 2>$null | Out-Null } }
}
