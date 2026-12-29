"""Export the verified Lighthouse summary to Excel and a standalone Word report."""
from pathlib import Path
from datetime import datetime
from zipfile import ZipFile, ZIP_DEFLATED
import json
import os
import shutil
import xml.etree.ElementTree as E
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.formatting.rule import ColorScaleRule

ROOT = Path.cwd()
OUT = Path(os.environ.get('PERF_OUTPUT', '.qa.local/lighthouse-2026-12-28')).resolve()
DOCS = ROOT / 'docs'
data = json.loads((OUT / 'summary.json').read_text(encoding='utf-8'))
assert data['completeNavigation'] and data['completeInteractions'], 'Only export the complete verified batch.'
audit = json.loads((OUT / 'audit.json').read_text(encoding='utf-8'))
assert audit['valid']
env = data['environment']
stem = 'ViGo_Lighthouse_Day_Du_2026-12-28'
DOCS.mkdir(exist_ok=True)

def read_receipts(folder):
    return sorted((json.loads(p.read_text(encoding='utf-8')) for p in (OUT / folder).glob('*.receipt.json')), key=lambda r: r['id'])

nav = read_receipts('lighthouse')
flows = read_receipts('interactions')
assert len(nav) == 108 and all(r['valid'] for r in nav)
assert len(flows) == 36 and all(r['valid'] for r in flows)
targets = json.loads((OUT / 'coverage.json').read_text(encoding='utf-8'))['targets']
lookup = {(r['id'], r['device']): r for r in data['rows']}
overview = []
for target in targets:
    mobile = lookup[(target['id'], 'mobile')]
    desktop = lookup[(target['id'], 'desktop')]
    warning = '6/6 lượt có cảnh báo tải do SSE; điểm chỉ dùng chẩn đoán' if mobile['warnings'] or desktop['warnings'] else ''
    overview.append([target['name'], target.get('role', 'anonymous'), mobile['medians']['scores']['performance'], desktop['medians']['scores']['performance'], round(mobile['medians']['metrics']['largest-contentful-paint']), round(desktop['medians']['metrics']['largest-contentful-paint']), '3/3; 3/3', warning])

book = Workbook()
book.remove(book.active)
def sheet(name, headers, rows, widths):
    tab = book.create_sheet(name)
    tab.append(headers)
    for row in rows:tab.append(row)
    tab.freeze_panes = 'A2'
    tab.auto_filter.ref = tab.dimensions
    for cell in tab[1]:
        cell.font = Font(name='Calibri', size=11, bold=True, color='FFFFFF')
        cell.fill = PatternFill('solid', fgColor='155F6A')
        cell.alignment = Alignment(wrap_text=True, vertical='top')
    for row in tab.iter_rows(min_row=2):
        for cell in row:
            cell.font = Font(name='Calibri', size=11)
            cell.alignment = Alignment(wrap_text=True, vertical='top')
            if cell.row % 2 == 0:cell.fill = PatternFill('solid', fgColor='F1F5F9')
    for col, width in widths.items():tab.column_dimensions[col].width = width
    tab.sheet_view.zoomScale = 85
    return tab

tab = sheet('Tong hop 18 trang', ['Trang', 'Phiên', 'P Mobile trung vị', 'P Desktop trung vị', 'LCP Mobile (ms)', 'LCP Desktop (ms)', 'Lượt ghi nhận M/D', 'Cảnh báo / giới hạn kết luận'], overview, {'A':54,'B':16,'C':20,'D':20,'E':21,'F':21,'G':20,'H':70})
for row in range(1,20):tab.row_dimensions[row].height=34
tab.conditional_formatting.add('C2:D19', ColorScaleRule(start_type='num',start_value=0,start_color='FCA5A5',mid_type='num',mid_value=75,mid_color='FEF3C7',end_type='num',end_value=100,end_color='86EFAC'))
headers = ['Trang','Path','Phiên','Thiết bị','Lượt ghi nhận','P lần 1/2/3','P trung vị','Accessibility','Best Practices','SEO','FCP ms','LCP ms','TBT ms','CLS','Speed Index ms','Cảnh báo / giới hạn']
rows=[]
for r in data['rows']:
    m=r['medians']
    rows.append([r['name'],r['path'],r['role'],r['device'],r['validRuns'],' / '.join(map(str,r['runScores'])),m['scores']['performance'],m['scores']['accessibility'],m['scores']['best-practices'],m['scores']['seo'],m['metrics']['first-contentful-paint'],m['metrics']['largest-contentful-paint'],m['metrics']['total-blocking-time'],m['metrics']['cumulative-layout-shift'],m['metrics']['speed-index'] if 'speed-index' in m['metrics'] else None,'; '.join(r['warnings'])])
