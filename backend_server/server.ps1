$file = "C:\Users\admin\Desktop\BookWorld\backend_server\data\books.txt"
$srv = New-Object System.Net.HttpListener
$srv.Prefixes.Add("http://localhost:8080/")
$srv.Start()
Write-Host "Server running at http://localhost:8080/api/books" -ForegroundColor Green

while ($srv.IsListening) {
    $ctx = $srv.GetContext()
    $res = $ctx.Response
    $res.Headers.Add("Access-Control-Allow-Origin", "*")
    $res.ContentType = "application/json; charset=utf-8"

    $list = @()
    foreach ($line in Get-Content $file -Encoding UTF8) {
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
      $id, $t, $a, $g, $d, $c = $line.Split([char]124)
        if ($t) {
            $list += @{ id=[int]($id -replace '\D',''); title=$t; author="$a"; genre="$g"; description="$d"; cover="$c" }
        }
    }
    $out = ConvertTo-Json -InputObject @($list) -Compress
    $buf = [Text.Encoding]::UTF8.GetBytes($out)
    $res.ContentLength64 = $buf.Length
    $res.OutputStream.Write($buf, 0, $buf.Length)
    $res.Close()
}

