import { expect, test, type Page, type Locator } from '@playwright/test';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { apiURL } from '../support/session';
import { BookContext, PrerequisiteError, type Handler, type Item, type Member, type Settlement, type Trip } from './context';
import { isolatedUsers, type IsolatedUser } from './isolated-users';
import { auth } from './auth';
import { inbox, mailAccount, registerMailAccount } from './mail';
import { fixtureDatabase } from './database';
import { maps, placedTrip, anotherPlace } from './places';
import { votes } from './votes';
import { streams } from './streams';
import { food } from './food';
import { integration } from './integration';
import { delivery } from './delivery';
import { confirmed } from './confirmed';
import { confirmedAssets } from './confirmed-assets';

async function loginDisposable(c: BookContext, user: Pick<IsolatedUser,'email'|'password'>, password = user.password) {
  const page = await c.anonymousPage(); await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  const response = page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/auth/login'));
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  expect((await response).status()).toBe(200); await expect(page).toHaveURL(/\/home$/);
  return page;
}

async function dashboardLogout(page: Page) {
  await page.goto('/home');
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/\/(?:login)?(?:\?.*)?$/);
  expect(await page.evaluate(() => localStorage.getItem('vigo_access_token'))).toBeNull();
}

async function routeNumbers(detail: Locator, leg: {distanceMeters:number;durationSeconds:number}) {
  const caption=detail.getByText(/Cách điểm trước:/);await expect(caption).toBeVisible();
  const text=await caption.innerText();const distance=text.match(/([\d.,]+)\s*(km|m)\b/);expect(distance).not.toBeNull();
  const meters=Number(distance![1].replace(',','.'))*(distance![2]==='km'?1000:1);
  expect(Math.abs(meters-leg.distanceMeters)).toBeLessThanOrEqual(distance![2]==='km'?51:1);
  const hours=Number(text.match(/(\d+)\s*giờ/)?.[1]||0);const minutes=Number(text.match(/(\d+)\s*phút/)?.[1]||0);
  expect(hours*60+minutes).toBeGreaterThan(0);expect(Math.abs((hours*60+minutes)*60-leg.durationSeconds)).toBeLessThanOrEqual(60);
}

