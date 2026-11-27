$file = "C:\Users\admin\Desktop\BookWorld\backend_server\data\books.txt"
$srv = New-Object System.Net.HttpListener
$srv.Prefixes.Add("http://localhost:8080/")
$srv.Start()
Write-Host "Server running at http://localhost:8080/api/books" -ForegroundColor Green

while ($srv.IsListening) {
    $ctx = $srv.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response
    $res.Headers.Add("Access-Control-Allow-Origin", "*")
    $res.Headers.Add("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
    $res.Headers.Add("Access-Control-Allow-Headers", "*")
    $res.ContentType = "application/json; charset=utf-8"

    $path = $req.Url.AbsolutePath
    $m = $req.HttpMethod
    $status = 200
    $out = "[]"

    $list = @()
    foreach ($line in Get-Content $file -Encoding UTF8) {
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        $id, $t, $a, $g, $d, $c = $line.Split([char]124)
        if ($t) {
            $list += [PSCustomObject]@{ id=[int]($id -replace '\D',''); title=$t; author="$a"; genre="$g"; description="$d"; cover="$c" }
        }
    }

    if ($m -eq "OPTIONS") {
        $out = "{}"
    }
    elseif ($path -eq "/api/books" -and $m -eq "GET") {
        $out = ConvertTo-Json -InputObject @($list) -Compress
    }
    elseif ($path -eq "/api/books" -and $m -eq "POST") {
        $sr = New-Object IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)
        $d = $sr.ReadToEnd() | ConvertFrom-Json
        $nid = 1
        if ($list.Count -gt 0) { $nid = ($list | Measure-Object id -Maximum).Maximum + 1 }
        $nb = [PSCustomObject]@{ id=$nid; title="$($d.title)"; author="$($d.author)"; genre="$($d.genre)"; description="$($d.description)"; cover="$($d.cover)" }
        $list += $nb
        $lines = foreach ($b in $list) { "$($b.id)|$($b.title -replace '\|',' ')|$($b.author -replace '\|',' ')|$($b.genre -replace '\|',' ')|$($b.description -replace '\|',' ')|$($b.cover -replace '\|',' ')" }
        $lines | Set-Content $file -Encoding UTF8
        $status = 201
        $out = ConvertTo-Json -InputObject $nb -Compress
    }
    elseif ($path -match '^/api/books/(\d+)$') {
        $id = [int]$matches[1]
        if ($m -eq "GET") {
            $found = $list | Where-Object { $_.id -eq $id } | Select-Object -First 1
            if ($found) { $out = ConvertTo-Json -InputObject $found -Compress } else { $status = 404; $out = '{"error":"Not found"}' }
        }
        elseif ($m -eq "PUT") {
            $sr = New-Object IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)
            $d = $sr.ReadToEnd() | ConvertFrom-Json
            $found = $list | Where-Object { $_.id -eq $id } | Select-Object -First 1
            if ($found) {
                $found.title = "$($d.title)"; $found.author = "$($d.author)"; $found.genre = "$($d.genre)"; $found.description = "$($d.description)"
                if ($d.cover) { $found.cover = "$($d.cover)" }
                $lines = foreach ($b in $list) { "$($b.id)|$($b.title -replace '\|',' ')|$($b.author -replace '\|',' ')|$($b.genre -replace '\|',' ')|$($b.description -replace '\|',' ')|$($b.cover -replace '\|',' ')" }
                $lines | Set-Content $file -Encoding UTF8
                $out = ConvertTo-Json -InputObject $found -Compress
            } else { $status = 404; $out = '{"error":"Not found"}' }
        }
        elseif ($m -eq "DELETE") {
            $nb = @($list | Where-Object { $_.id -ne $id })
            $lines = foreach ($b in $nb) { "$($b.id)|$($b.title -replace '\|',' ')|$($b.author -replace '\|',' ')|$($b.genre -replace '\|',' ')|$($b.description -replace '\|',' ')|$($b.cover -replace '\|',' ')" }
            $lines | Set-Content $file -Encoding UTF8
            $out = '{"status":"deleted"}'
        }
    }

    $res.StatusCode = $status
    $buf = [Text.Encoding]::UTF8.GetBytes($out)
    $res.ContentLength64 = $buf.Length
    $res.OutputStream.Write($buf, 0, $buf.Length)
    $res.Close()
}
