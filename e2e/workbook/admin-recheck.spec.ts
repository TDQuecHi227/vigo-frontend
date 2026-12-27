import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { apiURL, type TestSession } from '../support/session';
import { e2eEnv } from '../support/env';
import { BookContext, PrerequisiteError, type Handler } from './context';
import { isolatedUsers } from './isolated-users';
import { fixtureDatabase } from './database';

async function adminPage(c:BookContext,path:string) {
  const session=await c.admin();
  const context=await c.browser.newContext({baseURL:e2eEnv.baseURL,storageState:{cookies:[],origins:[{origin:new URL(e2eEnv.baseURL).origin,localStorage:[{name:'vigo_access_token',value:session.accessToken},{name:'vigo_refresh_token',value:session.refreshToken},{name:'vigo_user_info',value:JSON.stringify(session.user)}]}]}});
  c.contexts.push(context);const page=await context.newPage();await page.goto(path);return {page,session};
}

async function userRow(c:BookContext,page:Page,email:string) {
  const session=await c.admin();
  for(let i=0;i<100;i++) {
    const response=await c.request.get(apiURL(`/admin/users?page=${i}&size=15`),{headers:{Authorization:`Bearer ${session.accessToken}`}});expect(response.status()).toBe(200);
    const data=await response.json() as {content:Array<{email:string}>;last:boolean};
    if(data.content.some(user=>user.email===email)) {
      await page.goto(`/admin/users?page=${i}`);const search=page.getByRole('searchbox',{name:'Tìm kiếm tài khoản',exact:true});await search.fill(email);
      const row=page.getByRole('row').filter({hasText:email});await expect(row).toBeVisible();c.note(`Định vị fixture bằng API chỉ đọc ở trang ${i+1}; mở đúng trang Admin và dùng ô tìm kiếm UI.`);return row;
    }
    if(data.last)break;
  }
  throw new Error('Owned USER fixture was not found in the admin UI pages.');
}

