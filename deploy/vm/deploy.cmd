@echo off
rem Upload the built demo to the VM and (re)start it. Run build.cmd first. Reads vm.env.
rem Asks once for your SSH key passphrase. Touches only /opt/ctrlvalue and ctrlvalue.service.
setlocal
cd /d "%~dp0"
if not exist vm.env (echo Copy vm.env.example to vm.env and fill it in first. & exit /b 1)
if not exist dist\api\CtrlValue.Api.dll (echo Run build.cmd first. & exit /b 1)
if not exist dist\web\index.html (echo Run build.cmd first. & exit /b 1)
for /f "usebackq eol=# tokens=1,* delims==" %%a in ("vm.env") do set "%%a=%%b"
set REMOTE=set -e; mkdir -p /opt/ctrlvalue; cd /opt/ctrlvalue; rm -rf app.new; mkdir app.new; tar -x --no-same-owner -C app.new; rm -rf app.old; if [ -d app ]; then mv app app.old; fi; mv app.new app; bash app/install.sh
echo Ready to deploy. Have your SSH key passphrase ready: the VM drops the connection after about 2 minutes.
pause
tar -cf - docker-compose.yml nginx.conf ctrlvalue.service vm.env ctrlvalue.sh load-secrets.sh install.sh backup.sh restore-test.sh -C dist api web | ssh -i "%SSH_KEY%" -o ServerAliveInterval=30 %SSH_TARGET% "sudo bash -c '%REMOTE%'"
if errorlevel 1 (echo Deploy failed. & exit /b 1)
echo Deploy finished.