sheet('36 cau hinh navigation',headers,rows,{'A':48,'B':50,'C':16,'D':14,'E':16,'F':18,**{c:18 for c in 'GHIJKLMNO'}})
raw=[]
for r in nav:
    s=r['scores'];m=r['metrics']
    raw.append([r['id'],r['startedAt'],r['fetchTime'],r['device'],r['repetition'],s['performance'],s['accessibility'],s['best-practices'],s['seo'],m['first-contentful-paint'],m['largest-contentful-paint'],m['total-blocking-time'],m['cumulative-layout-shift'],r['settings']['formFactor'],r['valid'],r['finalUrl'],str(OUT/r['reportFiles']['html']),r['sha256']['json'],'; '.join(r['runWarnings'])])
sheet('108 luot navigation',['ID','Bắt đầu UTC','FetchTime UTC','Thiết bị','Lần','P','A','BP','SEO','FCP ms','LCP ms','TBT ms','CLS','formFactor gốc','Đúng phép đo kỹ thuật','URL cuối','HTML gốc','SHA256 JSON','Cảnh báo Lighthouse'],raw,{'A':40,'B':29,'C':29,'D':13,**{c:15 for c in 'EFGHIJKLMN'},'O':24,'P':70,'Q':90,'R':70,'S':100})
sheet('Tuong tac trung vi',['Thao tác','Thiết bị','Lượt hợp lệ','Sẵn sàng ms (runner)','Accessibility snapshot','Best Practices snapshot','TBT timespan ms','CLS timespan'],[[r['name'],r['device'],r['validRuns'],r['actionReadyMs'],r['accessibility'],r['bestPractices'],r['tbtMs'],r['cls']] for r in data['flows']],{'A':48,'B':14,**{c:25 for c in 'CDEFGH'}})
sheet('36 luot tuong tac',['ID','Thiết bị','Lần','Bắt đầu UTC','Sẵn sàng ms (runner)','Accessibility snapshot','TBT timespan ms','CLS timespan','Hợp lệ'],[[r['id'],r['device'],r['repetition'],r['startedAt'],r['actionReadyMs'],r['snapshotScores'].get('accessibility'),r['metrics'].get('total-blocking-time'),r['metrics'].get('cumulative-layout-shift'),r['valid']] for r in flows],{'A':42,'B':14,'C':10,'D':29,**{c:24 for c in 'EFGHI'}})
sheet('Moi truong',['Thuộc tính','Giá trị'],[[k,json.dumps(v,ensure_ascii=False) if isinstance(v,(dict,list)) else str(v)] for k,v in env.items()],{'A':30,'B':140})
sheet('Pham vi va gioi han',['Route/phạm vi','Lý do'],[[r['path'],r['reason']] for r in data['exclusions']],{'A':65,'B':130})
sheet('Doi soat',['Thuộc tính','Giá trị'],[['Navigation đã kiểm tra',audit['verifiedNavigationAudits']],['Tương tác đã kiểm tra',audit['verifiedInteractionMeasurements']],['Kết quả đối soát',audit['valid']],['Phương pháp',data['aggregation']],['Lượt sai cấu hình được lưu riêng',len(data['configurationCorrections']['corrections'])],['Không suy rộng','Kết quả lab local; không đại diện production, tải đồng thời, SSE hay kết quả chức năng.']],{'A':48,'B':140})
xlsx = DOCS / (stem+'.xlsx')
book.save(xlsx)
check = load_workbook(xlsx,read_only=True,data_only=True)
assert check['108 luot navigation'].max_row == 109
assert check['36 luot tuong tac'].max_row == 37
check.close()