const handlers:Record<string,Handler>={
  'VIGO-TPL-001':async c=>{
    const {page,session}=await adminPage(c,'/admin/itinerary-templates');
    await page.getByRole('button',{name:'Tạo lịch trình mẫu',exact:true}).click();const dialog=page.getByRole('dialog');
    await dialog.getByPlaceholder('Ví dụ: Đà Lạt 3 ngày 2 đêm chill cùng nhóm').fill(c.tag);
    await dialog.getByPlaceholder('Ví dụ: Đà Lạt',{exact:true}).fill('Đà Lạt');
    await dialog.getByLabel('Thời lượng (1–60 ngày) *',{exact:true}).fill('1');
    await dialog.getByLabel('Ngân sách dự kiến (VNĐ) *',{exact:true}).fill('2000000');
    await expect(dialog.getByRole('button',{name:'Thêm hoạt động',exact:true})).toHaveCount(1);
    if(!await dialog.getByPlaceholder('Tên hoạt động *',{exact:true}).count())await dialog.getByRole('button',{name:'Thêm hoạt động',exact:true}).click();
    await dialog.getByPlaceholder('Tên hoạt động *',{exact:true}).fill(`${c.tag}_activity`);
    await dialog.locator('input[type=time]').nth(0).fill('09:00');await dialog.locator('input[type=time]').nth(1).fill('10:00');
    const response=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/admin/itinerary-templates'));
    await dialog.getByRole('button',{name:'Tạo lịch trình mẫu',exact:true}).click();const r=await response;expect(r.status()).toBe(201);
    const created=await r.json() as {id:string;name:string;durationDays:number;estimatedBudget:number;days:Array<{activities:Array<{title:string}>}>};
    expect(created.name.startsWith(c.tag)).toBe(true);
    c.cleanupTasks.push(async()=>{const removed=await c.request.delete(apiURL(`/admin/itinerary-templates/${created.id}`),{headers:{Authorization:`Bearer ${session.accessToken}`}});expect([204,404]).toContain(removed.status());});
    expect(created).toMatchObject({name:c.tag,durationDays:1,estimatedBudget:2000000});expect(created.days).toHaveLength(1);expect(created.days[0].activities[0].title).toBe(`${c.tag}_activity`);
    await expect(dialog).not.toBeVisible();await page.reload();await page.getByRole('searchbox',{name:'Tìm kiếm lịch trình mẫu',exact:true}).fill(c.tag);await expect(page.getByText(c.tag,{exact:true})).toBeVisible();
    c.note('Admin tạo mẫu bằng UI thật: 1 ngày, 1 hoạt động 09–10, ngân sách 2000000; POST=201, dữ liệu đúng và hiển thị lại sau reload.');
  },
  'VIGO-ADMIN-009':async c=>{
    const [user]=await isolatedUsers(c);const {page}=await adminPage(c,'/admin/users');const row=await userRow(c,page,user.email);
    await expect(row.getByText(user.email,{exact:true})).toBeVisible();await expect(row.getByText('USER',{exact:true})).toBeVisible();await expect(row.getByText('Hoạt động',{exact:true})).toBeVisible();
    const response=await c.raw('organizer','GET','/admin/users');expect(response.status()).toBe(403);
    c.note('Admin UI hiển thị đúng email, role USER và trạng thái của fixture; tìm theo email qua các trang thật. User thường gọi cùng API bị 403.');
  },
  'VIGO-ADMIN-010':async c=>{
    const [user]=await isolatedUsers(c);const {page,session}=await adminPage(c,'/admin/users');let row=await userRow(c,page,user.email);
    try {
      await row.getByRole('button',{name:'Khóa tài khoản',exact:true}).click();
      let response=page.waitForResponse(r=>r.request().method()==='PATCH'&&r.url().endsWith(`/admin/users/${user.id}/status`));
      await page.getByRole('dialog').getByRole('button',{name:'Khóa tài khoản',exact:true}).click();expect((await response).status()).toBe(200);
      expect([401,403]).toContain((await c.request.post(apiURL('/auth/login'),{data:{email:user.email,password:user.password}})).status());
      expect([401,403]).toContain((await c.request.get(apiURL('/auth/me'),{headers:{Authorization:`Bearer ${user.session.accessToken}`}})).status());
      expect([401,403]).toContain((await c.request.post(apiURL('/auth/refresh'),{data:{refreshToken:user.session.refreshToken}})).status());
      row=await userRow(c,page,user.email);await row.getByRole('button',{name:'Mở khóa',exact:true}).click();
      response=page.waitForResponse(r=>r.request().method()==='PATCH'&&r.url().endsWith(`/admin/users/${user.id}/status`));
      await page.getByRole('dialog').getByRole('button',{name:'Mở khóa',exact:true}).click();expect((await response).status()).toBe(200);
      expect((await c.request.post(apiURL('/auth/refresh'),{data:{refreshToken:user.session.refreshToken}})).status()).toBe(401);
      const login=await c.request.post(apiURL('/auth/login'),{data:{email:user.email,password:user.password}});expect(login.status()).toBe(200);c.sessions.push((await login.json()).data as TestSession);
      c.note('Khóa và mở khóa USER fixture bằng UI Admin và modal xác nhận. Khi khóa, login/access/refresh cũ đều bị chặn. Khi mở, refresh cũ vẫn 401 và đăng nhập mới thành công.');
    }finally{await c.request.patch(apiURL(`/admin/users/${user.id}/status`),{headers:{Authorization:`Bearer ${session.accessToken}`},data:{status:'ACTIVE'}});}
  },
  'VIGO-ADMIN-012':async c=>{
    const trip=await c.newTrip();await c.join(trip,'member');const userPage=await c.showTrip(trip,'member');
    await userPage.getByRole('banner').getByRole('button',{name:'Tùy chọn chuyến đi',exact:true}).click();await userPage.getByRole('menuitem',{name:'Báo cáo chuyến đi',exact:true}).click();
    const dialog=userPage.getByRole('dialog');await dialog.getByPlaceholder('Mô tả rõ vấn đề hoặc vi phạm bạn gặp phải...').fill(`${c.tag}_report`);
    const response=userPage.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/reports'));await dialog.getByRole('button',{name:'Gửi báo cáo',exact:true}).click();const r=await response;expect(r.status()).toBe(201);
    const report=await r.json() as {id:string;targetId:string;reporterId:string};expect(report.targetId).toBe(trip.id);expect(report.reporterId).toBe(c.user('member'));
    await expect(dialog).not.toBeVisible();const {page}=await adminPage(c,'/admin/reports');await expect(page.locator('article').filter({hasText:`${c.tag}_report`})).toBeVisible();
    c.note('Member gửi báo cáo chuyến qua UI thật; POST=201 đúng target/reporter, modal đóng và báo cáo xuất hiện trong hàng đợi Admin.');
  },
  'VIGO-ADMIN-014':async c=>{
    const trip=await c.newTrip();const before=await c.json('organizer','GET',`/trips/${trip.id}`);
    const report=await c.json<{id:string}>('organizer','POST','/reports',{type:'DATA_INCIDENT',targetType:'TRIP',targetId:trip.id,description:`${c.tag}_moderation`},201);
    const {page}=await adminPage(c,'/admin/reports');
    for(const status of ['PROCESSING','RESOLVED']) {
      await page.locator('article').filter({hasText:`${c.tag}_moderation`}).getByRole('button',{name:'Xử lý báo cáo',exact:true}).click();const dialog=page.getByRole('dialog');
      await dialog.getByRole('combobox').selectOption(status);await dialog.getByPlaceholder('Nhập kết quả kiểm tra hoặc lý do xử lý...').fill(`${c.tag}_${status}`);
      const response=page.waitForResponse(r=>r.request().method()==='PATCH'&&r.url().endsWith(`/admin/reports/${report.id}/status`));await dialog.getByRole('button',{name:'Lưu xử lý',exact:true}).click();const r=await response;expect(r.status()).toBe(200);
      expect(await r.json()).toMatchObject({status,resolutionNote:`${c.tag}_${status}`});await expect(dialog).not.toBeVisible();
    }
    expect(await c.json('organizer','GET',`/trips/${trip.id}`)).toEqual(before);const state=await fixtureDatabase('inspect',trip.id);expect(state.snapshot!.reportLogs.filter(l=>l.action==='REPORT_STATUS_CHANGED')).toHaveLength(2);
    await page.reload();await expect(page.locator('article').filter({hasText:`${c.tag}_moderation`})).toContainText(`${c.tag}_RESOLVED`);
    c.note('Admin xử lý qua UI: PROCESSING→RESOLVED, lưu đúng ghi chú sau reload, có hai audit records; chuyến bị báo cáo không tự bị thay đổi.');
  },
};

for(const [id,handler] of Object.entries(handlers))test(id,{annotation:[{type:'workbook-case',description:id},{type:'test-level',description:'UI Admin/User Chrome + API/DB backend thật; fixture riêng'}]},async({request,browser})=>{
  test.setTimeout(150000);const c=new BookContext(id,request,browser);
  let cleanupError: unknown;
  try{await handler(c);}catch(error){if(error instanceof PrerequisiteError)test.skip(true,error.message);test.info().annotations.push({type:'handler-failed',description:String(error)});throw error;}
  finally{
    test.info().annotations.push({type:'observation',description:c.notes.join('\n')});
    const page=c.contexts.flatMap(context=>context.pages()).filter(p=>!p.isClosed()).at(-1);
    if(page){const dir=resolve(process.env.E2E_WORKBOOK_RUN_DIR!,'evidence');mkdirSync(dir,{recursive:true});const path=resolve(dir,`${id}.png`);await page.screenshot({path}).then(()=>test.info().attach('case-screenshot',{path,contentType:'image/png'})).catch(()=>undefined);}
    try{await c.cleanup();}catch(error){test.info().annotations.push({type:'cleanup-failed',description:String(error)});cleanupError=error;}
  }
  if(cleanupError)throw cleanupError;
});
