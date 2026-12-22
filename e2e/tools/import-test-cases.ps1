param(
  [Parameter(Mandatory = $true)][string]$WorkbookPath,
  [string]$OutputPath = ''
)
$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($OutputPath)) { $OutputPath = Join-Path $PSScriptRoot '../cases/catalog.json' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $WorkbookPath))
try {
  function Read-WorkbookXml([string]$Name) {
    $entry = $archive.GetEntry($Name)
    if ($null -eq $entry) { return $null }
    $reader = [System.IO.StreamReader]::new($entry.Open())
    try { return [xml]$reader.ReadToEnd() } finally { $reader.Dispose() }
  }
  $stringsXml = Read-WorkbookXml 'xl/sharedStrings.xml'
  $strings = @()
  if ($null -ne $stringsXml) { $strings = @($stringsXml.SelectNodes("//*[local-name()='si']") | ForEach-Object { $_.InnerText }) }
  $workbook = Read-WorkbookXml 'xl/workbook.xml'
  $relationships = Read-WorkbookXml 'xl/_rels/workbook.xml.rels'
  $targets = @{}
  foreach ($relationship in $relationships.Relationships.Relationship) { $targets[$relationship.Id] = $relationship.Target }
  $cases = @()
  $pendingIds = @{}
  foreach ($sheet in $workbook.workbook.sheets.sheet) {
    $relId = $sheet.GetAttribute('id', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships')
    $target = [string]$targets[$relId]
    $sheetPath = if ($target.StartsWith('/')) { $target.TrimStart('/') } else { 'xl/' + $target }
    $sheetXml = Read-WorkbookXml $sheetPath
    foreach ($row in $sheetXml.worksheet.sheetData.row) {
      $values = @{}
      foreach ($cell in $row.c) {
        $value = [string]$cell.v
        if ($cell.t -eq 's') { $value = [string]$strings[[int]$value] }
        elseif ($cell.t -eq 'inlineStr') { $value = [string]$cell.is.InnerText }
        $values[([string]$cell.r -replace '\d', '')] = $value
      }
      if ($values['A'] -notmatch '^VIGO-[A-Z0-9]+-\d+$') { continue }
      if ($values['L'] -notin @('Pass', 'Fail', 'Blocked', 'Not Run', 'N/A')) {
        if ([string]::IsNullOrWhiteSpace($values['F'])) { $pendingIds[$values['A']] = $true }
        continue
      }
      $cases += [pscustomobject]@{
        id=$values['A']; module=[string]$sheet.name; wbs=$values['C']; title=$values['D'];
        type=$values['E']; priority=$values['F']; preconditions=$values['G']; data=$values['H'];
        steps=$values['I']; expected=$values['J']; basis=$values['K']; previousStatus=$values['L'];
        requiresClarification=$false
      }
    }
  }
  foreach ($case in $cases) { $case.requiresClarification = $pendingIds.ContainsKey($case.id) }
  if ($cases.Count -eq 0) { throw 'No recognized test cases in this workbook.' }
  $resolvedOutput = [System.IO.Path]::GetFullPath($OutputPath)
  [System.IO.Directory]::CreateDirectory([System.IO.Path]::GetDirectoryName($resolvedOutput)) | Out-Null
  $catalog = [ordered]@{
    sourceWorkbook=[System.IO.Path]::GetFileName($WorkbookPath)
    sourceSha256=(Get-FileHash -LiteralPath $WorkbookPath -Algorithm SHA256).Hash.ToLowerInvariant()
    caseCount=$cases.Count
    clarificationCount=@($cases | Where-Object { $_.requiresClarification }).Count
    cases=$cases
  }
  [System.IO.File]::WriteAllText($resolvedOutput, ($catalog | ConvertTo-Json -Depth 8), [System.Text.UTF8Encoding]::new($false))
  Write-Output ('Imported {0} cases; {1} require clarification. Workbook unchanged.' -f $catalog.caseCount, $catalog.clarificationCount)
} finally { $archive.Dispose() }