const handlers: Record<string, Handler> = {
  'VIGO-MAP-021': async c => {
    const f=await placedTrip(c);const page=await c.page();
    const response=page.waitForResponse(r=>r.url().includes('/itinerary/days/1/route?')&&r.request().method()==='GET');
    await page.goto(`/trips/${f.t.id}`);const r=await response;if([429,502,503,504].includes(r.status()))c.block(`Goong route chưa sẵn sàng: HTTP ${r.status()}.`);expect(r.status()).toBe(200);
    const route=await r.json() as {polyline:unknown[];legs:Array<{fromPlaceId:string;toPlaceId:string;distanceMeters:number;durationSeconds:number}>};
    expect(route.legs).toHaveLength(1);expect(route.legs[0]).toMatchObject({fromPlaceId:f.one.id,toPlaceId:f.two.id});expect(route.polyline.length).toBeGreaterThan(1);
    await expect(page.locator('.vigo-map-marker')).toHaveCount(2);await page.locator('.vigo-map-marker').nth(1).click();
    const detail=page.getByRole('region',{name:`Chi tiết ${f.two.name}`,exact:true});await expect(detail).toBeVisible();
    const leg=route.legs[0];const distance=leg.distanceMeters<1000?`${Math.round(leg.distanceMeters)} m`:`${(leg.distanceMeters/1000).toFixed(1)} km`;
    await routeNumbers(detail,leg);
    await expect(page.locator('.leaflet-overlay-pane path.leaflet-interactive').first()).toBeVisible();
    c.note(`Goong route thật đúng hai placeId, polyline>${1} điểm; popup điểm đến hiển thị ${distance}, nguồn duration=${leg.durationSeconds}s. Không yêu cầu widget tuyến đường cũ.`);
  },
  'VIGO-MAP-024': async c => {
    const f=await placedTrip(c);const third=await anotherPlace(c,'Thien vien Truc Lam Da Lat');const page=await c.page();let calls=0;
    await page.route('**/itinerary/days/1/route?*',async request=>{const response=await request.fetch();calls++;if(calls===1)await new Promise(resolve=>setTimeout(resolve,1800));await request.fulfill({response}).catch(()=>undefined);});
    const started=page.waitForRequest(r=>r.url().includes('/itinerary/days/1/route?'));await page.goto(`/trips/${f.t.id}`);await started;
    const latest=page.waitForResponse(async r=>{if(!r.url().includes('/itinerary/days/1/route?')||r.status()!==200)return false;try{return (await r.json()).legs?.some((leg:{toPlaceId:string})=>leg.toPlaceId===third.id);}catch{return false;}});
    await c.json('organizer','PATCH',`/trips/${f.t.id}/itinerary/items/${f.items[1].id}`,{placeId:third.id,expectedVersion:f.items[1].version});const current=await (await latest).json();
    await expect(page.locator('.vigo-map-marker')).toHaveCount(2);await page.locator('.vigo-map-marker').nth(1).click();
    const detail=page.getByRole('region',{name:`Chi tiết ${third.name}`,exact:true});await expect(detail).toBeVisible({timeout:20000});
    await page.waitForTimeout(2200);await expect(detail).toBeVisible();await expect(page.getByRole('region',{name:`Chi tiết ${f.two.name}`,exact:true})).toHaveCount(0);
    const leg=current.legs.find((value:{toPlaceId:string})=>value.toPlaceId===third.id);expect(leg.fromPlaceId).toBe(f.one.id);await routeNumbers(detail,leg);await expect(page.locator('.leaflet-overlay-pane path.leaflet-interactive').first()).toBeVisible();
    c.note(`Đổi B sang C khi response A→B chậm: sau response cũ, popup chỉ còn C và số liệu khớp A→C (${leg.distanceMeters}m/${leg.durationSeconds}s), tuyến vẫn hiện.`);
  },
  'VIGO-MAP-025': async c => {
    const f=await placedTrip(c);const page=await c.page();const coordinates=[f.one,f.two].map(p=>({latitude:p.latitude,longitude:p.longitude}));
    await page.route('**/itinerary/days/1/route?*',r=>r.fulfill({json:{tripId:f.t.id,dayNumber:1,vehicle:'car',totalDistanceMeters:1500,totalDurationSeconds:120,legs:[{fromItemId:f.items[0].id,toItemId:f.items[1].id,fromPlaceId:f.one.id,toPlaceId:f.two.id,distanceMeters:1500,durationSeconds:120,polyline:coordinates}],polyline:coordinates}}));
    await page.goto(`/trips/${f.t.id}`);await expect(page.locator('.vigo-map-marker')).toHaveCount(2);await page.locator('.vigo-map-marker').nth(1).click();
    const detail=page.getByRole('region',{name:`Chi tiết ${f.two.name}`,exact:true});await expect(detail.getByText(/1[,.]5\s*km/)).toBeVisible();await expect(detail.getByText(/2\s*phút/)).toBeVisible();
    c.note('Fixture response route ở Chrome: 1500 m/120 s hiển thị 1.5 km/2 phút trong popup mới; chỉ chứng minh đổi đơn vị UI, không phải kết quả định tuyến Goong thật.');
  },
  'VIGO-AUTH-007': async c => {
    const account=await registerMailAccount(c);
    await loginDisposable(c,account);
    c.note('Sau OTP thật, đăng nhập bằng form thành công; hoàn tất E2E đăng ký và kích hoạt tài khoản qua email, không dùng USER đã xác minh từ DB làm thay bước đăng ký.');
  },
  'VIGO-AUTH-009': async c => {
    const account=await mailAccount(c);const page=await c.anonymousPage();await page.goto('/register');
    await page.getByLabel('Họ và tên',{exact:true}).fill(account.displayName);
    await page.getByLabel('Email',{exact:true}).fill(account.email);await page.getByRole('checkbox').check();
    let requests=0;page.on('request',r=>{if(r.method()==='POST'&&r.url().endsWith('/auth/register')) requests++;});
    for(const password of ['a'.repeat(7),'a'.repeat(73),'á'.repeat(37)]) {
      await page.getByLabel('Mật khẩu',{exact:true}).fill(password);await page.getByLabel('Nhập lại mật khẩu',{exact:true}).fill(password);
      await page.getByRole('button',{name:'Đăng ký',exact:true}).click();
      await expect(page.getByText(/Mật khẩu cần ít nhất|Mật khẩu quá dài/).first()).toBeVisible();expect(requests).toBe(0);
      const response=await c.request.post(apiURL('/auth/register'),{data:{displayName:account.displayName,email:account.email,password}});expect(response.status()).toBe(400);
      c.note(`Mật khẩu ngoài biên ${password.length} ký tự/${Buffer.byteLength(password)} byte: UI không gửi request, API trực tiếp=400.`);
    }
    for(const size of [8,72]) {const valid=await registerMailAccount(c,true,'a'.repeat(size));await loginDisposable(c,valid);c.note(`Biên hợp lệ ${size} byte: đăng ký UI, OTP email thật và đăng nhập UI đạt.`);}
  },
  'VIGO-AUTH-013': async c => {await resetUsingMail(c);},
  'VIGO-AUTH-014': async c => {
    const known=await registerMailAccount(c);const unknown=await mailAccount(c);
    const first=await c.request.post(apiURL('/auth/forgot-password'),{data:{email:known.email}});
    const second=await c.request.post(apiURL('/auth/forgot-password'),{data:{email:unknown.email}});
    expect(first.status()).toBe(200);expect(second.status()).toBe(200);
    expect(await second.json()).toEqual(await first.json());
    expect((await inbox(known.email,'reset')).found).toBe(true);expect((await inbox(unknown.email,'none')).found).toBe(false);
    const state=await promisify(execFile)(process.execPath,['e2e/tools/mail-fixture-cleanup.mjs',unknown.receipt,'--inspect'],{windowsHide:true,timeout:35000});
    const inspected=JSON.parse(state.stdout);expect(inspected.ok).toBe(true);expect(inspected.accountExists).toBe(false);expect(inspected.resetRecordExists).toBe(false);
    c.note('Email có/không có tài khoản: cùng HTTP 200 và cùng response; đối chứng có tài khoản nhận thư reset thật, địa chỉ chưa đăng ký không nhận thư trong cửa sổ quan sát và không có user/reset record trong DB.');
  },
  'VIGO-AUTH-015': async c => {
    const file=resolve('.qa.local/retest-2026-12-25/private-expired-reset.json');
    if(!existsSync(file)) c.block('Chưa chuẩn bị được link reset thật chờ hết hạn tự nhiên.');
    const fixture=JSON.parse(readFileSync(file,'utf8')) as {account:{email:string;password:string};token:string;expectedExpiry:string;receipt:string};
    if(Date.parse(fixture.expectedExpiry)+2000>Date.now()) c.block('Link reset thật chưa hết hạn tự nhiên; giữ fixture để thử lại sau.');
    c.cleanupTasks.push(async()=>{const r=await promisify(execFile)(process.execPath,['e2e/tools/mail-fixture-cleanup.mjs',fixture.receipt],{windowsHide:true,timeout:35000});expect(JSON.parse(r.stdout).ok).toBe(true);});
    const page=await c.anonymousPage();await openReset(page,fixture.token);
    const response=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/auth/reset-password'));
    await fillReset(page,'ExpiredNotApplied!2026');expect((await response).status()).toBe(400);
    await expect(page.getByRole('alert')).toBeVisible();await loginDisposable(c,fixture.account);
    c.note(`Link reset nhận từ email thật đã qua hạn tự nhiên (hạn dự kiến ${fixture.expectedExpiry}); UI submit=400, mật khẩu cũ vẫn đăng nhập được. Không chỉnh hash/token/clock server để giả hết hạn.`);
  },
  'VIGO-AUTH-016': async c => {
    const reset=await resetUsingMail(c);
    const repeated=await c.request.post(apiURL('/auth/reset-password'),{data:{token:reset.token,newPassword:'ReusedNotApplied!2026'}});
    expect(repeated.status()).toBe(400);await loginDisposable(c,reset.account,reset.password);
    c.note('Dùng lại đúng link reset đã hoàn tất từ email thật: HTTP 400; mật khẩu đã đổi lần đầu vẫn đăng nhập được.');
  },
  'VIGO-AUTH-017': async c => {
    const account=await registerMailAccount(c);const token=await requestReset(c,account.email);
    const invalid=token.slice(0,-1)+(token.endsWith('A')?'B':'A');
    const page=await c.anonymousPage();await openReset(page,invalid);
    const response=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/auth/reset-password'));
    await fillReset(page,'InvalidNotApplied!2026');expect((await response).status()).toBe(400);await expect(page.getByRole('alert')).toBeVisible();
    await loginDisposable(c,account);c.note('Link thật được nhận qua email; sửa một ký tự rồi submit bằng form: HTTP 400, UI báo lỗi và mật khẩu cũ vẫn đăng nhập được.');
  },
  'VIGO-AUTH-010': async c => {
    const [user] = await isolatedUsers(c); const password = `Changed!${Date.now()}`;
    const page = await loginDisposable(c,user); await page.goto('/profile');
    await page.getByLabel('Mật khẩu hiện tại',{exact:true}).fill(user.password);
    await page.getByLabel('Mật khẩu mới',{exact:true}).fill(password);
    await page.getByLabel('Xác nhận mật khẩu mới',{exact:true}).fill(password);
    await page.getByRole('button',{name:'Đổi mật khẩu',exact:true}).click();
    const response = page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/auth/change-password'));
    await page.getByRole('dialog').getByRole('button',{name:'Xác nhận đổi mật khẩu',exact:true}).click();
    expect((await response).status()).toBe(200); await expect(page).toHaveURL(/\/login$/);
    const old = await c.request.post(apiURL('/auth/login'),{data:{email:user.email,password:user.password}});
    expect(old.status()).toBe(401);
    await loginDisposable(c,user,password);
    c.note('USER fixture riêng: đổi mật khẩu bằng form Hồ sơ và modal xác nhận; API=200, tự logout, mật khẩu cũ login=401, mật khẩu mới login UI=200. Không đổi credential tài khoản dùng chung.');
  },
  'VIGO-AUTH-011': async c => {
    const [user] = await isolatedUsers(c); const page=await loginDisposable(c,user);
    await page.goto('/profile');
    await page.getByLabel('Mật khẩu hiện tại',{exact:true}).fill('IntentionallyWrong!2026');
    await page.getByLabel('Mật khẩu mới',{exact:true}).fill('NotApplied!2026');
    await page.getByLabel('Xác nhận mật khẩu mới',{exact:true}).fill('NotApplied!2026');
    await page.getByRole('button',{name:'Đổi mật khẩu',exact:true}).click();
    const response=page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/auth/change-password'));
    await page.getByRole('dialog').getByRole('button',{name:'Xác nhận đổi mật khẩu',exact:true}).click();
    const status=(await response).status();expect([400,401]).toContain(status);
    await expect(page.getByText(/mật khẩu.*không đúng|mật khẩu.*không chính xác|sai mật khẩu/i).first()).toBeVisible();
    await dashboardLogout(page); await loginDisposable(c,user);
    c.note(`USER fixture riêng: nhập sai mật khẩu hiện tại, API=${status}; UI báo lỗi, logout và đăng nhập lại mật khẩu cũ thành công. Không thay mật khẩu tài khoản thật.`);
  },
  'VIGO-AUTH-001': async c => {
    const { page, session } = await c.loginUI();
    await expect(page.getByRole('region', { name: 'Chuyến đi sắp tới', exact: true })).toBeVisible();
    const response = page.waitForResponse(r => r.request().method() === 'GET' && /\/trips\?/.test(r.url()));
    await page.reload(); expect((await response).status()).toBe(200);
    await expect(page).toHaveURL(/\/home$/);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vigo_user_info') || '{}').id)).toBe(session.user.id);
    await expect(page.getByRole('region', { name: 'Chuyến đi sắp tới', exact: true })).toBeVisible();
    c.note('Đăng nhập form thành công; dashboard mới hiển thị, GET danh sách sau reload=200 và userId không đổi. Locator cũ Chuyến Đi Của Bạn không còn phù hợp.');
  },
  'VIGO-AUTH-022': async c => {
    const { page, session } = await c.loginUI();
    await dashboardLogout(page);
    await page.goto('/home'); await expect(page).toHaveURL(/\/login$/);
    const response = await c.request.post(apiURL('/auth/refresh'), { data: { refreshToken: session.refreshToken } });
    c.note(`Đăng xuất qua nút sidebar dashboard mới, localStorage đã xóa. Refresh token đúng phiên vừa logout: HTTP ${response.status()}.`);
    if (response.ok()) c.sessions.push((await response.json()).data);
    expect(response.status()).toBe(401);
  },
  'VIGO-UI-004': async c => {
    const trip = await c.newTrip(); const { page } = await c.loginUI();
    await page.goto(`/trips/${trip.id}`); await expect(page.getByRole('banner').getByText(trip.name, { exact: true })).toBeVisible();
    await dashboardLogout(page);
    await c.loginUI('member', page);
    await expect(page.getByRole('link', { name: trip.name, exact: true })).toHaveCount(0);
    await page.goBack(); await page.reload();
    await expect(page.getByText(trip.name, { exact: true })).toHaveCount(0);
    await page.goto(`/trips/${trip.id}`); await expect(page.getByText(trip.name, { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vigo_user_info') || '{}').id)).toBe(c.user('member'));
    c.note('A mở chuyến riêng rồi logout qua sidebar; B đăng nhập, back/reload và mở URL trực tiếp không thấy dữ liệu chuyến của A.');
  },
  'VIGO-UI-007': async c => {
    const trip=await c.newTrip();
    for(const width of [360,768,1440]) {
      const login=await c.anonymousPage();await login.setViewportSize({width,height:900});await login.goto('/login');
      await login.getByLabel('Email',{exact:true}).fill('viewport@example.test');
      await expect(login.getByRole('button',{name:'Đăng nhập',exact:true})).toBeVisible();
      expect(await login.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
      const page=await c.page('organizer',{width,height:900});
      await page.goto('/home');await expect(page.getByRole('region',{name:'Chuyến đi sắp tới',exact:true})).toBeVisible();
      const create=width<1024?page.locator('main').getByRole('button',{name:'Tạo chuyến đi',exact:true}):page.getByRole('button',{name:'Tạo chuyến đi mới',exact:true});await create.click();await expect(page.getByRole('dialog')).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
      await page.getByRole('dialog').getByRole('button',{name:'Đóng cửa sổ',exact:true}).click();
      await page.goto(`/trips/${trip.id}`);await expect(page.getByRole('banner').getByText(trip.name,{exact:true})).toBeVisible();
      await page.getByTitle('Tùy chọn ngày',{exact:true}).first().click();await page.getByRole('button',{name:'Thêm hoạt động chi tiết',exact:true}).click();
      await expect(page.getByRole('dialog')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
      c.note(`Login/dashboard mới/chi tiết chuyến và form hiển thị, nhập liệu được, không tràn ngang ở ${width}px.`);
    }
  },
  'VIGO-ITIN-009': async c => {
    const trip=await c.newTrip();const first=await c.item(trip);const day=(await c.days(trip))[0];
    const second=await c.json<Item>('organizer','POST',`/trips/${trip.id}/itinerary/days/${day.id}/items`,{title:`${c.tag}_H2`,startTime:'11:00',endTime:'12:00'},201);
    const page=await c.showTrip(trip);
    const source=page.locator(`#timeline-item-${second.id}`).getByRole('button',{name:'Kéo sắp xếp hoạt động',exact:true});
    const target=page.locator(`#timeline-item-${first.id}`);await target.scrollIntoViewIfNeeded();await source.scrollIntoViewIfNeeded();
    const a=(await source.boundingBox())!,b=(await target.boundingBox())!;
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
    await page.mouse.move(a.x+a.width/2+12,a.y+a.height/2,{steps:4});await page.waitForTimeout(150);
    await page.mouse.move(b.x+60,b.y+15,{steps:25});await page.waitForTimeout(200);await page.mouse.up();
    await expect.poll(async()=>(await c.days(trip))[0].items.map(i=>i.id)).toEqual([second.id,first.id]);
    await page.reload();const ids=(await c.days(trip))[0].items.map(i=>i.id);expect(ids).toEqual([second.id,first.id]);expect(new Set(ids).size).toBe(2);
    c.note('Kéo thật bằng pointer ở tay nắm từ hoạt động thứ hai lên trước hoạt động thứ nhất; đối chiếu thứ tự API và sau reload, đúng hai id không trùng. Lượt cũ dùng thao tác bàn phím chưa xác nhận sensor đã kích hoạt.');
  },
  'VIGO-FOOD-010': async c => {
    let trip=await c.newTrip();trip=await c.json<Trip>('organizer','PATCH',`/trips/${trip.id}`,{destination:`E2E ${trip.id}`,expectedCollaborationVersion:trip.collaborationVersion});
    await fixtureDatabase('seed-food',trip.id);const day=(await c.days(trip))[0];
    const item=await c.json<Item>('organizer','POST',`/trips/${trip.id}/itinerary/days/${day.id}/items`,{title:`${c.tag}_meal`,startTime:'12:00',endTime:'13:00'},201);
    const query=()=>c.json<{anchor:{source:string;latitude:number|null;longitude:number|null};suggestions:Array<{distanceMeters:number|null;score:number}>}>('organizer','GET',`/trips/${trip.id}/itinerary/items/${item.id}/food-suggestions?limit=20&radiusMeters=3000`);
    expect((await query()).anchor).toMatchObject({source:'TRIP_CENTER',latitude:11.9404,longitude:108.4583});
    await fixtureDatabase('clear-anchor',trip.id);const result=await query();
    expect(result.anchor).toMatchObject({source:'NONE',latitude:null,longitude:null});expect(result.suggestions).toHaveLength(12);
    expect(result.suggestions.every(q=>q.distanceMeters===null&&Number.isFinite(q.score)&&q.score>=0&&q.score<=100)).toBe(true);
    await c.showTrip(trip);c.note(`API thật: thiếu điểm neo dùng source=NONE, 12 quán đối chứng vẫn có score hữu hạn trong [0,100], distance=null. Score=${result.suggestions.map(q=>q.score).join(',')}. Unit scorer thiếu metadata được kiểm tra riêng, không suy diễn giờ/giá thiếu.`);
  },
  'VIGO-EXP-009': async c => {
    const trip=await c.newTrip({join:true});
    const body={description:c.tag,amount:1000.5,payerId:c.user('organizer'),splitMethod:'EQUAL',participantIds:['organizer','member','viewer'].map(role=>c.user(role as 'organizer')),category:'FOOD'};
    const response=await c.raw('organizer','POST',`/trips/${trip.id}/expenses`,body);expect(response.status()).toBe(400);
    expect(await c.json<unknown[]>('organizer','GET',`/trips/${trip.id}/expenses`)).toHaveLength(0);expect((await c.balances(trip)).totalSpent).toBe(0);
    const control=await c.expense(trip,1000);expect(control.amount).toBe(1000);expect(control.shares.reduce((sum,s)=>sum+s.amount,0)).toBe(1000);
    c.note('1000.5 VND bị 400, không thêm khoản chi và totalSpent=0. Đối chứng cùng cấu trúc với 1000 VND được nhận, các phần chia nguyên và tổng=1000.');
  },
  'VIGO-SETTLE-005': async c => {
    const trip=await c.newTrip({join:true});await c.expense(trip,200000,'organizer',['organizer','member']);
    const balances=async()=>Object.fromEntries((await c.balances(trip)).members.map(m=>[m.userId,m.netBalance]));
    const before=await balances();const body={fromMemberId:c.user('member'),toMemberId:c.user('organizer'),note:c.tag};
    for(const amount of [-1,0,100.5]) {
      const response=await c.raw('member','POST',`/trips/${trip.id}/settlements`,{...body,amount});c.note(`Settlement ${amount} VND: HTTP ${response.status()}.`);expect(response.status()).toBe(400);
      expect(await balances()).toEqual(before);expect(await c.json<unknown[]>('organizer','GET',`/trips/${trip.id}/settlements`)).toHaveLength(0);
    }
    const control=await c.json<Settlement>('member','POST',`/trips/${trip.id}/settlements`,{...body,amount:1},201);expect(control.status).toBe('PENDING_CONFIRMATION');expect(control.amount).toBe(1);expect(await balances()).toEqual(before);
    c.note(`Tất cả payload có đủ fromMemberId/toMemberId hợp lệ. Ba giá trị sai không tạo bản ghi hoặc đổi số dư; đối chứng 1 VND được nhận. Net balances trước/sau=${JSON.stringify(before)}.`);
  },
  'VIGO-TRIP-003': async c => {
    const page = await c.page(); await page.goto('/home');
    await page.getByRole('button', { name: /Tạo chuyến đi/i }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Tên chuyến đi', { exact: true }).fill(c.tag);
    await dialog.getByPlaceholder('Nhập thành phố (VD: Vũng Tàu, Đà Nẵng, Nha Trang...)').fill('Đà Lạt');
    const start = new Date(); start.setUTCDate(start.getUTCDate() + 14);
    const end = new Date(start); end.setUTCDate(end.getUTCDate() - 1);
    await dialog.getByLabel('Ngày bắt đầu', { exact: true }).fill(start.toISOString().slice(0,10));
    const endInput = dialog.getByLabel('Ngày kết thúc', { exact: true });
    await endInput.fill(end.toISOString().slice(0,10));
    let requests = 0;
    page.on('request', r => { if (r.method() === 'POST' && r.url().endsWith('/api/trips')) requests++; });
    await dialog.getByRole('button', { name: 'Tạo Chuyến Đi Ngay', exact: true }).click();
    const validation = await endInput.evaluate((input: HTMLInputElement) => ({ valid: input.validity.valid, message: input.validationMessage, min: input.min, value: input.value }));
    expect(validation.valid).toBe(false); expect(validation.message.length).toBeGreaterThan(0);
    expect(requests).toBe(0);
    const list = await c.json<{ content: Trip[] }>('organizer','GET','/trips?page=0&size=100');
    expect(list.content.some(t => t.name === c.tag)).toBe(false);
    c.note(`Trình duyệt chặn ngày kết thúc trước ngày bắt đầu bằng native min validation. valid=false, POST count=0, không có chuyến mới. min=${validation.min}; value=${validation.value}. Không bắt buộc phải đồng thời có thông báo Zod vì native validation chạy trước submit.`);
  },
  'VIGO-TRIP-007': async c => {
    const trip = await c.newTrip(); await c.item(trip);
    const page = await c.page(); await page.goto('/home');
    await page.getByRole('button', { name: `Tùy chọn chuyến đi ${trip.name}`, exact: true }).click();
    await page.getByRole('menu', { name: `Thao tác cho ${trip.name}`, exact: true }).getByRole('menuitem', { name: 'Xóa chuyến đi', exact: true }).click();
    const dialog = page.getByRole('dialog'); await expect(dialog.getByRole('heading', { name: 'Xóa chuyến đi?', exact: true })).toBeVisible();
    const response = page.waitForResponse(r => r.request().method() === 'DELETE' && r.url().endsWith(`/trips/${trip.id}`));
    await dialog.getByRole('button', { name: 'Xóa chuyến đi', exact: true }).click(); expect((await response).status()).toBe(200);
    await page.reload(); await expect(page.getByRole('link', { name: trip.name, exact: true })).toHaveCount(0);
    for (const suffix of ['', '/itinerary']) expect([403,404]).toContain((await c.raw('organizer','GET',`/trips/${trip.id}${suffix}`)).status());
    c.note('Xóa qua menu và modal xác nhận của dashboard mới; DELETE=200, reload mất thẻ, GET chuyến/lịch trình bị từ chối.');
  },
};

async function requestReset(c:BookContext,email:string) {
  const response=await c.request.post(apiURL('/auth/forgot-password'),{data:{email}});expect(response.status()).toBe(200);
  const mail=await inbox(email,'reset');expect(mail.found).toBe(true);expect(mail.token).toBeTruthy();return mail.token!;
}
async function openReset(page:Page,token:string) {
  await page.goto('/');
  await page.evaluate(value=>{location.assign('/reset-password#token='+encodeURIComponent(value));},token);
  await expect(page.getByLabel('Mật khẩu mới',{exact:true})).toBeVisible();
}
async function fillReset(page:Page,password:string) {
  await page.getByLabel('Mật khẩu mới',{exact:true}).fill(password);await page.getByLabel('Nhập lại mật khẩu mới',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Cập nhật mật khẩu',exact:true}).click();
}
async function resetUsingMail(c:BookContext) {
  const account=await registerMailAccount(c);await account.page.goto('/forgot-password/step-1');
  await account.page.getByLabel('Email đã đăng ký',{exact:true}).fill(account.email);
  const requested=account.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/auth/forgot-password'));
  await account.page.getByRole('button',{name:'Gửi liên kết xác nhận',exact:true}).click();expect((await requested).status()).toBe(200);
  const mail=await inbox(account.email,'reset');expect(mail.found).toBe(true);
  await openReset(account.page,mail.token!);const password=`Reset!${Date.now()}`;
  const response=account.page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/auth/reset-password'));
  await fillReset(account.page,password);expect((await response).status()).toBe(200);
  await expect(account.page).toHaveURL(/\/forgot-password\/step-3/);
  expect((await c.request.post(apiURL('/auth/login'),{data:{email:account.email,password:account.password}})).status()).toBe(401);
  await loginDisposable(c,account,password);
  c.note('Quên mật khẩu qua form, nhận link từ email thật, cập nhật qua form=200; mật khẩu cũ login=401 và mật khẩu mới login UI=200.');
  return {account,password,token:mail.token!};
}

for (const id of ['VIGO-AUTH-018','VIGO-AUTH-026']) {
  handlers[id] = async c => {
    const directory=process.env.E2E_RECHECK_SOURCE;
    if(!directory || !existsSync(resolve(directory,'aging.json'))) c.block('Chưa có session aging thật của đợt chính.');
    const destination=resolve(process.env.E2E_WORKBOOK_RUN_DIR!,'aging.json');
    if(!existsSync(destination)) copyFileSync(resolve(directory!,'aging.json'),destination);
    await auth[id](c);
  };
}

for(const [group,ids] of [
  [maps,['VIGO-MAP-001','VIGO-MAP-008','VIGO-MAP-017','VIGO-MAP-019','VIGO-MAP-029','VIGO-MAP-031']],
  [votes,['VIGO-VOTE-007','VIGO-VOTE-010']],
  [streams,['VIGO-SSE-004','VIGO-SSE-019','VIGO-SSE-020']],
  [food,['VIGO-FOOD-015','VIGO-FOOD-020']],
  [confirmed,['VIGO-VOTE-017']],
  [confirmedAssets,['VIGO-ALBUM-014']],
  [integration,['VIGO-E2E-001','VIGO-E2E-002','VIGO-E2E-006','VIGO-E2E-012','VIGO-E2E-013']],
  [delivery,['VIGO-DEP-007','VIGO-DEP-011']],
] as Array<[Record<string,Handler>,string[]]>) {
  for(const id of ids)handlers[id]=group[id];
}

async function accept(c: BookContext, user: IsolatedUser, token: string) {
  return c.request.post(apiURL('/trip-invitations/accept'), { headers: { Authorization: `Bearer ${user.session.accessToken}` }, data: { token } });
}

for (const number of [8,9,10]) {
  const id = `VIGO-MEM-${String(number).padStart(3,'0')}`;
  handlers[id] = async c => {
    const users = await isolatedUsers(c, number === 8 ? 14 : 15);
    const trip = await c.newTrip(); const token = await c.invitation(trip);
    const firstCount = number === 9 ? 14 : 13;
    for (const user of users.slice(0,firstCount)) expect((await accept(c,user,token)).status()).toBe(200);
    const before = await c.json<Member[]>('organizer','GET',`/trips/${trip.id}/members`);
    expect(before.length).toBe(firstCount+1);
    if (number === 8) {
      expect((await accept(c,users[13],token)).status()).toBe(200);
    } else if (number === 9) {
      const response = await accept(c,users[14],token);
      c.note(`Người thứ 16 chấp nhận lời mời: HTTP ${response.status()}.`);
      expect([400,409,422]).toContain(response.status());
      expect((await c.request.get(apiURL(`/trips/${trip.id}`), { headers: { Authorization: `Bearer ${users[14].session.accessToken}` } })).status()).toBe(403);
    } else {
      const secondToken = await c.invitation(trip);
      const responses = await Promise.all([accept(c,users[13],token),accept(c,users[14],secondToken)]);
      const statuses = responses.map(r=>r.status()); c.note(`Hai người tranh vị trí 15: HTTP ${statuses.join(', ')}.`);
      expect(statuses.filter(s=>s===200)).toHaveLength(1);
      expect(statuses.filter(s=>[400,409,422].includes(s))).toHaveLength(1);
    }
    const after = await c.json<Member[]>('organizer','GET',`/trips/${trip.id}/members`);
    expect(after).toHaveLength(15); expect(new Set(after.map(m=>m.userId)).size).toBe(15);
    await c.showTrip(trip);
    c.note(`Danh sách trước=${before.length}; sau=15, userId duy nhất=15. USER fixture chuẩn bị riêng, tham gia bằng API thật; không giả membership.`);
  };
}

for (const [id, handler] of Object.entries(handlers)) {
  test(id, { annotation: [{ type: 'workbook-case', description: id }, { type: 'test-level', description: id.startsWith('VIGO-MEM') ? 'API membership thật + USER fixture cô lập + mở UI chuyến' : 'UI Chrome + API backend thật; sửa locator cũ theo giao diện hiện tại' }] }, async ({ request, browser }) => {
    test.setTimeout(id.startsWith('VIGO-MEM') || ['VIGO-ALBUM-014','VIGO-AUTH-007','VIGO-AUTH-009','VIGO-AUTH-013','VIGO-AUTH-014','VIGO-AUTH-015','VIGO-AUTH-016','VIGO-AUTH-017'].includes(id) ? 300_000 : 90_000);
    const c = new BookContext(id,request,browser);
    let cleanupError: unknown;
    try { await handler(c); }
    catch(error) { if (error instanceof PrerequisiteError) test.skip(true,error.message); test.info().annotations.push({type:'handler-failed',description:String(error)}); throw error; }
    finally {
      test.info().annotations.push({type:'observation',description:c.notes.join('\n')});
      const page=c.contexts.flatMap(context=>context.pages()).filter(p=>!p.isClosed()).at(-1);
      if(page) { const dir=resolve(process.env.E2E_WORKBOOK_RUN_DIR!,'evidence');mkdirSync(dir,{recursive:true});const path=resolve(dir,`${id}.png`);await page.screenshot({path}).then(()=>test.info().attach('case-screenshot',{path,contentType:'image/png'})).catch(()=>undefined); }
      try { await c.cleanup(); } catch(error) {test.info().annotations.push({type:'cleanup-failed',description:String(error)});cleanupError=error;}
    }
    if(cleanupError)throw cleanupError;
  });
}
