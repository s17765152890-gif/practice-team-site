$site = Split-Path -Parent $MyInvocation.MyCommand.Path
$node = "C:\Users\wn_da\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
$python = "C:\Users\wn_da\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"

Start-Process -FilePath $node -ArgumentList "edit-server.js" -WorkingDirectory $site -WindowStyle Hidden
Start-Process -FilePath $python -ArgumentList "-m", "http.server", "8787", "--bind", "127.0.0.1" -WorkingDirectory $site -WindowStyle Hidden
Start-Process "http://127.0.0.1:8787"

Write-Host "Preview: http://127.0.0.1:8787"
Write-Host "Save API: http://127.0.0.1:8788/save"
