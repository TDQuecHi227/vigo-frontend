"""Export current executions without treating historical workbook results as new runs.

Requires openpyxl. Creates a new workbook and an unchanged source backup; never
overwrites the source. The caller may copy the verified output back explicitly.
"""
import argparse
import csv
from collections import Counter
from datetime import date
import hashlib
import json
from pathlib import Path
import re
import shutil

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.comments import Comment


def export(source: Path, output: Path, results_path: Path, catalog_path: Path):
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    decisions_path = catalog_path.with_name("decisions.json")
    decision_document = json.loads(decisions_path.read_text(encoding="utf-8")) if decisions_path.exists() else {"decisions": {}}
    decisions = decision_document["decisions"]
    digest = hashlib.sha256(source.read_bytes()).hexdigest()
    if digest != catalog["sourceSha256"]:
        raise ValueError("Source workbook changed since import; re-import and review before exporting.")
    results = json.loads(results_path.read_text(encoding="utf-8"))
    cases = {row["id"]: row for row in catalog["cases"]}
    if set(results) - set(cases):
        raise ValueError("Execution ledger contains unknown case IDs.")
    if source.resolve() == output.resolve():
        raise ValueError("Output must differ from the source workbook.")
    output.parent.mkdir(parents=True, exist_ok=True)
    backup = output.parent / f"{Path(catalog['sourceWorkbook']).stem}_Goc_{digest[:12]}.xlsx"
    if not backup.exists():
        shutil.copy2(source, backup)
    if hashlib.sha256(backup.read_bytes()).hexdigest() != digest:
        raise ValueError("Source backup hash mismatch.")
    book = openpyxl.load_workbook(source)
    # Keep previous L:Q cells available inside the result workbook as well.
    history = book.create_sheet("Lịch sử trước đợt test")
    history.append(["Case ID", "Sheet", "Trạng thái cũ", "Actual cũ", "Defect cũ", "Tester cũ", "Ngày cũ", "Evidence cũ"])
    notes = book.create_sheet("Ghi chú đợt test")
    notes.append(["Ngày", "Nội dung", "Phạm vi / quyết định"])
    notes.append(["13/12/2026", "Kết quả hiện tại", "Pass/Fail là kết quả thực thi; Blocked là thiếu điều kiện hoặc tiêu chí chưa chốt; Not Run là chưa chạy. Không cộng các check setup/cleanup của Playwright thành case Excel."])
    notes.append(["13/12/2026", "Môi trường", "Frontend local, API backend thật; Goong và Cloudinary thật ở các case tích hợp. Các tình huống mock phía Chrome được ghi rõ trong actual result và chỉ chứng minh hành vi UI."])
    notes.append(["13/12/2026", "ALBUM-012", "Người dùng xác nhận chấp nhận URL ảnh ký sẵn có hạn 5 phút. API metadata vẫn cần quyền thành viên; URL còn hạn là bearer link, không yêu cầu thêm phiên ViGo khi tải trực tiếp."])
    notes.append(["13/12/2026", "Bảo toàn dữ liệu", "Chuyến chung chỉ đọc/đối chiếu trước và sau. Thao tác thêm/sửa/xóa thực hiện trên các chuyến/mẫu E2E riêng; dọn ảnh qua API và dữ liệu phụ theo receipt có kiểm tra quyền sở hữu."])
    notes.append(["13/12/2026", "Quyền tự chốt tiêu chí", decision_document.get("authority", "")])
    notes.append(["13/12/2026", "Tiêu chí hiệu lực", "52 mục Cần xác nhận đã chốt trong sheet Quyết định kiểm thử. A:K các sheet module giữ nguyên văn bản gốc để truy vết; áp dụng quyết định hiệu lực khi có khác biệt. ITIN-004 kiểm tra qua đêm vượt ngày cuối theo cùng chính sách ITIN-006."])
    notes.append(["13/12/2026", "Lịch sử trước khi chốt", "Bản trước đợt chốt tiêu chí: ViGo_Truoc_Chot_Quy_Tac_2026-12-13.xlsx (171 Pass, 22 Fail, 103 Blocked); ledger results-before-decisions.json. Fixture USER đã xác minh chỉ chuẩn bị tiền điều kiện, không chứng minh gửi/nhận email."])
    decision_sheet = book.create_sheet("Quyết định kiểm thử")
    decision_sheet.append(["Case ID", "Ngày chốt", "Tiêu chí hiệu lực", "Thẩm quyền / phạm vi", "Kỳ vọng gốc (giữ để truy vết)"])
    for case_id, rule in decisions.items():
        decision_sheet.append([case_id, decision_document["date"], rule, "Người dùng giao quyền tự chọn logic hợp lý; Codex chốt để kiểm thử, chưa sửa sản phẩm.", cases[case_id]["expected"]])
    decision_sheet.freeze_panes = "C2"
    decision_sheet.auto_filter.ref = decision_sheet.dimensions
    for column, width in {"A": 24, "B": 16, "C": 115, "D": 65, "E": 80}.items():
        decision_sheet.column_dimensions[column].width = width
    for row in decision_sheet:
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical="top")
        decision_sheet.row_dimensions[row[0].row].height = 85
    clarification = book["Cần xác nhận"]
    clarification.column_dimensions["F"].width = 110
    clarification.column_dimensions["G"].width = 26
    clarification["A2"] = "Người dùng giao quyền tự chốt logic hợp lý ngày13/12/2026. Quyết định hiệu lực ở cột F và sheet Quyết định kiểm thử; không đồng nghĩa mọi case đã Pass hoặc mọi quy tắc đã được SRS ban đầu xác nhận."
    for row in clarification.iter_rows(min_row=5):
        case_id = row[0].value
        if case_id in decisions:
            clarification.cell(row[0].row, 6).value = decisions[case_id]
            clarification.cell(row[0].row, 7).value = "Đã chốt 13/12/2026"
            clarification.cell(row[0].row, 6).alignment = Alignment(wrap_text=True, vertical="top")
            clarification.row_dimensions[row[0].row].height = 95
    notes.column_dimensions["A"].width = 16
    notes.column_dimensions["B"].width = 25
    notes.column_dimensions["C"].width = 120
    for row in notes:
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical="top")
        notes.row_dimensions[row[0].row].height = 65
    seen = set()
    totals = Counter()
    per_sheet = {}
    infrastructure = []
    snapshots = {}
    failures = []
    exported_rows = []
    for sheet in book.worksheets:
        if sheet == history:
            continue
        counts = Counter()
        for row in sheet.iter_rows():
            case_id = row[0].value
            if not isinstance(case_id, str) or case_id not in cases or sheet.title != cases[case_id]["module"]:
                continue
            if case_id in seen:
                raise ValueError(f"Duplicate test case row: {case_id}")
            seen.add(case_id)
            index = row[0].row
            snapshots[case_id] = tuple(sheet.cell(index, c).value for c in range(1, 12))
            if case_id in decisions:
                sheet.cell(index, 11).comment = Comment("Tiêu chí hiệu lực13/12/2026 (theo quyền người dùng giao):\n" + decisions[case_id] + "\nVăn bản gốc được giữ nguyên để truy vết.", "Codex")
            history.append([case_id, sheet.title] + [sheet.cell(index, c).value for c in range(12, 18)])
            result = results.get(case_id)
            if result:
                status = result["status"]
                actual = result["actual"]
                defect = result.get("defect", "")
                # A runner/cleanup failure is not proof of an application defect.
                if status == "Fail" and "Could not clean up some E2E-only fixture IDs" in actual:
                    infrastructure.append(case_id)
                    status, defect = "Blocked", ""
                    actual = "Bộ test lỗi khi chuẩn bị/dọn dữ liệu; cần chạy lại. Chưa kết luận lỗi ứng dụng.\nKết quả runner: Fail.\n" + actual
                if case_id == "VIGO-AUTH-022" and status == "Fail":
                    defect = "E2E-AUTH-001"
                if status == "Fail":
                    failures.append((case_id, defect or f"E2E-{case_id}", actual, result["evidence"]))
                actual = re.sub(r"\x1b\[[0-9;]*m", "", actual)
                values = [status, actual[:32000], defect, result["tester"], date.fromisoformat(result["date"]), result["evidence"]]
            else:
                status = "Not Run"
                values = [status, "Chưa chạy trong đợt kiểm thử ngày 13/12/2026. Kết quả cũ được giữ ở sheet Lịch sử trước đợt test và bản sao gốc.", "", "", None, ""]
            for column, value in enumerate(values, start=12):
                sheet.cell(index, column).value = value
            exported_rows.append({"id": case_id, "sheet": sheet.title, "title": cases[case_id]["title"], "status": status, "actual": values[1], "defect": values[2], "tester": values[3], "date": values[4].isoformat() if values[4] else "", "evidence": values[5]})
            sheet.cell(index, 16).number_format = "dd/mm/yyyy"
            counts[status] += 1
            totals[status] += 1
        if counts:
            per_sheet[sheet.title] = counts
    if seen != set(cases):
        raise ValueError("Not all catalog cases were located in the workbook.")

    overview = book["Tổng quan"]
    overview["A2"] = "Kết quả hiện tại: đợt kiểm thử Chrome và API backend thật ngày 13/12/2026. Chỉ Pass/Fail khi có kết quả; Blocked ghi rõ nguyên nhân; Not Run chưa chạy. Lịch sử giữ riêng."
    for cell, value in {"A5": len(cases), "B5": totals["Pass"], "C5": totals["Fail"], "D5": totals["Blocked"], "E5": totals["Not Run"], "F5": totals["N/A"], "G5": len(results), "H5": totals["Pass"] / max(1, totals["Pass"] + totals["Fail"])}.items():
        overview[cell] = value
    overview["G4"] = "Đã xử lý (gồm Blocked)"
    overview["J4"] = "Tiêu chí chưa chốt"
    overview["J5"] = sum(1 for row in catalog["cases"] if row["requiresClarification"] and row["id"] not in decisions)
    for index, module in enumerate(dict.fromkeys(row["module"] for row in catalog["cases"]), start=9):
        counts = per_sheet[module]
        for column, state in enumerate(["Pass", "Fail", "Blocked", "Not Run", "N/A"], start=6):
            overview.cell(index, column).value = counts[state]

    defect_log = book["Defect Log"]
    if results.get("VIGO-AUTH-022", {}).get("status") == "Fail":
        defect_log["A2"] = "Lỗi đã xác nhận trong đợt kiểm thử ngày 13/12/2026; lỗi công cụ kiểm thử không được ghi là lỗi ứng dụng."
        defect = ["E2E-AUTH-001", "VIGO-AUTH-022", "AUTH", "Đăng xuất UI chưa thu hồi refresh token", "High", "P1", "Chrome / frontend local / backend thật, 13/12/2026", "Đăng nhập trên UI; đăng xuất bằng menu tài khoản; gọi refresh bằng token của đúng phiên vừa đăng xuất.", "HTTP 401, phiên đã đăng xuất không được cấp token mới.", "HTTP 200, vẫn cấp được token mới.", "e2e/DEFECTS.md; ledger VIGO-AUTH-022", "Open", ""]
        for column, value in enumerate(defect, start=1):
            defect_log.cell(5, column).value = value
    for index, (case_id, defect_id, actual, evidence) in enumerate(failures, start=5):
        case = cases[case_id]
        effective_expected = decisions.get(case_id, case["expected"])
        values = [defect_id, case_id, case["module"], f"Không đạt: {case['title']}", "Cần phân loại", case["priority"], "Chrome / API backend thật, local, 13/12/2026", case["steps"], effective_expected, actual[:32000], evidence, "Open", ""]
        for column, value in enumerate(values, start=1):
            cell = defect_log.cell(index, column)
            cell.value = value
            cell.alignment = Alignment(wrap_text=True, vertical="top")
        defect_log.row_dimensions[index].height = 90
    if failures:
        defect_log["A2"] = "Các case Fail của đợt kiểm thử hiện tại; các case có thể cùng nguyên nhân. Cần phân loại/gộp lỗi khi triage. Lỗi công cụ kiểm thử được chạy lại hoặc ghi Blocked, không coi là lỗi ứng dụng."
    history.freeze_panes = "C2"
    history.auto_filter.ref = history.dimensions
    for cell in history[1]:
        cell.font = Font(color="FFFFFF", bold=True)
        cell.fill = PatternFill("solid", fgColor="176D7D")
    for column, width in {"A": 23, "B": 15, "C": 18, "D": 65, "E": 24, "F": 30, "G": 20, "H": 65}.items():
        history.column_dimensions[column].width = width
    for row in history.iter_rows(min_row=2):
        for cell in row:
            cell.alignment = Alignment(vertical="top", wrap_text=True)
    book.calculation.fullCalcOnLoad = True
    book.save(output)

    # Re-open and verify statuses and all original case criteria survived export.
    check = openpyxl.load_workbook(output)
    checked = Counter()
    for sheet in check.worksheets:
        if sheet.title not in per_sheet:
            continue
        for row in sheet.iter_rows():
            case_id = row[0].value
            if isinstance(case_id, str) and case_id in snapshots:
                if tuple(c.value for c in row[:11]) != snapshots[case_id]:
                    raise ValueError(f"Criteria changed during export: {case_id}")
                checked[row[11].value] += 1
    if checked != totals or sum(checked.values()) != len(cases):
        raise ValueError("Export verification failed: result counts differ.")
    manifest = {"date": "2026-12-13", "total": len(cases), "processed": len(results), "counts": dict(totals), "sheets": {key: dict(value) for key, value in per_sheet.items()}, "decisions": len(decisions), "pendingClarifications": overview["J5"].value, "infrastructureBlocked": infrastructure, "sourceSha256": digest, "outputSha256": hashlib.sha256(output.read_bytes()).hexdigest(), "output": str(output.resolve()), "backup": str(backup.resolve())}
    output.with_suffix(".summary.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    (output.parent / "excel-cases.json").write_text(json.dumps({**manifest, "cases": exported_rows}, ensure_ascii=False, indent=2), encoding="utf-8")
    with (output.parent / "excel-cases.csv").open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=["id", "sheet", "title", "status", "actual", "defect", "tester", "date", "evidence"], quoting=csv.QUOTE_ALL)
        writer.writeheader()
        for row in exported_rows:
            writer.writerow({key: "'" + value if isinstance(value, str) and value.startswith(("=", "+", "-", "@")) else value for key, value in row.items()})
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--results", type=Path, default=Path(".qa.local/workbook-run/results.json"))
    parser.add_argument("--catalog", type=Path, default=Path("e2e/cases/catalog.json"))
    args = parser.parse_args()
    export(args.source, args.output, args.results, args.catalog)