# Minimal native OOXML Word package; no Word automation or GUI required.
W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
E.register_namespace('w',W)
q=lambda n:'{'+W+'}'+n
def sub(parent,name,attrs=None):return E.SubElement(parent,q(name),{q(k):str(v) for k,v in (attrs or {}).items()})
doc=E.Element(q('document'));body=sub(doc,'body')
def para(text,bold=False,size=24,keep=False):
    p=sub(body,'p');pr=sub(p,'pPr');sub(pr,'spacing',{'after':100,'line':280,'lineRule':'auto'})
    if keep:sub(pr,'keepNext')
    r=sub(p,'r');rp=sub(r,'rPr');sub(rp,'rFonts',{'ascii':'Times New Roman','hAnsi':'Times New Roman'});sub(rp,'sz',{'val':size})
    if bold:sub(rp,'b')
    sub(r,'t').text=text
def table(headers,rows,widths):
    t=sub(body,'tbl');pr=sub(t,'tblPr');sub(pr,'tblW',{'w':sum(widths),'type':'dxa'});sub(pr,'tblLayout',{'type':'fixed'})
    borders=sub(pr,'tblBorders')
    for edge in ['top','left','bottom','right','insideH','insideV']:sub(borders,edge,{'val':'single','sz':4,'color':'94A3B8'})
    grid=sub(t,'tblGrid')
    for width in widths:sub(grid,'gridCol',{'w':width})
    for ri,row in enumerate([headers]+rows):
        tr=sub(t,'tr');tp=sub(tr,'trPr');sub(tp,'cantSplit')
        if ri==0:sub(tp,'tblHeader')
        for value,width in zip(row,widths):
            cell=sub(tr,'tc');cp=sub(cell,'tcPr');sub(cp,'tcW',{'w':width,'type':'dxa'});sub(cp,'vAlign',{'val':'top'})
            if ri==0:sub(cp,'shd',{'fill':'DCEFF0'})
            p=sub(cell,'p');pr=sub(p,'pPr');sub(pr,'spacing',{'after':70})
            r=sub(p,'r');rp=sub(r,'rPr');sub(rp,'rFonts',{'ascii':'Times New Roman','hAnsi':'Times New Roman'});sub(rp,'sz',{'val':20})
            if ri==0:sub(rp,'b')
            sub(r,'t').text=str(value)
