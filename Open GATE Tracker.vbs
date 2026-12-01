Set sh = CreateObject("WScript.Shell")
app = "C:\Users\ASUS\Documents\Codex\2026-11-30\he\outputs\gate-2027-tracker"
If Not apiReady(4173) And Not apiReady(4175) Then
  sh.Run "node.exe """ & app & "\server.js""", 0, False
  WScript.Sleep 1500
End If
sh.Run "http://127.0.0.1:4173/", 1, False

Function apiReady(p)
  On Error Resume Next
  Set req = CreateObject("WinHttp.WinHttpRequest.5.1")
  req.SetTimeouts 300, 300, 700, 700
  req.Open "GET", "http://127.0.0.1:" & p & "/api/status", False
  req.Send
  apiReady = (Err.Number = 0 And req.Status = 200)
  Err.Clear
  On Error GoTo 0
End Function
