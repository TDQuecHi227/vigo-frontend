"""Make a new chapter copy with the verified 28-Dec Lighthouse section."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from copy import deepcopy
import hashlib
import json
import re
import struct
import xml.etree.ElementTree as E

ROOT=Path.cwd()
OUT=ROOT/'.qa.local/lighthouse-2026-12-28'
DOCS=ROOT/'docs'
data=json.loads((OUT/'summary.json').read_text(encoding='utf-8'))
assert data['completeNavigation'] and data['completeInteractions']
assert json.loads((OUT/'audit.json').read_text(encoding='utf-8'))['valid']
source=DOCS/'ViGo_Kiem_thu_phan_mem_c6_Frontend_Cho_bo_sung_Backend_2026-12-27'
dest=DOCS/'ViGo_Kiem_thu_phan_mem_c6_Frontend_Lighthouse_2026-12-28'
title='6.4.4. Hiệu năng tải trang bằng Lighthouse'
caption='Bảng 6.10. Trung vị Lighthouse Performance của 18 trang ngày 28/12/2026'
lookup={(r['id'],r['device']):r for r in data['rows']}
targets=json.loads((OUT/'coverage.json').read_text(encoding='utf-8'))['targets']
chrome=json.loads(next((OUT/'lighthouse').glob('*.receipt.json')).read_text(encoding='utf-8'))['browserVersion']
rows=[[t['name']+(' *' if lookup[(t['id'],'mobile')]['warnings'] else ''),str(lookup[(t['id'],'mobile')]['medians']['scores']['performance'])+'/100'+('*' if lookup[(t['id'],'mobile')]['warnings'] else ''),str(lookup[(t['id'],'desktop')]['medians']['scores']['performance'])+'/100'+('*' if lookup[(t['id'],'desktop')]['warnings'] else '')] for t in targets]
intro=[
    'Nhóm chạy lại Lighthouse ngày 28/12/2026 trên 18 trang, gồm tám trang công khai, bảy trang của user đã đăng nhập và ba trang Admin. Mỗi trang được đo Mobile và Desktop, lặp ba lần, tạo 108 báo cáo navigation, gồm 102 không có cảnh báo tải và 6 có cảnh báo thời gian chờ. Bảng 6.10 trình bày trung vị của từng bộ ba; các hàng có cảnh báo được đánh dấu riêng.',
    f"Phiên bản đo: frontend {data['environment']['frontend']['branch']} / {data['environment']['frontend']['commit']}; backend {data['environment']['backend']['branch']} / {data['environment']['backend']['commit']}. Đây là đợt Lighthouse riêng ngày 28/12, không đồng nhất với phiên bản và thời điểm workbook retest ngày 25/12.",
    f'Frontend được build production và phục vụ qua Vite preview; backend local kết nối MongoDB Atlas cùng các dịch vụ địa điểm/ảnh thật. Mỗi lượt dùng profile Chrome mới và HTTP cache rỗng; chỉ giữ trạng thái đăng nhập được chuẩn bị trước phép đo. Cấu hình formFactor, màn hình, throttling, điểm và các metric được đối soát từ từng JSON gốc. Máy đo dùng Intel Core i5-1240P, RAM 15,68 GiB, {chrome} và Lighthouse 13.9.1; hash build, commit frontend/backend và thời gian UTC được lưu trong environment.json và receipt.',
    'Chuyến đi riêng cho phép đo có ba ngày, 10 hoạt động, hai thành viên, ba địa điểm, sáu khoản chi, ba bình luận và ba ảnh. Dữ liệu thực tế của tài khoản được dùng cho dashboard, lịch sử, hồ sơ, thông báo và quản trị; trang lịch sử có trạng thái chưa có chuyến hoàn thành, nên số đo đó không đại diện danh sách lịch sử lớn.',
]
after=[
    '* Trang chuyến đi có 6/6 lượt cảnh báo quá thời gian chờ. Đối soát network-requests trong từng JSON cho thấy request chưa kết thúc duy nhất là SSE Fetch text/event-stream; các request khác đã hoàn thành. Giữ nguyên cảnh báo của Lighthouse; điểm 64/81 và LCP ở hàng có dấu * là số chẩn đoán, chưa dùng kết luận hiệu năng tải hoàn chỉnh hoặc công bố đạt ngưỡng. Xem streaming-load-warning-audit.json. Không suy luận cảnh báo này thành ca chức năng Fail.',
    'Sáu trạng thái cùng URL — thảo luận, phân tích chi tiêu, số dư, album, nhật ký và mở bản đồ — được đo thêm theo Mobile/Desktop, mỗi cấu hình ba lần: 36 kịch bản tương tác. Mỗi kịch bản lưu Lighthouse timespan và snapshot; không gán điểm navigation Performance/FCP/LCP cho modal hoặc tab. Thời gian sẵn sàng do runner quan sát là số riêng, không phải INP. Điểm Accessibility/Best Practices của snapshot và TBT/CLS của timespan nằm trong báo cáo chi tiết.',
    'Hai trang mẫu ở phiên anonymous không tải được nội dung trong preflight do shell gọi API trips và nhận 401; bảng này dùng phiên user đã đăng nhập, đồng thời giữ riêng ghi nhận truy cập công khai. Ba lượt Desktop ban đầu dùng nhầm cấu hình mobile đã được lưu riêng, loại khỏi trung vị và đo lại bằng desktopConfig. Một lượt bị ngắt khi sửa cấu hình không có báo cáo hợp lệ và không được tính.',
    'Kết quả là phép đo lab của phiên bản đang ghi nhận trên localhost, không phải số liệu production, tải đồng thời, INP thực địa hoặc độ trễ SSE. Điểm SEO của trang riêng tư được lưu theo công cụ nhưng không dùng kết luận khả năng lập chỉ mục. Lighthouse không thay kiểm thử chức năng hoặc kiểm tra tiếp cận thủ công. Bộ 296 ca retest ngày 25/12 và kết quả SSE trong mục 6.4.3 được giữ nguyên.',
    'Bằng chứng: .qa.local/lighthouse-2026-12-28/SUMMARY.html dẫn đến cả ba báo cáo HTML/JSON của từng trang/thiết bị; REPORT.md, summary.json và Excel ViGo_Lighthouse_Day_Du_2026-12-28.xlsx có toàn bộ điểm và FCP/LCP/TBT/CLS; audit.json đối soát các báo cáo gốc. Số liệu Lighthouse ngày 21/12/2026 được giữ trong thư mục lịch sử, không trộn vào trung vị của đợt đo này.',
]
md=['### '+title,'']
for p in intro:md.extend([p,''])
md.extend(['**'+caption+'**','','| Trang / phạm vi | Mobile mô phỏng | Desktop |','|---|---:|---:|'])
md.extend('| '+' | '.join(row)+' |' for row in rows)
md.append('')
for p in after:md.extend([p,''])
md.extend(['**Ảnh 6.6. Bảng trung vị Lighthouse ngày 28/12/2026, tổng hợp từ đủ ba lần đo cho mỗi trang/thiết bị.**','','![Bảng Lighthouse 18 trang](minh-chung-kiem-thu-2026-12-28/06-lighthouse-summary.png)',''])
section='\n'.join(md)
original=source.with_suffix('.md').read_text(encoding='utf-8')
pattern=r'(?ms)^### 6\.4\.4\.[^\n]*\n.*?(?=^### 6\.4\.5\.)'
match=re.search(pattern,original);assert match
updated=original[:match.start()]+section+'\n'+original[match.end():]
dest.with_suffix('.md').write_text(updated,encoding='utf-8')
(DOCS/'MUC_6_4_4_LIGHTHOUSE_DO_LAI_2026-12-28.md').write_text(section,encoding='utf-8')

W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
R='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
WP='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
A='http://schemas.openxmlformats.org/drawingml/2006/main'
PIC='http://schemas.openxmlformats.org/drawingml/2006/picture'
for pre,uri in [('w',W),('r',R),('wp',WP),('a',A),('pic',PIC)]:E.register_namespace(pre,uri)
q=lambda n:'{'+W+'}'+n
def sub(parent,name,attrs=None):return E.SubElement(parent,q(name),{q(k):str(v) for k,v in (attrs or {}).items()})
def text(n):return ''.join(t.text or '' for t in n.iter(q('t')))
with ZipFile(source.with_suffix('.docx')) as z:package={n:z.read(n) for n in z.namelist()}
doc=E.fromstring(package['word/document.xml']);body=doc.find(q('body'));old=list(body)
start=next(i for i,n in enumerate(old) if n.tag==q('p') and text(n).startswith('6.4.4.'))
end=next(i for i,n in enumerate(old[start+1:],start+1) if n.tag==q('p') and text(n).startswith('6.4.5.'))
before=[text(n) for n in old[:start]];following=[text(n) for n in old[end:]]
new=E.Element(q('body'))
def para(parent,value,bold=False,size=26,style='Normal',keep=False):
    p=sub(parent,'p');pr=sub(p,'pPr');sub(pr,'pStyle',{'val':style});sub(pr,'spacing',{'after':100,'line':280,'lineRule':'auto'})
    if keep:sub(pr,'keepNext')
    r=sub(p,'r');rp=sub(r,'rPr');sub(rp,'rFonts',{'ascii':'Times New Roman','hAnsi':'Times New Roman'});sub(rp,'sz',{'val':size})
    if bold:sub(rp,'b')
    sub(r,'t').text=value
    return p
para(new,title,True,26,'Heading2',True)
for p in intro:para(new,p)
para(new,caption,False,23,keep=True)
t=sub(new,'tbl');pr=sub(t,'tblPr');sub(pr,'tblW',{'w':9070,'type':'dxa'});sub(pr,'tblLayout',{'type':'fixed'})
b=sub(pr,'tblBorders')
for edge in ['top','left','bottom','right','insideH','insideV']:sub(b,edge,{'val':'single','sz':4,'color':'777777'})
grid=sub(t,'tblGrid')
for width in [5070,2000,2000]:sub(grid,'gridCol',{'w':width})
for ri,row in enumerate([['Trang / phạm vi','Mobile mô phỏng','Desktop']]+rows):
    tr=sub(t,'tr');tp=sub(tr,'trPr');sub(tp,'cantSplit')
    if ri==0:sub(tp,'tblHeader')
    for value,width in zip(row,[5070,2000,2000]):
        cell=sub(tr,'tc');cp=sub(cell,'tcPr');sub(cp,'tcW',{'w':width,'type':'dxa'});sub(cp,'vAlign',{'val':'top'})
        if ri==0:sub(cp,'shd',{'fill':'DCEFF0'})
        para(cell,value,ri==0,22)
for p in after:para(new,p)

image=OUT/'06-lighthouse-summary.png'
assert image.exists()
image_name='word/media/lighthouse-summary-20261228.png'
rid='rIdLighthouse20261228'
rels=E.fromstring(package['word/_rels/document.xml.rels'])
assert not any(r.get('Id')==rid for r in rels)
E.SubElement(rels,'{http://schemas.openxmlformats.org/package/2006/relationships}Relationship',{'Id':rid,'Type':R+'/image','Target':'media/lighthouse-summary-20261228.png'})
package['word/_rels/document.xml.rels']=E.tostring(rels,encoding='utf-8',xml_declaration=True)
package[image_name]=image.read_bytes()
width,height=struct.unpack('>II',image.read_bytes()[16:24]);cx=5_500_000;cy=round(cx*height/width)
image_p=sub(new,'p');image_r=sub(image_p,'r');drawing=sub(image_r,'drawing')
inline=E.SubElement(drawing,'{'+WP+'}inline',{'distT':'0','distB':'0','distL':'0','distR':'0'})
E.SubElement(inline,'{'+WP+'}extent',{'cx':str(cx),'cy':str(cy)})
ids=[int(n.get('id','0')) for n in doc.iter('{'+WP+'}docPr')];image_id=max(ids+[0])+1
E.SubElement(inline,'{'+WP+'}docPr',{'id':str(image_id),'name':'Lighthouse 18 pages 2026-12-28'})
graphic=E.SubElement(inline,'{'+A+'}graphic');gd=E.SubElement(graphic,'{'+A+'}graphicData',{'uri':PIC});pic=E.SubElement(gd,'{'+PIC+'}pic')
nv=E.SubElement(pic,'{'+PIC+'}nvPicPr');E.SubElement(nv,'{'+PIC+'}cNvPr',{'id':'0','name':image.name});E.SubElement(nv,'{'+PIC+'}cNvPicPr')
fill=E.SubElement(pic,'{'+PIC+'}blipFill');E.SubElement(fill,'{'+A+'}blip',{'{'+R+'}embed':rid});stretch=E.SubElement(fill,'{'+A+'}stretch');E.SubElement(stretch,'{'+A+'}fillRect')
sp=E.SubElement(pic,'{'+PIC+'}spPr');xf=E.SubElement(sp,'{'+A+'}xfrm');E.SubElement(xf,'{'+A+'}off',{'x':'0','y':'0'});E.SubElement(xf,'{'+A+'}ext',{'cx':str(cx),'cy':str(cy)});geom=E.SubElement(sp,'{'+A+'}prstGeom',{'prst':'rect'});E.SubElement(geom,'{'+A+'}avLst')
para(new,'Ảnh 6.6. Bảng trung vị Lighthouse ngày 28/12/2026; tổng hợp từ đủ ba lần đo cho mỗi trang/thiết bị.',False,23)
for n in old[start:end]:body.remove(n)
for i,n in enumerate(list(new),start):body.insert(i,n)
package['word/document.xml']=E.tostring(doc,encoding='utf-8',xml_declaration=True)
with ZipFile(dest.with_suffix('.docx'),'w',ZIP_DEFLATED) as z:
    for name,value in package.items():z.writestr(name,value)
with ZipFile(dest.with_suffix('.docx')) as z:
    assert z.testzip() is None
    for name in z.namelist():
        if name.endswith(('.xml','.rels')):E.fromstring(z.read(name))
    final=E.fromstring(z.read('word/document.xml'));nodes=list(final.find(q('body')))
    ns=next(i for i,n in enumerate(nodes) if n.tag==q('p') and text(n).startswith('6.4.4.'))
    ne=next(i for i,n in enumerate(nodes[ns+1:],ns+1) if n.tag==q('p') and text(n).startswith('6.4.5.'))
    assert [text(n) for n in nodes[:ns]]==before and [text(n) for n in nodes[ne:]]==following
    assert len(final.findall('.//'+q('tbl')))==13
    assert len(final.findall('.//'+q('drawing')))==4
    assert all('B0'+str(i) in text(final) for i in range(1,8))
    for name,value in package.items():
        if name.startswith('word/media/') and name!=image_name:assert z.read(name)==value
print(json.dumps({'fullChapterWord':str(dest.with_suffix('.docx')),'tables':13,'images':4,'outsideSection644Preserved':True,'workbook296AndSSEUnchanged':True},ensure_ascii=False))