para('KẾT QUẢ ĐO LIGHTHOUSE MỞ RỘNG — 28/12/2026',True,30,True)
para('1. Phạm vi và điều kiện đo',True,26,True)
para('Bộ đo gồm 18 trang, mỗi trang đo Mobile và Desktop, lặp ba lần, tổng cộng 108 báo cáo navigation: 102 không có cảnh báo tải và 6 có cảnh báo thời gian chờ ở trang chuyến đi. Sáu trạng thái cùng URL của chuyến đi được kiểm tra thêm bằng 36 kịch bản tương tác; mỗi kịch bản lưu Lighthouse timespan và snapshot, không tính thành lượt tải trang.')
para(f"Môi trường: Windows; {env['cpu']}; RAM {env['memoryGiB']} GiB; Node {env['node']}; Lighthouse {env['lighthouse']}. Frontend production build qua Vite preview, API backend thật; MongoDB Atlas và dịch vụ địa điểm/ảnh từ xa. Phiên bản Chrome có trong REPORT.md và JSON gốc.")
para(f"Frontend: {env['frontend']['branch']} / {env['frontend']['commit']}. Backend: {env['backend']['branch']} / {env['backend']['commit']}. Hash build và JAR được lưu trong environment.json.")
para(f"Dữ liệu chuyến đi riêng: {env['data']['days']} ngày, {env['data']['activities']} hoạt động, 2 thành viên, {env['data']['places']} địa điểm, 6 khoản chi, 3 bình luận và 3 ảnh. Lịch sử chuyến đi được đo theo dữ liệu hiện có của tài khoản, có thể là trạng thái chưa có chuyến hoàn thành.")
para('Mỗi lượt navigation dùng profile Chrome mới, HTTP cache rỗng và trạng thái đăng nhập thật được chuẩn bị trước phép đo. Chỉ giữ storage phục vụ xác thực. Cấu hình mobile/desktop và throttling được đối soát từ từng JSON gốc. Các lượt chạy tuần tự; điểm và metric lấy trung vị riêng của đủ ba lượt, không chọn điểm tốt nhất.')
para('2. Trung vị Performance và LCP',True,26,True)
para('Performance có thang 0–100. LCP bên dưới dùng đơn vị ms; mỗi cột là trung vị độc lập của ba phép đo. Đủ 3/3 lượt cho mỗi thiết bị của từng trang.')
table(['Trang','P Mobile','P Desktop','LCP M (ms)','LCP D (ms)'],[[r[0]+(' *' if r[7] else ''),str(r[2])+('*' if r[7] else ''),str(r[3])+('*' if r[7] else ''),r[4],r[5]] for r in overview],[3900,1050,1050,1500,1500])
para('* Sáu báo cáo trang chuyến đi có cảnh báo quá thời gian chờ. Request chưa kết thúc duy nhất là SSE Fetch text/event-stream đang mở, các request còn lại đã hoàn thành. Các số ở hàng có dấu * chỉ dùng chẩn đoán; chưa dùng công bố hiệu năng tải hoàn chỉnh hoặc đạt ngưỡng. Giữ nguyên cảnh báo mặc định và báo cáo gốc; xem streaming-load-warning-audit.json.')
para('3. Các trạng thái tương tác trong trang chuyến đi',True,26,True)
para('Timespan ghi nhận khoảng tương tác; snapshot kiểm tra trạng thái đã mở. Các thao tác này không có điểm navigation Performance/FCP/LCP. Thời gian sẵn sàng trong Excel do runner quan sát từ lúc click tới điều kiện DOM/ảnh, có chi phí điều phối và không phải INP.')
table(['Thao tác','Thiết bị','A snapshot','TBT (ms)','CLS'],[[r['name'],r['device'],r['accessibility'] if r['accessibility'] is not None else '—',round(r['tbtMs']) if r['tbtMs'] is not None else '—',round(r['cls'],4) if r['cls'] is not None else '—'] for r in data['flows']],[3900,1350,1350,1200,1200])
para('4. Ghi nhận và giới hạn kết luận',True,26,True)
para('Hai trang thư viện/chi tiết mẫu chưa tải nội dung ở phiên anonymous trong preflight: shell gọi API trips nhận 401. Bảng tổng hợp dùng phiên user đăng nhập và ghi riêng vấn đề này. Các route OAuth callback, khôi phục mật khẩu cần token, lời mời và alias được giải thích trong coverage.json; không đưa trang báo thiếu token vào số đo của luồng thành công.')
para('Ba lượt Desktop ban đầu bị áp dụng cấu hình mobile do cờ preset CLI không có tác dụng trong API lập trình; báo cáo gốc được lưu riêng, loại khỏi trung vị và chạy lại với desktopConfig. Một lượt đang chạy bị ngắt khi sửa cấu hình, không được tính. Lịch sử và giải thích được giữ trong configuration-corrections.json.')
para('Ba lượt thử tương tác bị lỗi selector của bộ chạy: dialog HTML, heading bị ẩn trên mobile và nút biểu tượng dùng aria-label trên Desktop. Các receipt này được lưu riêng trong interactions/invalid-setup; selector đã được sửa và các lượt được chạy lại. Không thay đổi ứng dụng hoặc ghi lỗi bộ chạy thành lỗi sản phẩm; hai lượt bị ngắt trước kết quả không được tính.')
para('Kết quả chỉ mô tả phiên bản và môi trường local đã đo; không chứng minh hiệu năng production, tải đồng thời hoặc INP thực địa. Lighthouse không thay thế kiểm thử chức năng, kiểm tra tiếp cận thủ công hoặc phép đo SSE. Điểm SEO của trang sau đăng nhập được giữ theo công cụ nhưng không dùng kết luận khả năng lập chỉ mục của dữ liệu riêng tư.')
para('5. Vị trí bằng chứng',True,26,True)
para('Mở .qa.local/lighthouse-2026-12-28/SUMMARY.html để xem bảng tổng hợp và liên kết từng HTML/JSON gốc. REPORT.md trình bày toàn bộ điểm Performance, Accessibility, Best Practices, SEO và FCP/LCP/TBT/CLS. audit.json đối soát hash, điểm, URL, thiết bị và chế độ đo. Ảnh 06-lighthouse-summary.png là ảnh chụp thật của bảng tổng hợp, có thể dùng làm Ảnh 6.6 với chú thích rõ là bảng trung vị.')
sect=sub(body,'sectPr');sub(sect,'pgSz',{'w':11906,'h':16838});sub(sect,'pgMar',{'top':1134,'bottom':1134,'left':1417,'right':1417,'header':500,'footer':500})
content_types=b'''<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'''
rels=b'''<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'''
docx=DOCS/(stem+'.docx')
with ZipFile(docx,'w',ZIP_DEFLATED) as z:
    z.writestr('[Content_Types].xml',content_types);z.writestr('_rels/.rels',rels);z.writestr('word/document.xml',E.tostring(doc,encoding='utf-8',xml_declaration=True))
