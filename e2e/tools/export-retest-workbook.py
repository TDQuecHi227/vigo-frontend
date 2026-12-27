"""Export only the current run's 296-case results, preserving historical evidence.

No old Pass is carried into the new run. Missing entries are Not Run. Counts are
an immutable snapshot of the selected run; rerun this exporter after new results.
"""
import argparse
from collections import Counter
from datetime import date, datetime
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import quote

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[2]


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def add_sheet(book, name, headers, rows, widths=None):
    sheet = book.create_sheet(name)
    sheet.append(headers)
    for row in rows:
        sheet.append([value[:32760] if isinstance(value, str) else value for value in row])
    sheet.freeze_panes = "D2"
    sheet.auto_filter.ref = sheet.dimensions
    sheet.sheet_view.zoomScale = 85
    sheet.print_title_rows = "1:1"
    sheet.page_setup.orientation = "landscape"
    sheet.page_setup.fitToWidth = 1
    sheet.page_setup.fitToHeight = 0
    for column in range(1, len(headers) + 1):
        sheet.column_dimensions[get_column_letter(column)].width = (widths or {}).get(column, 25)
    for row in sheet:
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical="top")
            if isinstance(cell.value, str) and cell.value.startswith(("=", "+", "-", "@")):
                cell.data_type = "s"
        sheet.row_dimensions[row[0].row].height = 80 if row[0].row > 1 else 35
    for cell in sheet[1]:
        cell.fill = PatternFill("solid", fgColor="176D7D")
        cell.font = Font(color="FFFFFF", bold=True)
    return sheet


