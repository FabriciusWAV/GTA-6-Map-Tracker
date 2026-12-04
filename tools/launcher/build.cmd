@echo off
rem Builds "Start VI Map Tracker.exe" in the map folder from tools\launcher\Start.cs
set CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe
if not exist "%CSC%" set CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe
"%CSC%" /nologo /target:exe /optimize+ /out:"%~dp0..\..\Start VI Map Tracker.exe" "%~dp0Start.cs"
