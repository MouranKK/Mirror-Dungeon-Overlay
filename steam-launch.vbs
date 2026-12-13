' Steam launch wrapper: start the overlay, then wait for the game hidden (wscript is GUI, no console window).
Set sh = CreateObject("WScript.Shell")
If WScript.Arguments.Count < 2 Then WScript.Quit 1
sh.Run """" & WScript.Arguments(0) & """", 0, False
cmd = ""
For i = 1 To WScript.Arguments.Count - 1
  a = WScript.Arguments(i)
  If InStr(a, " ") > 0 Then a = """" & a & """"
  cmd = cmd & a & " "
Next
sh.Run Trim(cmd), 0, True