def export(run_directory, output):
    catalog_path = ROOT / "e2e/cases/catalog.json"
    decisions_path = ROOT / "e2e/cases/decisions.json"
    catalog = read_json(catalog_path)["cases"]
    assert len(catalog) == len({c["id"] for c in catalog}) == 296
    decisions = read_json(decisions_path)
    metadata = read_json(run_directory / "metadata.json")
    results_path = run_directory / "results.json"
    results = read_json(results_path) if results_path.exists() else {}
    by_id = {c["id"]: c for c in catalog}
    assert not set(results) - set(by_id)
    historical_path = ROOT / ".qa.local/workbook-run/results.json"
    historical = read_json(historical_path) if historical_path.exists() else {}
    modules = list(dict.fromkeys(c["module"] for c in catalog))
    totals = Counter()
    per_module = {}
    book = Workbook()
    book.remove(book.active)
    overview = add_sheet(book, "Summary", ["Module", "Tổng ca gốc", "Pass", "Fail", "Blocked", "Not Run", "Pass / tổng", "Pass / (Pass + Fail)"], [])
    states = {"Pass", "Fail", "Blocked", "Not Run"}
    colors = {"Pass": "E2F2E9", "Fail": "FBE4E4", "Blocked": "FFF1CC", "Not Run": "E9EDF2"}
    for module in modules:
        rows = []
        counts = Counter()
        for c in (c for c in catalog if c["module"] == module):
            r = results.get(c["id"], {})
            status = r.get("status", "Not Run")
            assert status in states
            actual = r.get("actual") or "Chưa có kết quả thực thi trong Run ID này; không kế thừa Pass/Fail từ lần chạy cũ."
            rows.append([
                c["id"], c["module"], c["wbs"], c["title"], c["type"], c["priority"],
                c["preconditions"], c["data"], c["steps"], c["expected"],
                decisions["decisions"].get(c["id"], c["basis"]), status,
                actual, r.get("defect", ""), r.get("tester", ""), date.fromisoformat(r["date"]) if r.get("date") else None,
                r.get("evidence", ""), r.get("level", "Chưa thực thi"), r.get("runId", metadata["runId"]),
                r.get("startedAt"), r.get("durationMs"), metadata["frontend"]["commit"],
                metadata["backendSource"]["commit"], historical.get(c["id"], {}).get("status", ""),
                historical.get(c["id"], {}).get("date", ""),
            ])
            counts[status] += 1
        sheet = add_sheet(book, module, [
            "Test Case ID ổn định", "Module", "WBS", "Tên test case", "Loại kiểm thử", "Ưu tiên",
            "Tiền điều kiện gốc", "Dữ liệu gốc", "Các bước gốc", "Mong đợi gốc", "Tiêu chí hiệu lực / nguồn",
            "Trạng thái đợt này", "Kết quả thực tế đợt này", "Defect liên quan", "Nguồn thực thi", "Ngày thực thi",
            "Bằng chứng", "Cấp kiểm thử / giới hạn", "Run ID", "Timestamp bắt đầu UTC", "Thời gian ms",
            "FE source commit", "BE source commit", "Kết quả lịch sử (tham khảo)", "Ngày báo cáo lịch sử",
        ], rows, {4: 48, 7: 65, 8: 65, 9: 90, 10: 90, 11: 100, 13: 115, 17: 100, 18: 75, 22: 48, 23: 48})
        for row in sheet.iter_rows(min_row=2):
            row[11].fill = PatternFill("solid", fgColor=colors[row[11].value])
            row[15].number_format = "dd/mm/yyyy"
            if row[0].value in results:
                relative = results_path.relative_to(ROOT)
                row[16].hyperlink = quote("../" + relative.as_posix(), safe="/:#")
                row[16].font = Font(color="176D7D", underline="single")
        totals.update(counts)
        per_module[module] = dict(counts)
        n = sum(counts.values())
        overview.append([module, n] + [counts[s] for s in ["Pass", "Fail", "Blocked", "Not Run"]] + [counts["Pass"] / n, counts["Pass"] / (counts["Pass"] + counts["Fail"]) if counts["Pass"] + counts["Fail"] else None])
    overview.append(["Tổng", 296] + [totals[s] for s in ["Pass", "Fail", "Blocked", "Not Run"]] + [totals["Pass"] / 296, totals["Pass"] / (totals["Pass"] + totals["Fail"]) if totals["Pass"] + totals["Fail"] else None])
    for row in overview.iter_rows(min_row=2):
        row[6].number_format = row[7].number_format = "0.0%"
    overview.append(["Run ID", metadata["runId"]])
    overview.append(["Bắt đầu UTC", metadata["startedAt"]])
    overview.append(["Kết thúc UTC", metadata.get("finishedAt", "Đang chạy; đây là snapshot tạm thời")])
    overview.append(["Phạm vi", "296 ca gốc. Không cộng 2 bước setup/cleanup hoặc 7 ca OTP bổ sung vào tổng."])
    overview.append(["Ý nghĩa", "Chỉ dùng trạng thái và quan sát của Run ID này. Blocked có thể đã thực thi một phần nhưng thiếu điều kiện hoàn tất."])
    overview.append(["Giới hạn", "Test có thể gọi API/Unit hoặc mô phỏng một tình huống UI; không tự suy rộng tất cả thành E2E qua giao diện. Xem handler và bằng chứng."])
    overview.append(["Oracle", "Các bước/mong đợi gốc được giữ để truy vết; khi có quyết định hiệu lực 13/12/2026, dùng quy tắc trong cột K và sheet Quyết định."])
    overview.append(["Phiên bản", metadata.get("note", "")])
    overview.column_dimensions["A"].width = 30
    overview.column_dimensions["B"].width = 90
    add_sheet(book, "Quyết định", ["Mã ổn định", "Ngày quyết định", "Tiêu chí hiệu lực", "Thẩm quyền"], [[cid, decisions["date"], rule, decisions["authority"]] for cid, rule in decisions["decisions"].items()], {3: 120, 4: 100})
    failures=[[r.get("defect") or f"E2E-{cid}", cid, by_id[cid]["title"], decisions["decisions"].get(cid, by_id[cid]["expected"]), r["actual"], "Fail trong run này; cần triage nguyên nhân, không tự coi mỗi ca là một lỗi độc lập", r["evidence"], r.get("runId", metadata["runId"])] for cid, r in results.items() if r["status"] == "Fail"]
    triage_path=run_directory/'triage.json'
    if triage_path.exists():
        triage=read_json(triage_path)
        covered=[cid for group in triage for cid in group['caseIds']]
        assert len(covered)==len(set(covered)) and set(covered)=={cid for cid,r in results.items() if r['status']=='Fail'}
        add_sheet(book,'Defect Log',['Nhóm triage','Ưu tiên đề xuất','Phân loại','Mô tả','Các ca ảnh hưởng','Quan sát','Xử lý tiếp','Trạng thái'],[[g['id'],g['priority'],g['type'],g['title'],', '.join(g['caseIds']),g['observed'],g['nextStep'],'Open / cần xử lý hoặc rà soát phạm vi'] for g in triage],{3:45,4:65,5:75,6:115,7:100,8:65})
        add_sheet(book,'Ca Fail',['Tham chiếu','Mã ca','Tên ca','Mong đợi hiệu lực','Quan sát','Trạng thái','Bằng chứng','Run ID'],failures,{3:55,4:100,5:120,6:85,7:90})
    else:
        add_sheet(book,'Defect Log',['Tham chiếu defect','Mã ca','Tên ca','Mong đợi hiệu lực','Quan sát đợt này','Trạng thái','Bằng chứng','Run ID'],failures,{3:55,4:100,5:120,6:85,7:90})
    for filename,title,headers,widths in [
        ('prior-regressions.json','Hồi quy lỗi cũ',['Defect cũ','Ca liên quan','Trạng thái trong tài liệu cũ','Kết quả đợt này','Bằng chứng'],{3:100,4:100,5:100}),
        ('blocker-reviews.json','Rà soát điều kiện',['Mã ca','Nhận xét cập nhật','Kết luận'],{2:130,3:100}),
    ]:
        path=run_directory/filename
        if path.exists():add_sheet(book,title,headers,read_json(path),widths)
    add_sheet(book, "Blocked và Not Run", ["Mã ca", "Module", "Trạng thái", "Điều kiện thiếu / lý do", "Bằng chứng"], [[c["id"], c["module"], results.get(c["id"], {}).get("status", "Not Run"), results.get(c["id"], {}).get("actual", "Chưa có kết quả trong run này."), results.get(c["id"], {}).get("evidence", "")] for c in catalog if results.get(c["id"], {}).get("status", "Not Run") in ["Blocked", "Not Run"]], {4: 130, 5: 90})
    add_sheet(book, "Nguồn", ["Mục", "Giá trị"], [["Metadata", json.dumps(metadata, ensure_ascii=False)], ["Ledger", str(results_path.relative_to(ROOT))], ["SHA256 catalog", sha(catalog_path)], ["SHA256 decisions", sha(decisions_path)], ["SHA256 ledger", sha(results_path) if results_path.exists() else ""], ["Lịch sử", ".qa.local/workbook-run/results.json chỉ dùng so sánh; không dùng làm kết quả đợt này."]], {1: 32, 2: 140})
    history_path=run_directory/'execution-history.json'
    if history_path.exists():
        add_sheet(book,'Lịch sử các lượt chạy',['Mã ca','Run ID','Trạng thái','Ngày','Quan sát','Bằng chứng','Nguồn ledger'],[[r['id'],r['runId'],r['status'],r.get('date'),r.get('actual'),r.get('evidence'),r.get('sourceLedger')] for r in read_json(history_path)],{5:120,6:100,7:85})
    output.parent.mkdir(parents=True, exist_ok=True)
    book.save(output)
    check = load_workbook(output, data_only=True)
    checked = Counter()
    seen = set()
    for module in modules:
        for row in check[module].iter_rows(min_row=2, values_only=True):
            cid = row[0]
            assert cid not in seen and cid in by_id
            seen.add(cid)
            checked[row[11]] += 1
            assert row[11] == results.get(cid, {}).get("status", "Not Run")
            assert row[3] == by_id[cid]["title"] and row[9] == by_id[cid]["expected"]
            if cid in results:
                assert row[12] == re.sub(r"\x1b\[[0-9;]*m", "", results[cid]["actual"])[:32760]
                assert row[16] and row[18] == results[cid].get("runId",metadata["runId"])
                assert isinstance(row[15], datetime)
    assert len(seen) == 296 and checked == totals
    assert check["Summary"].cell(18, 2).value == 296
    assert [check["Summary"].cell(18, col).value for col in range(3, 7)] == [totals[s] for s in ["Pass", "Fail", "Blocked", "Not Run"]]
    manifest = {"valid": True, "runId": metadata["runId"], "runFinished": bool(metadata.get("finishedAt")), "total": 296, "counts": dict(totals), "modules": per_module, "ledgerSha256": sha(results_path) if results_path.exists() else None, "outputSha256": sha(output), "output": str(output), "historicalResultsNotCarriedForward": True}
    output.with_suffix(".audit.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_directory", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    export(args.run_directory.resolve(), args.output.resolve())
