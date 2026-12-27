import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { expect } from '@playwright/test';
import { apiURL } from '../support/session';
import { type BookContext } from './context';

const execute=promisify(execFile);
export async function inbox(email: string, kind: 'verify'|'reset'|'invite'|'none') {
  const output=await execute('python',['-X','utf8',resolve('e2e/tools/test-inbox.py'),'read',email,kind],{windowsHide:true,timeout:95000});
  return JSON.parse(output.stdout) as {found:boolean;code?:string;token?:string};
}

export async function mailAccount(c: BookContext) {
  const nonce=randomUUID().replaceAll('-','');
  const {stdout}=await execute('python',['-X','utf8',resolve('e2e/tools/test-inbox.py'),'alias',nonce],{windowsHide:true,timeout:10000});
  const {email}=JSON.parse(stdout) as {email:string};
  const displayName=`E2E_MAIL_${nonce}`;
  const password=`ViGoTest!${randomUUID()}`;
  const dir=resolve('.qa.local/workbook-run/mail-receipts');mkdirSync(dir,{recursive:true});
  const receipt=resolve(dir,`${nonce}.json`);
  writeFileSync(receipt,JSON.stringify({nonce,email,displayName,createdAt:new Date().toISOString(),caseId:c.id}),{mode:0o600});
  c.cleanupTasks.push(async()=>{
    const result=await execute(process.execPath,[resolve('e2e/tools/mail-fixture-cleanup.mjs'),receipt],{windowsHide:true,timeout:35000});
    expect(JSON.parse(result.stdout).ok).toBe(true);
  });
  return {email,password,displayName,receipt};
}

export async function registerMailAccount(c: BookContext, viaUI=true, chosenPassword?:string) {
  const account=await mailAccount(c);if(chosenPassword) account.password=chosenPassword;
  const page=await c.anonymousPage();await page.goto('/register');
  if(viaUI) {
    await page.getByLabel('Họ và tên',{exact:true}).fill(account.displayName);
    await page.getByLabel('Email',{exact:true}).fill(account.email);
    await page.getByLabel('Mật khẩu',{exact:true}).fill(account.password);
    await page.getByLabel('Nhập lại mật khẩu',{exact:true}).fill(account.password);
    await page.getByRole('checkbox').check();
    const response=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/auth/register'));
    await page.getByRole('button',{name:'Đăng ký',exact:true}).click();
    expect((await response).status()).toBe(201);
    await expect(page).toHaveURL(/\/verify-email(?:\?|$)/);
  } else {
    expect((await c.request.post(apiURL('/auth/register'),{data:{email:account.email,password:account.password,displayName:account.displayName}})).status()).toBe(201);
    await page.goto('/verify-email');
    await page.getByLabel('Email đã đăng ký',{exact:true}).fill(account.email);
  }
  const pending=await c.request.post(apiURL('/auth/login'),{data:{email:account.email,password:account.password}});
  expect(pending.status()).toBe(403);expect((await pending.json()).code).toBe('EMAIL_NOT_VERIFIED');
  const mail=await inbox(account.email,'verify');expect(mail.found,'Verification email delivered to the generated alias').toBe(true);
  expect(mail.code).toMatch(/^\d{6}$/);
  await page.getByLabel('Chữ số 1 của mã xác nhận',{exact:true}).fill(mail.code!);
  const verified=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/auth/verify-email'));
  await page.getByRole('button',{name:'Xác minh email',exact:true}).click();
  expect((await verified).status()).toBe(200);
  await expect(page.getByRole('heading',{name:'Email đã được xác minh!',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('vigo_access_token'))).toBeNull();
  c.note('Đăng ký qua API thật, nhận mã từ email thật tại alias fixture riêng, trước xác minh login=403 EMAIL_NOT_VERIFIED; xác minh bằng form OTP=200, chưa có phiên tự động. Không đọc dữ liệu mail không thuộc alias test.');
  return {...account,page};
}
