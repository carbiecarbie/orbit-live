$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$auth = New-Object System.Diagnostics.Process
$auth.StartInfo.FileName = (Resolve-Path 'build\OrbitKey.exe').Path
$auth.StartInfo.UseShellExecute = $false
$auth.StartInfo.RedirectStandardOutput = $true
[void]$auth.Start()
try {
 $null=$auth.WaitForInputIdle(4000)
 Start-Sleep -Milliseconds 300
 $auth.Refresh()
 $win=[System.Windows.Automation.AutomationElement]::FromHandle($auth.MainWindowHandle)
 Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class DialogCheck {
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern IntPtr SendMessage(IntPtr w,int m,IntPtr p,string text);
 [DllImport("user32.dll")]public static extern int GetWindowLong(IntPtr w,int index);
}
"@
 $children=$win.FindAll([System.Windows.Automation.TreeScope]::Descendants,[System.Windows.Automation.Condition]::TrueCondition)
 $edit=($children|Where-Object {$_.Current.ClassName -match '\.EDIT\.'}).Current.NativeWindowHandle
 if(!([DialogCheck]::GetWindowLong($edit,-16) -band 32)){throw 'Not masked'}
 [void][DialogCheck]::SendMessage($edit,12,0,'synthetic-test-credential')
 $save=($children|Where-Object {$_.Current.Name -eq 'Save key'}).Current.NativeWindowHandle
 if(!$save){throw 'Save unavailable'}
 [void][DialogCheck]::SendMessage($save,245,0,$null)
 if (!$auth.WaitForExit(4000)) {throw 'Save timed out'}
 if ($auth.StandardOutput.ReadToEnd().Trim() -ne 'synthetic-test-credential') {throw 'Incorrect local pipe'}
 Write-Output 'PASS masked native test dialog and private pipe'
} finally { if (!$auth.HasExited) { $auth.Kill() };$auth.Dispose() }
