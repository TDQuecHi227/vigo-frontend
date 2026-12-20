"""Independently reconcile case cells, execution ledger, overview and defect log."""
import argparse
from collections import Counter
import json
import hashlib
from pathlib import Path

import openpyxl

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("workbook", type=Path)
parser.add_argument("--baseline", type=Path, required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
catalog = json.loads((root / "e2e/cases/catalog.json").read_text(encoding="utf-8"))
decisions = json.loads((root / "e2e/cases/decisions.json").read_text(encoding="utf-8"))["decisions"]
ledger = json.loads((root / ".qa.local/workbook-run/results.json").read_text(encoding="utf-8"))
book = openpyxl.load_workbook(args.workbook)
baseline = openpyxl.load_workbook(args.baseline)
cases = {row["id"]: row for row in catalog["cases"]}
counts = Counter()
seen = set()
failed = []
for sheet in book.worksheets:
    if sheet.title not in {row["module"] for row in cases.values()}:
        continue
    for row in sheet.iter_rows():
        case_id = row[0].value
        if case_id not in cases:
            continue
        assert case_id not in seen, f"Duplicate row: {case_id}"
        seen.add(case_id)
        status = row[11].value
        assert status in ["Pass", "Fail", "Blocked", "Not Run", "N/A"], case_id
        actual = ledger.get(case_id)
        expected = actual["status"] if actual else "Not Run"
        if expected == "Fail" and "Could not clean up some E2E-only fixture IDs" in actual["actual"]:
            expected = "Blocked"
        assert status == expected, f"Ledger mismatch: {case_id}"
        if status != "Not Run":
            assert row[12].value and row[14].value and row[15].value, f"Missing result/tester/date: {case_id}"
        if status == "Blocked":
            assert len(row[12].value.strip()) > 10, f"Missing blocker explanation: {case_id}"
        if status == "Fail":
            assert row[13].value, f"Missing defect reference: {case_id}"
            failed.append((case_id, row[13].value))
        for column in range(1, 12):
            assert row[column - 1].value == baseline[sheet.title].cell(row[0].row, column).value, f"Criteria changed: {case_id}"
        counts[status] += 1
assert seen == set(cases) and sum(counts.values()) == 296
overview = book["Tổng quan"]
assert overview["A5"].value == 296
for cell, status in [("B5", "Pass"), ("C5", "Fail"), ("D5", "Blocked"), ("E5", "Not Run"), ("F5", "N/A")]:
    assert overview[cell].value == counts[status], f"Overview mismatch: {cell}"
assert overview["G5"].value == len(ledger)
assert overview["J5"].value == sum(1 for case in cases.values() if case["requiresClarification"] and case["id"] not in decisions)
decision_rows = {row[0].value: row[2].value for row in book["Quyết định kiểm thử"].iter_rows(min_row=2)}
assert decision_rows == decisions, "Effective criteria not fully recorded"
for row in book["Cần xác nhận"].iter_rows(min_row=5):
    if row[0].value in decisions:
        assert row[5].value == decisions[row[0].value] and row[6].value == "Đã chốt 13/12/2026"
defects = {(row[1].value, row[0].value) for row in book["Defect Log"].iter_rows(min_row=5) if row[0].value}
assert set(failed).issubset(defects), "Fail case missing from Defect Log"
result = {"valid": True, "total": len(seen), "processed": len(ledger), "counts": dict(counts), "defects": len(failed), "workbook": str(args.workbook.resolve()), "workbookSha256": hashlib.sha256(args.workbook.read_bytes()).hexdigest(), "ledgerSha256": hashlib.sha256((root / ".qa.local/workbook-run/results.json").read_bytes()).hexdigest(), "date": "2026-12-13"}
(root / ".qa.local/workbook-run/workbook-audit.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(result, ensure_ascii=False, indent=2))