with ZipFile(docx) as z:
    assert z.testzip() is None
    for n in z.namelist():E.fromstring(z.read(n))
    d=E.fromstring(z.read('word/document.xml'))
    assert len(d.findall('.//'+q('tbl'))) == 2
shutil.copy2(OUT/'REPORT.md',DOCS/(stem+'.md'))
shutil.copy2(OUT/'summary.json',DOCS/(stem+'.summary.json'))
shutil.copy2(OUT/'audit.json',DOCS/(stem+'.audit.json'))
raw_prefix=os.path.relpath(OUT,DOCS).replace('\\','/')
html=(OUT/'SUMMARY.html').read_text(encoding='utf-8')
for folder in ('lighthouse','interactions'):
    html=html.replace('href="'+folder+'/', 'href="'+raw_prefix+'/'+folder+'/')
for old,new in [('REPORT.md',stem+'.md'),('summary.json',stem+'.summary.json'),('audit.json',stem+'.audit.json')]:
    html=html.replace('href="'+old+'"','href="'+new+'"')
html=html.replace('href="streaming-load-warning-audit.json"','href="'+raw_prefix+'/streaming-load-warning-audit.json"')
(DOCS/(stem+'.html')).write_text(html,encoding='utf-8')
if (OUT/'06-lighthouse-summary.png').exists():
    evidence=DOCS/'minh-chung-kiem-thu-2026-12-28'
    evidence.mkdir(exist_ok=True)
    shutil.copy2(OUT/'06-lighthouse-summary.png',evidence/'06-lighthouse-summary.png')
    if (OUT/'07-lighthouse-trip-mobile-single-run.png').exists():shutil.copy2(OUT/'07-lighthouse-trip-mobile-single-run.png',evidence/'07-lighthouse-trip-mobile-single-run.png')
print(json.dumps({'word':str(docx),'excel':str(xlsx),'navigation':108,'interactions':36,'structuralChecks':'passed'},ensure_ascii=False))
