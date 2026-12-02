// Windows Hello check (face, fingerprint or PIN — whatever is set up on this PC).
// Uses Windows' own UserConsentVerifier via PowerShell, so no extra native modules.
const { execFile } = require('child_process');

const PS = `Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Security.Credentials.UI.UserConsentVerifier,Windows.Security.Credentials.UI,ContentType=WindowsRuntime]
$m=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'})[0]
function Await($op,$t){$task=$m.MakeGenericMethod($t).Invoke($null,@($op));$task.Wait();$task.Result}
$a = Await ([Windows.Security.Credentials.UI.UserConsentVerifier]::CheckAvailabilityAsync()) ([Windows.Security.Credentials.UI.UserConsentVerifierAvailability])
if ("$a" -ne 'Available') { "UNAVAILABLE:$a"; exit }
$r = Await ([Windows.Security.Credentials.UI.UserConsentVerifier]::RequestVerificationAsync('Jarvis: confirm it is you')) ([Windows.Security.Credentials.UI.UserConsentVerificationResult])
"RESULT:$r"`;

let lastOk = 0;
function verify(minutes = 15) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve({ ok: true, note: 'not Windows' });
    if (Date.now() - lastOk < minutes * 60000) return resolve({ ok: true, note: 'recently verified' });
    const enc = Buffer.from(PS, 'utf16le').toString('base64');
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', enc], { windowsHide: true, timeout: 120000 }, (err, out) => {
      const s = String(out || '').trim();
      if (s.includes('UNAVAILABLE:')) return resolve({ ok: true, note: 'Windows Hello not set up on this PC' });
      if (s.includes('RESULT:Verified')) { lastOk = Date.now(); return resolve({ ok: true, note: 'verified' }); }
      resolve({ ok: false, note: s.replace(/.*RESULT:/s, '') || (err && err.message) || 'not verified' });
    });
  });
}
module.exports = { verify };
