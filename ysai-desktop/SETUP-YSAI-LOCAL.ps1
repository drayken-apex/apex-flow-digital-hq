param(
  [switch]$SelfTest,
  [string]$OwnerEmail = "drayken@apexflowsolutions.org",
  [string]$OwnerPhone = ""
)
$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest
function New-Secret([int]$Bytes=32) {
  $buf=New-Object byte[] $Bytes
  $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
  try {$rng.GetBytes($buf)} finally {$rng.Dispose()}
  return [BitConverter]::ToString($buf).Replace("-","").ToLowerInvariant()
}
if($OwnerEmail -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$'){throw "Invalid owner email"}
if($OwnerPhone -and $OwnerPhone -notmatch '^\+[1-9][0-9]{7,14}$'){throw "Owner phone must use +1 international format"}
$root=Split-Path -Parent $PSScriptRoot
$core=Join-Path $root "apex-core"
$required=@("000_roles.sql","001_apex_core.sql","002_yui_memory_portable.sql","003_developer_registry.sql","004_developer_changes.sql","005_identity_audit.sql","006_ysai_platform.sql","007_ysas_app_catalog.sql","008_ysai_conversations.sql")
foreach($name in $required){if(!(Test-Path (Join-Path $core "sql\$name"))){throw "Missing migration: $name"}}
if($SelfTest){Write-Host "YSAI self-test PASS: owner email format and required migrations";return}
if($env:OS -ne "Windows_NT"){throw "This installer runs on Windows"}
foreach($tool in @("node","npm","docker")){
  if(-not (Get-Command $tool -ErrorAction SilentlyContinue)){throw "Install $tool before YSAI local setup"}
}
& docker info *> $null
if($LASTEXITCODE -ne 0){throw "Start Docker Desktop before setup"}
$store=Join-Path $env:LOCALAPPDATA "YSAI\LocalCore"
New-Item -ItemType Directory -Path $store -Force | Out-Null
$secretsFile=Join-Path $store "setup.json"
function Protect-LocalFile([string]$Location){
  $account=[Security.Principal.WindowsIdentity]::GetCurrent().Name
  & icacls.exe $Location "/inheritance:r" "/grant:r" "$($account):(F)" "/Q" | Out-Null
  if($LASTEXITCODE -ne 0){throw "Could not secure local YSAI configuration"}
}
if(Test-Path $secretsFile){
  $state=Get-Content $secretsFile -Raw | ConvertFrom-Json
  if(-not $state.databasePassword -or -not $state.bootstrapToken){throw "Existing local credentials are incomplete"}
} else {
  $state=[pscustomobject]@{
    databasePassword=New-Secret 28
    bootstrapToken=New-Secret 48
    ownerEmail=$OwnerEmail
    ownerPhone=$OwnerPhone
    createdAt=(Get-Date).ToString("o")
  }
  $state | ConvertTo-Json | Set-Content -Path $secretsFile -Encoding UTF8
  Protect-LocalFile $secretsFile
}
$container="ysai-local-postgres"
& docker container inspect $container *> $null
if($LASTEXITCODE -ne 0){
  $args=@("run","-d","--name",$container,"--restart","unless-stopped",
    "-e","POSTGRES_USER=ysai","-e","POSTGRES_PASSWORD=$($state.databasePassword)",
    "-e","POSTGRES_DB=ysai_local","-p","127.0.0.1:55432:5432",
    "-v","ysai-local-postgres-data:/var/lib/postgresql/data","pgvector/pgvector:pg16")
  & docker @args | Out-Null
  if($LASTEXITCODE -ne 0){throw "YSAI Postgres setup failed"}
}else{
  & docker start $container *> $null
}
$ready=$false
for($i=0;$i -lt 30;$i++){
  & docker exec $container pg_isready -U ysai -d ysai_local *> $null
  if($LASTEXITCODE -eq 0){$ready=$true;break}
  Start-Sleep -Seconds 2
}
if(-not $ready){throw "YSAI database is not healthy"}
$appliedPath=Join-Path $store "migrations.json"
$applied=@{}
if(Test-Path $appliedPath){
  $previous=Get-Content $appliedPath -Raw | ConvertFrom-Json
  foreach($p in $previous.PSObject.Properties){$applied[$p.Name]=[string]$p.Value}
}
foreach($name in $required){
  $file=Join-Path $core "sql\$name"
  $digest=(Get-FileHash $file -Algorithm SHA256).Hash.ToLowerInvariant()
  if($applied.ContainsKey($name)){
    if($applied[$name] -ne $digest){throw "Migration $name changed; review before applying new SQL"}
    continue
  }
  Write-Host "Applying $name to isolated YSAI database"
  Get-Content -Path $file -Raw | & docker exec -i $container psql -v ON_ERROR_STOP=1 -U ysai -d ysai_local
  if($LASTEXITCODE -ne 0){throw "SQL migration failed: $name"}
  $applied[$name]=$digest
  $applied | ConvertTo-Json | Set-Content $appliedPath -Encoding UTF8
  Protect-LocalFile $appliedPath
}

# Localhost-only SearXNG metasearch: free research, no paid API credentials.
$searxFolder=Join-Path $store "SearXNG"
New-Item -ItemType Directory -Path $searxFolder -Force | Out-Null
$searxSettings=Join-Path $searxFolder "settings.yml"
if(!(Test-Path $searxSettings)){
  $searchSecret=New-Secret 32
  $settings="use_default_settings: true"+[Environment]::NewLine+
    "general:"+[Environment]::NewLine+
    "  instance_name: YSAI Private Research"+[Environment]::NewLine+
    "search:"+[Environment]::NewLine+
    "  safe_search: 1"+[Environment]::NewLine+
    "  formats:"+[Environment]::NewLine+
    "    - html"+[Environment]::NewLine+
    "    - json"+[Environment]::NewLine+
    "server:"+[Environment]::NewLine+
    ('  secret_key: "'+$searchSecret+'"')+[Environment]::NewLine+
    "  limiter: false"+[Environment]::NewLine
  $settings | Set-Content $searxSettings -Encoding UTF8
  Protect-LocalFile $searxSettings
}
& docker container inspect "ysai-local-searxng" *> $null
if($LASTEXITCODE -ne 0){
  $mount="$($searxFolder):/etc/searxng"
  & docker run -d --name "ysai-local-searxng" --restart unless-stopped -p "127.0.0.1:8888:8080" -v $mount -e "SEARXNG_BASE_URL=http://127.0.0.1:8888/" -e "SEARXNG_BIND_ADDRESS=0.0.0.0" "docker.io/searxng/searxng:latest" | Out-Null
  if($LASTEXITCODE -ne 0){Write-Warning "Search service unavailable; Yui will report research errors."}
}else{
  & docker start "ysai-local-searxng" *> $null
}
$env:YSAI_SEARXNG_URL="http://127.0.0.1:8888"
$modelName=$null
try{
  $models=Invoke-RestMethod "http://127.0.0.1:11434/api/tags" -TimeoutSec 4
  $available=@($models.models | ForEach-Object {$_.name} | Where-Object {$_ -and $_ -notlike "*cloud*"})
  foreach($preferred in @("qwen3.5:4b","qwen3:4b","qwen2.5-coder:7b")){
    if($available -contains $preferred){$modelName=$preferred;break}
  }
  if(-not $modelName -and $available.Count -gt 0){$modelName=[string]$available[0]}
}catch{}
$env:DATABASE_URL="postgresql://ysai:$($state.databasePassword)@127.0.0.1:55432/ysai_local"
$env:APEX_DB_SSL="disable"
$env:APEX_ENV="development"
$env:APEX_CORE_PORT="8787"
$env:APEX_OWNER_EMAIL=[string]$state.ownerEmail
$env:APEX_OWNER_BOOTSTRAP_TOKEN=[string]$state.bootstrapToken
$env:APEX_ALLOW_LOVABLE_GATEWAY="false"
$env:APEX_INFERENCE_API_KEY=""
$env:LOVABLE_API_KEY=""
$env:APEX_PROJECT_PATH=$root
$env:APEX_PROJECT_BRANCH="ysai/unified-runtime-integration"
$env:APEX_PROJECT_WRITE_PATHS="ysai-desktop,apex-core/src,apex-core/test,apex-core/sql,docs"
if($modelName){
  $env:APEX_INFERENCE_URL="http://127.0.0.1:11434/v1"
  $env:APEX_INFERENCE_MODEL=$modelName
  Write-Host "Selected local installed inference model: $modelName"
}else{
  $env:APEX_INFERENCE_URL=""
  Write-Warning "No installed local inference model found. Chat requires a locally installed compatible model."
}
Push-Location $core
try{
  & npm ci --no-audit --no-fund
  if($LASTEXITCODE -ne 0){throw "Core dependency install failed"}
  & npm run typecheck
  if($LASTEXITCODE -ne 0){throw "Core typecheck failed"}
}finally{Pop-Location}
$server=Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run start" -WorkingDirectory $core -PassThru
Write-Host "Launched isolated YSAI Core. PID: $($server.Id)"
$desktop=Join-Path $PSScriptRoot "OPEN-YSAI-DESKTOP.cmd"
if(Test-Path $desktop){Start-Process -FilePath $desktop -WorkingDirectory $PSScriptRoot}
try{
  Set-Clipboard -Value ([string]$state.bootstrapToken)
  Write-Host "Temporary owner credential copied to clipboard. Paste it into Connection, then clear the clipboard." -ForegroundColor Yellow
}catch{Write-Warning "Could not copy owner credential; read it from your protected local setup file"}
if($modelName){
  Write-Host "Preparing free isolated coding-exam runtime..."
  & docker image inspect node:22-alpine *> $null
  if($LASTEXITCODE -ne 0){
    & docker pull node:22-alpine
    if($LASTEXITCODE -ne 0){Write-Warning "Could not acquire coding sandbox; exam will report as blocked."}
  }
  Push-Location $core
  try{
    Write-Host "Testing the installed AI model: factual reasoning, short-context memory, source-grounded research and executable coding."
    & npm run exam
    if($LASTEXITCODE -ne 0){Write-Warning "Model exam did not fully pass. Review apex-core/reports/ysai-exam.json before relying on Yui for critical work."}
  }finally{Pop-Location}
}
Write-Host "Core: http://127.0.0.1:8787"
Write-Host "Owner access is bootstrap-only until a real Google or phone identity is verified."
