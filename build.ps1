# Baut aus content/ alle Seiten: Startseite, Test, lernen/*.html, themen/*.html, pfade/*.html, assets/nodes.js und assets/fragen.js.
# Aufruf (PowerShell): powershell -ExecutionPolicy Bypass -File build.ps1

param([switch]$Lax)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$utf8 = New-Object System.Text.UTF8Encoding($false)
$STAND_DEFAULT = 'Oktober 2026'

function Read-Utf8($p) { [System.IO.File]::ReadAllText($p, [System.Text.Encoding]::UTF8) }
function Write-Utf8($p, $t) {
  $dir = Split-Path -Parent $p
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force $dir | Out-Null }
  [System.IO.File]::WriteAllText($p, $t, $utf8)
}
function Esc($s) {
  if ($null -eq $s) { return '' }
  return $s.Replace('&', '&amp;').Replace('<', '&lt;').Replace('>', '&gt;').Replace('"', '&quot;')
}
function JsStr($s) {
  if ($null -eq $s) { $s = '' }
  $s = $s.Replace('\', '\\').Replace('"', '\"').Replace("`r", '').Replace("`n", '\n').Replace("`t", '\t')
  return '"' + $s + '"'
}
function Slug($s) {
  $s = $s.ToLower().Replace([string][char]0xE4, 'ae').Replace([string][char]0xF6, 'oe').Replace([string][char]0xFC, 'ue').Replace([string][char]0xDF, 'ss')
  return ([regex]::Replace($s, '[^a-z0-9]+', '-')).Trim('-')
}

$linkEval = [System.Text.RegularExpressions.MatchEvaluator] {
  param($m)
  $text = $m.Groups[1].Value
  $url = $m.Groups[2].Value
  if ($url.StartsWith('thema:')) {
    return '<a class="int" href="' + $url.Substring(6) + '.html">' + $text + '</a>'
  }
  return '<a class="ext" href="' + $url + '" target="_blank" rel="noopener noreferrer">' + $text + '</a>'
}

function Inline($s) {
  $s = Esc $s
  $s = [regex]::Replace($s, '(\d) %', "`$1$([char]0xA0)%")  # Zahl und Prozentzeichen nicht trennen
  $s = [regex]::Replace($s, '`([^`]+)`', '<code>$1</code>')
  $s = [regex]::Replace($s, '\*\*(.+?)\*\*', '<strong>$1</strong>')
  $s = [regex]::Replace($s, '(?<![\*\w])\*(?!\s)([^*]+?)(?<!\s)\*(?![\*\w])', '<em>$1</em>')
  $s = [regex]::Replace($s, '\[([^\]]+)\]\(([^)]+)\)', $linkEval)
  return $s
}
function Plain($s) {
  $s = [regex]::Replace($s, '(\d) %', "`$1$([char]0xA0)%")
  $s = [regex]::Replace($s, '\[([^\]]+)\]\(([^)]+)\)', '$1')
  $s = $s.Replace('**', '').Replace('`', '')
  $s = [regex]::Replace($s, '(?<![\*\w])\*(?!\s)([^*]+?)(?<!\s)\*(?![\*\w])', '$1')
  return $s
}

function Render-Blocks($lines) {
  $out = New-Object System.Text.StringBuilder
  $i = 0
  $n = $lines.Count
  while ($i -lt $n) {
    $l = $lines[$i]
    if ($l.Trim() -eq '') { $i++; continue }

    if ($l -match '^\|') {
      $rows = @()
      while ($i -lt $n -and $lines[$i] -match '^\|') { $rows += $lines[$i]; $i++ }
      $cells = @()
      foreach ($r in $rows) {
        if ($r -match '^\|\s*:?-{2,}') { continue }
        $c = $r.Trim().Trim('|').Split('|') | ForEach-Object { $_.Trim() }
        $cells += , @($c)
      }
      [void]$out.Append('<div class="table-wrap"><table><thead><tr>')
      foreach ($c in $cells[0]) { [void]$out.Append('<th>' + (Inline $c) + '</th>') }
      [void]$out.Append('</tr></thead><tbody>')
      for ($k = 1; $k -lt $cells.Count; $k++) {
        [void]$out.Append('<tr>')
        foreach ($c in $cells[$k]) { [void]$out.Append('<td>' + (Inline $c) + '</td>') }
        [void]$out.Append('</tr>')
      }
      [void]$out.Append('</tbody></table></div>' + "`n")
      continue
    }

    if ($l -match '^\? ') {
      # Kurztest: "? Frage", "+ richtig", "- falsch", "= Begründung"
      while ($i -lt $n -and ($lines[$i] -match '^\? ' -or $lines[$i].Trim() -eq '')) {
        if ($lines[$i].Trim() -eq '') { $i++; continue }
        [void]$out.Append('<div class="quiz" role="group"><p class="quiz__q">' + (Inline ($lines[$i] -replace '^\? ', '')) + '</p>')
        $i++
        while ($i -lt $n -and $lines[$i] -match '^[+-] ') {
          $ok = $(if ($lines[$i].StartsWith('+')) { '1' } else { '0' })
          [void]$out.Append('<button type="button" class="quiz__a" data-ok="' + $ok + '">' + (Inline ($lines[$i].Substring(2))) + '</button>')
          $i++
        }
        if ($i -lt $n -and $lines[$i] -match '^= ') {
          [void]$out.Append('<p class="quiz__why" aria-live="polite" hidden>' + (Inline ($lines[$i].Substring(2))) + '</p>')
          $i++
        }
        [void]$out.Append('</div>' + "`n")
      }
      continue
    }

    if ($l -match '^- \[[ xX]\] ') {
      [void]$out.Append('<ul class="checklist">')
      $idx = 0
      while ($i -lt $n -and $lines[$i] -match '^- \[[ xX]\] ') {
        $t = $lines[$i] -replace '^- \[[ xX]\] ', ''
        [void]$out.Append('<li><label><input type="checkbox" autocomplete="off"><span>' + (Inline $t) + '</span></label></li>')
        $idx++; $i++
      }
      [void]$out.Append('</ul>' + "`n")
      continue
    }

    if ($l -match '^- ') {
      [void]$out.Append('<ul>')
      while ($i -lt $n -and $lines[$i] -match '^- ') {
        [void]$out.Append('<li>' + (Inline ($lines[$i] -replace '^- ', '')) + '</li>')
        $i++
      }
      [void]$out.Append('</ul>' + "`n")
      continue
    }

    if ($l -match '^\d+\. ') {
      [void]$out.Append('<ol>')
      while ($i -lt $n -and $lines[$i] -match '^\d+\. ') {
        [void]$out.Append('<li>' + (Inline ($lines[$i] -replace '^\d+\. ', '')) + '</li>')
        $i++
      }
      [void]$out.Append('</ol>' + "`n")
      continue
    }

    if ($l -match '^> ') {
      $buf = @()
      while ($i -lt $n -and $lines[$i] -match '^> ?') { $buf += ($lines[$i] -replace '^> ?', ''); $i++ }
      [void]$out.Append('<aside class="note"><p>' + (Inline ($buf -join ' ')) + '</p></aside>' + "`n")
      continue
    }

    $buf = @()
    while ($i -lt $n -and $lines[$i].Trim() -ne '' -and $lines[$i] -notmatch '^(\||- |\d+\. |> |## )') {
      $buf += $lines[$i].Trim(); $i++
    }
    [void]$out.Append('<p>' + (Inline ($buf -join ' ')) + '</p>' + "`n")
  }
  return $out.ToString()
}

# Einfarbiges Liniensymbol, Farbe kommt aus dem CSS
function Icon($d) { return '<span class="ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="' + $d + '"></path></svg></span>' }

# ---------- Bereiche laden ----------
$cfg = (Read-Utf8 (Join-Path $root 'content/bereiche.json')) | ConvertFrom-Json
$bereiche = @{}
foreach ($b in $cfg.bereiche) { $bereiche[$b.id] = $b }

# ---------- Seitenrahmen ----------
$rahmen = Read-Utf8 (Join-Path $root 'content/_rahmen.html')
# Setzt einen Inhalt in den gemeinsamen Rahmen (Kopf, Menü, Fusszeile) und schreibt die Seite.
function Write-Page($ziel, $rootPfad, $id, $titel, $desc, $css, $js, $main) {
  $cssHtml = ($css | Where-Object { $_ } | ForEach-Object { '<link rel="stylesheet" href="{{ROOT}}assets/' + $_ + '.css?v=9">' + "`n" }) -join ''
  $jsHtml = ($js | Where-Object { $_ } | ForEach-Object { '<script src="{{ROOT}}assets/' + $_ + '.js?v=9"></script>' + "`n" }) -join ''
  $h = $rahmen.Replace('{{CSS}}', $cssHtml).Replace('{{JS}}', $jsHtml).Replace('{{MAIN}}', $main.TrimEnd())
  # Aktiven Menüpunkt kennzeichnen
  $nav = $(if ($ziel -match '^(lernen|themen|pfade)/') { 'lernen' } elseif ($id -eq 'test') { 'testen' } elseif ($id -like 'planer*') { 'planer' } elseif ($id -eq 'downloads') { 'vorlagen' } else { '' })
  $h = $h.Replace('data-nav="' + $nav + '"', 'aria-current="' + $(if ($nav -eq 'lernen') { 'true' } else { 'page' }) + '"')
  $h = [regex]::Replace($h, ' data-nav="[a-z]+"', '')
  $h = $h.Replace('{{ID}}', $id).Replace('{{TITEL}}', (Esc $titel)).Replace('{{DESC}}', (Esc $desc)).Replace('{{ROOT}}', $rootPfad)
  if ($h -match '\{\{[A-Z_]+\}\}') { throw "Platzhalter nicht ersetzt in ${ziel}: $($Matches[0])" }
  Write-Utf8 (Join-Path $root $ziel) $h
}

# ---------- Themen laden ----------
$topics = @()
Get-ChildItem (Join-Path $root 'content/themen') -Filter *.md | ForEach-Object {
  $raw = (Read-Utf8 $_.FullName).TrimStart([char]0xFEFF) -replace "`r`n", "`n"
  $lines = $raw -split "`n"
  if ($lines[0].Trim() -ne '---') { throw "Front matter fehlt: $($_.Name)" }
  $meta = @{}
  $j = 1
  while ($lines[$j].Trim() -ne '---') {
    $kv = $lines[$j] -split ':', 2
    if ($kv.Count -eq 2) { $meta[$kv[0].Trim()] = $kv[1].Trim() }
    $j++
  }
  $body = $lines[($j + 1)..($lines.Count - 1)]

  $lead = @(); $sections = @(); $cur = $null
  foreach ($bl in $body) {
    if ($bl -match '^## ') {
      if ($cur) { $sections += $cur }
      $cur = @{ title = ($bl -replace '^## ', '').Trim(); lines = @() }
    } elseif ($cur) { $cur.lines += $bl } else { $lead += $bl }
  }
  if ($cur) { $sections += $cur }

  $id = $meta['id']
  if (-not $id) { throw "id fehlt: $($_.Name)" }
  if (-not $bereiche.ContainsKey($meta['bereich'])) { throw "Unbekannter Bereich in $($_.Name)" }

  $leadParas = ($lead -join "`n") -split "`n\s*`n" | Where-Object { $_.Trim() -ne '' }
  $words = ($body -join ' ').Split(' ', [System.StringSplitOptions]::RemoveEmptyEntries).Count

  $topics += [pscustomobject]@{
    id = $id; bereich = $meta['bereich']; titel = $meta['titel']; kurz = $meta['kurztitel']
    icon = $meta['icon']; order = [int]$meta['reihenfolge']
    verwandt = @(($meta['verwandt'] -split ',') | ForEach-Object { $_.Trim() } | Where-Object { $_ })
    video = $meta['video']; vorlage = $meta['vorlage']; planer = $meta['planer']; stand = $(if ($meta['stand']) { $meta['stand'] } else { $STAND_DEFAULT })
    lead = $lead; leadFirst = (Plain ($leadParas | Select-Object -First 1).Replace("`n", ' ').Trim())
    sections = $sections; minutes = [Math]::Max(1, [Math]::Ceiling($words / 190))
  }
}
$bOrder = @{}
for ($k = 0; $k -lt $cfg.bereiche.Count; $k++) { $bOrder[$cfg.bereiche[$k].id] = $k }
$topics = @($topics | Sort-Object @{ e = { $bOrder[$_.bereich] } }, order)
$byId = @{}
foreach ($t in $topics) { $byId[$t.id] = $t }
foreach ($t in $topics) {
  $t.verwandt = @($t.verwandt | Where-Object {
    if ($byId.ContainsKey($_)) { $true }
    elseif ($Lax) { Write-Warning "Verwandt unbekannt: $($t.id) -> $_"; $false }
    else { throw "Verwandt unbekannt: $($t.id) -> $_" }
  })
}

# ---------- assets/nodes.js ----------
$nodes = New-Object System.Collections.Generic.List[string]
$hub = $cfg.hub
$nodes.Add('{"id":"hub","label":' + (JsStr $hub.label) + ',"short":' + (JsStr $hub.short) + ',"icon":' + (JsStr $hub.icon) + ',"category":"hub","parent":null,"order":0,"description":' + (JsStr $hub.description) + ',"page":"","relatedIds":[]}')
foreach ($b in $cfg.hauptbereiche) {
  $nodes.Add('{"id":' + (JsStr $b.id) + ',"label":' + (JsStr $b.label) + ',"short":' + (JsStr $b.short) + ',"icon":' + (JsStr $b.icon) + ',"category":' + (JsStr $b.id) + ',"parent":"hub","order":' + $b.order + ',"description":' + (JsStr $b.description) + ',"page":"","relatedIds":[]}')
}
foreach ($b in $cfg.bereiche) {
  if ($b.id -eq $b.haupt) { continue }  # Bereich ohne Untergruppen: Themen hängen direkt am Hauptbereich
  $nodes.Add('{"id":' + (JsStr $b.id) + ',"label":' + (JsStr $b.label) + ',"short":' + (JsStr $b.short) + ',"icon":' + (JsStr $b.icon) + ',"category":' + (JsStr $b.id) + ',"parent":' + (JsStr $b.haupt) + ',"order":' + $b.order + ',"description":' + (JsStr $b.description) + ',"page":"","relatedIds":[]}')
}
foreach ($t in $topics) {
  $rel = ($t.verwandt | ForEach-Object { JsStr $_ }) -join ','
  $nodes.Add('{"id":' + (JsStr $t.id) + ',"label":' + (JsStr $t.titel) + ',"short":' + (JsStr $t.kurz) + ',"icon":' + (JsStr $t.icon) + ',"category":' + (JsStr $t.bereich) + ',"parent":' + (JsStr $t.bereich) + ',"order":' + $t.order + ',"description":' + (JsStr $t.leadFirst) + ',"page":' + (JsStr ('themen/' + $t.id + '.html')) + ',"relatedIds":[' + $rel + ']}')
}

# ---------- Lernpfade und Einstiegs-Check ----------
$lp = (Read-Utf8 (Join-Path $root 'content/lernpfade.json')) | ConvertFrom-Json
foreach ($p in $lp.pfade) { foreach ($s in $p.schritte) { if (-not $byId.ContainsKey($s[0])) { throw "Lernpfad $($p.id): unbekanntes Thema $($s[0])" } } }
foreach ($c in $lp.check) { if (-not $byId.ContainsKey($c[1])) { throw "Check: unbekanntes Thema $($c[1])" } }
$pfadJs = ($lp.pfade | ForEach-Object {
  '{"id":' + (JsStr $_.id) + ',"titel":' + (JsStr $_.titel) + ',"schritte":[' + (($_.schritte | ForEach-Object { JsStr $_[0] }) -join ',') + ']}'
}) -join ",`n"
$checkJs = ($lp.check | ForEach-Object { '{"text":' + (JsStr $_[0]) + ',"thema":' + (JsStr $_[1]) + ',"bereich":' + (JsStr $_[2]) + '}' }) -join ",`n"
Write-Utf8 (Join-Path $root 'assets/nodes.js') ("// Automatisch erzeugt von build.ps1, nicht von Hand bearbeiten.`nwindow.S4F_NODES = [`n" + ($nodes -join ",`n") + "`n];`nwindow.S4F_PFADE = [`n" + $pfadJs + "`n];`nwindow.S4F_CHECK = [`n" + $checkJs + "`n];`n")

$pfadTpl = Read-Utf8 (Join-Path $root 'content/_pfad.html')
$karten = New-Object System.Text.StringBuilder
foreach ($p in $lp.pfade) {
  [void]$karten.Append('<a class="path" href="{{ROOT}}pfade/' + $p.id + '.html"><span class="path__ic" aria-hidden="true">' + $p.icon + '</span><strong>' + (Esc $p.situation) + '</strong><span class="path__t">' + (Esc $p.titel) + ' · ' + $p.schritte.Count + ' Schritte</span></a>')
  $li = New-Object System.Text.StringBuilder
  $min = 0; $nr = 0
  foreach ($s in $p.schritte) {
    $t = $byId[$s[0]]; $nr++; $min += $t.minutes
    [void]$li.Append('<li><a href="{{ROOT}}themen/' + $t.id + '.html?pfad=' + $p.id + '"><b>' + $nr + '</b><span><strong>' + (Esc $s[1]) + '</strong><small>' + (Esc $t.titel) + ' · ' + $t.minutes + ' Min.</small></span></a></li>')
  }
  $m = $pfadTpl.Replace('{{KURZ}}', (Esc $p.titel)).Replace('{{TEXT}}', (Esc $p.text)).Replace('{{ANZAHL}}', [string]$p.schritte.Count).Replace('{{MIN}}', [string]$min)
  $m = $m.Replace('{{START}}', '{{ROOT}}themen/' + $p.schritte[0][0] + '.html?pfad=' + $p.id).Replace('{{SCHRITTE}}', $li.ToString())
  Write-Page ('pfade/' + $p.id + '.html') '../' $p.id ($p.titel + ' – Skill4Future') $p.text @('page') @() $m
}

# ---------- Lernbereiche: Karten, Bereichsseiten und Testfragen ----------
$berTpl = Read-Utf8 (Join-Path $root 'content/_bereich.html')
$lbVon = @{}      # Bereich -> Lernbereich
$kartenLb = @{ geld = ''; leben = '' }
$fragenJs = @(); $sucheJs = @(); $anzahlFragen = 0
function Testbox($lb) {
  return '<div class="testbox"><p><strong>Sitzt das Wissen?</strong>Zehn Fragen zum Gebiet «' + (Esc $lb.titel) + '».</p><a class="btn" href="{{ROOT}}test.html?bereich=' + $lb.id + '">Test machen</a></div>'
}
# Liest den Abschnitt Kurztest eines Themas. Jede Frage braucht genau eine richtige Antwort und eine Begründung.
function Get-Fragen($t) {
  $sec = @($t.sections | Where-Object { $_.title -eq 'Kurztest' })
  if ($sec.Count -ne 1) { throw "Kurztest fehlt: $($t.id)" }
  $liste = @(); $f = $null
  foreach ($z in $sec[0].lines) {
    if ($z -match '^\? (.+)$') { $f = @{ q = $Matches[1]; a = @(); r = @(); w = '' }; $liste += $f }
    elseif ($z -match '^([+-]) (.+)$') { if ($Matches[1] -eq '+') { $f.r += $f.a.Count }; $f.a += $Matches[2] }
    elseif ($z -match '^= (.+)$') { $f.w = $Matches[1] }
  }
  foreach ($f in $liste) { if ($liste.Count -ne 3 -or $f.r.Count -ne 1 -or $f.a.Count -lt 2 -or -not $f.w) { throw "Kurztest fehlerhaft: $($t.id): $($f.q)" } }
  return $liste
}
foreach ($lb in $cfg.lernbereiche) {
  $liste = ''; $themenJs = @(); $n = 0
  foreach ($bid in $lb.bereiche) {
    $lbVon[$bid] = $lb
    if ($lb.bereiche.Count -gt 1) { $liste += '<h2>' + (Esc $lb.untertitel[[Array]::IndexOf($lb.bereiche, $bid)]) + '</h2>' }
    $liste += '<ul class="themen">'
    foreach ($t in @($topics | Where-Object { $_.bereich -eq $bid })) {
      $n++
      $liste += '<li><a href="{{ROOT}}themen/' + $t.id + '.html"><b>' + $n + '</b><span>' + (Esc $t.titel) + '</span><small>' + $t.minutes + ' Min.</small></a></li>'
      $fr = @(Get-Fragen $t | ForEach-Object {
        $anzahlFragen++
        '{"q":' + (JsStr (Plain $_.q)) + ',"a":[' + (($_.a | ForEach-Object { JsStr (Plain $_) }) -join ',') + '],"r":' + $_.r[0] + ',"w":' + (JsStr (Plain $_.w)) + '}'
      })
      # Suche auf der Startseite: Einleitung und Kernpunkte
      $kern = ($t.sections | Where-Object { $_.title -eq 'Auf einen Blick' } | ForEach-Object { $_.lines }) -join ' '
      $sucheJs += '{"id":' + (JsStr $t.id) + ',"t":' + (JsStr $t.titel) + ',"b":' + (JsStr $lb.titel) + ',"lb":' + (JsStr $lb.id) + ',"s":' + (JsStr ((Plain ($t.leadFirst + ' ' + $kern)).ToLower())) + '}'
      $themenJs += '{"id":' + (JsStr $t.id) + ',"titel":' + (JsStr $t.titel) + ',"fragen":[' + ($fr -join ',') + ']}'
    }
    $liste += '</ul>'
  }
  $fragenJs += '{"id":' + (JsStr $lb.id) + ',"icon":' + (JsStr $lb.icon) + ',"block":' + (JsStr $lb.block) + ',"titel":' + (JsStr $lb.titel) + ',"themen":[' + "`n" + ($themenJs -join ",`n") + "`n]}"
  $kartenLb[$lb.block] += '<li><a class="card" data-lb="' + $lb.id + '" href="lernen/' + $lb.id + '.html">' + (Icon $lb.icon) + '<strong>' + (Esc $lb.titel) + '</strong><span>' + (Esc $lb.text) + '</span><small>' + $n + ' Themen</small></a></li>'
  $m = $berTpl.Replace('{{LB}}', $lb.id).Replace('{{ICON}}', (Icon $lb.icon)).Replace('{{ANZAHL}}', [string]$n).Replace('{{NAME}}', (Esc $lb.titel)).Replace('{{TEXT}}', (Esc $lb.text)).Replace('{{LISTE}}', $liste).Replace('{{TESTBOX}}', (Testbox $lb))
  Write-Page ('lernen/' + $lb.id + '.html') '../' $lb.id ($lb.titel + ' – Skill4Future') $lb.text @('index') @() $m
}
foreach ($t in $topics) { if (-not $lbVon.ContainsKey($t.bereich)) { throw "Bereich ohne Lernbereich: $($t.bereich)" } }
Write-Utf8 (Join-Path $root 'assets/fragen.js') ("// Automatisch erzeugt von build.ps1 aus den Kurztests in content/themen, nicht von Hand bearbeiten.`nwindow.S4F_FRAGEN = [`n" + ($fragenJs -join ",`n") + "`n];`n")

Write-Utf8 (Join-Path $root 'assets/suche.js') ("// Automatisch erzeugt von build.ps1, nicht von Hand bearbeiten.`nwindow.S4F_SUCHE = [`n" + ($sucheJs -join ",`n") + "`n];`n")

# ---------- Einzelseiten (content/seiten) ----------
Get-ChildItem (Join-Path $root 'content/seiten') -Filter *.html | ForEach-Object {
  $raw = (Read-Utf8 $_.FullName) -replace "`r`n", "`n"
  if ($raw -notmatch '(?s)^---\n(.*?)\n---\n(.*)$') { throw "Kopfbereich fehlt: $($_.Name)" }
  $kopf = $Matches[1]; $inhalt = $Matches[2]
  $meta = @{}
  foreach ($z in ($kopf -split "`n")) { $kv = $z -split ':', 2; $meta[$kv[0].Trim()] = $kv[1].Trim() }
  $inhalt = $inhalt.Replace('{{PFADKARTEN}}', $karten.ToString()).Replace('{{ANZAHL_THEMEN}}', [string]$topics.Count).Replace('{{ANZAHL_FRAGEN}}', [string]$anzahlFragen).Replace('{{ANZAHL_BEREICHE}}', [string]$cfg.lernbereiche.Count).Replace('{{KARTEN_GELD}}', $kartenLb.geld).Replace('{{KARTEN_LEBEN}}', $kartenLb.leben)
  Write-Page $_.Name '' $_.BaseName $meta['titel'] $meta['beschreibung'] @($meta['css'] -split ',' | ForEach-Object { $_.Trim() }) @($meta['js'] -split ',' | ForEach-Object { $_.Trim() }) $inhalt
}

# ---------- Themenseiten ----------
$tpl = Read-Utf8 (Join-Path $root 'content/_thema.html')

foreach ($t in $topics) {
  $lb = $lbVon[$t.bereich]
  $sb = New-Object System.Text.StringBuilder
  $schritt = 0

  foreach ($s in $t.sections) {
    $sid = Slug $s.title
    $cls = 'sec'
    $tl = $s.title.ToLower()
    if ($tl -like 'auf einen blick*') { $cls = 'sec glance' }
    elseif ($tl -like 'beispiel*') { $cls = 'sec example' }
    elseif ($tl -like 'checkliste*') { $cls = 'sec checks' }
    elseif ($tl -like 'quellen*') { $cls = 'sec sources' }
    elseif ($sid -like 'uebung*') { $cls = 'sec exercise' }
    elseif ($tl -like 'kurztest*') { $cls = 'sec quizsec' }
    $inhalt = Render-Blocks $s.lines
    # Fette Stichworte am Absatzanfang werden Zwischentitel, in Listen eine eigene Zeile
    $inhalt = [regex]::Replace($inhalt, '<p><strong>([^<]+?)(?:[:.]|(?<=[?!]))</strong> ', '<h3>$1</h3><p>')
    if ($cls -eq 'sec glance') {
      [void]$sb.Append('<section class="' + $cls + '" id="' + $sid + '"><h2>Das Wichtigste in Kürze</h2>' + "`n" + $inhalt + "</section>`n<div class=`"steps`">`n")
      continue
    }
    $inhalt = [regex]::Replace($inhalt, '<li><strong>([^<]+?):</strong> (?=\p{Lu}|«)', '<li><strong class="wort">$1</strong> ')
    $anz = @($s.lines | Where-Object { $_ -match '^(- |\? )' }).Count
    if ($cls -eq 'sec quizsec') { $anz = @($s.lines | Where-Object { $_ -match '^\? ' }).Count }
    $info = ''
    if ($cls -eq 'sec quizsec') { $info = "$anz Fragen" } elseif ($cls -eq 'sec checks') { $info = "$anz Punkte" } elseif ($tl -like 'häufige fehler*') { $info = "$anz Tipps" }
    $nummer = $(if ($cls -eq 'sec sources') { '' } else { $schritt++; [string]$schritt })
    [void]$sb.Append('<details class="step ' + $cls + '" id="' + $sid + '"><summary><b aria-hidden="true">' + $nummer + '</b><h2>' + (Inline $s.title) + '</h2><small>' + $info + '</small></summary><div class="step__in">' + "`n")
    if ($cls -eq 'sec checks') { [void]$sb.Append('<p class="progress" aria-live="polite"></p>' + "`n") }
    [void]$sb.Append($inhalt)
    if ($cls -eq 'sec checks') { [void]$sb.Append('<button type="button" class="print-btn" id="printBtn">Drucken oder als PDF sichern</button><p class="hinweis">Deine Haken werden nicht gespeichert. Drucke die Seite aus, wenn du sie behalten willst.</p>' + "`n") }
    if ($cls -eq 'sec checks' -and $t.vorlage) { [void]$sb.Append('<p class="vorlage"><a href="../downloads/' + $t.vorlage + '.pdf" download>Gratis-Vorlage zum Thema herunterladen (PDF)</a></p>' + "`n") }
    [void]$sb.Append("</div></details>`n")
  }
  [void]$sb.Append("</div>`n")

  $video = ''
  if ($t.video) {
    $vid = $null
    if ($t.video -match 'youtu\.be/([\w-]+)') { $vid = $Matches[1] }
    elseif ($t.video -match 'v=([\w-]+)') { $vid = $Matches[1] }
    if ($vid) { $video = '<p class="video-link"><a class="ext" href="https://www.youtube.com/watch?v=' + $vid + '" target="_blank" rel="noopener noreferrer">Video dazu auf YouTube ansehen</a></p>' }
  }

  $same = @($topics | Where-Object { $_.bereich -eq $t.bereich })
  $pos = [Array]::IndexOf(($same | ForEach-Object { $_.id }), $t.id)
  $prev = ''; $next = ''
  if ($pos -gt 0) { $p = $same[$pos - 1]; $prev = '<a class="pn prev" href="' + $p.id + '.html"><small>Zurück</small>' + (Esc $p.kurz) + '</a>' } else { $prev = '<span></span>' }
  if ($pos -lt $same.Count - 1) { $nx = $same[$pos + 1]; $next = '<a class="pn next" href="' + $nx.id + '.html"><small>Weiter</small>' + (Esc $nx.kurz) + '</a>' } else { $next = '<span></span>' }

  $leadHtml = Render-Blocks $t.lead
  $desc = $t.leadFirst
  if ($desc.Length -gt 155) { $desc = $desc.Substring(0, 152).TrimEnd() + '...' }

  $html = $tpl
  $html = $html.Replace('{{TITEL_RAW}}', (Esc $t.titel))
  $html = $html.Replace('{{LB}}', $lb.id).Replace('{{LB_ICON}}', (Icon $lb.icon))
  $html = $html.Replace('{{LB_TITEL}}', (Esc $lb.titel))
  $html = $html.Replace('{{KURZ}}', (Esc $t.kurz))
  $html = $html.Replace('{{ICON}}', $t.icon)
  $html = $html.Replace('{{LEAD}}', $leadHtml)
  $html = $html.Replace('{{VIDEO}}', $video)
  $html = $html.Replace('{{SECTIONS}}', $sb.ToString())
  $planer = ''
  if ($t.planer) {
    if (-not (Test-Path (Join-Path $root ('content/seiten/planer-' + $t.planer + '.html')))) { throw "Planer fehlt: $($t.planer) in $($t.id)" }
    $planer = '<div class="testbox"><p><strong>Rechne mit deinen Zahlen</strong>Direkt hier ausfüllen und als Excel oder PDF herunterladen.</p><a class="btn" href="../planer-' + $t.planer + '.html">Planer öffnen</a></div>'
  }
  $html = $html.Replace('{{TESTBOX}}', $planer + (Testbox $lb))
  $html = $html.Replace('{{PREV}}', $prev)
  $html = $html.Replace('{{NEXT}}', $next)
  $html = $html.Replace('{{MIN}}', [string]$t.minutes)
  $html = $html.Replace('{{STAND}}', (Esc $t.stand))
  Write-Page ('themen/' + $t.id + '.html') '../' $t.id ($t.titel + ' – Skill4Future') $desc @('page') @('nodes', 'page', 'rechner') $html
}

Write-Host ("Fertig: {0} Themenseiten, {1} Lernbereiche, {2} Testfragen, {3} Lernpfade, Einzelseiten" -f $topics.Count, $cfg.lernbereiche.Count, $anzahlFragen, $lp.pfade.Count)
