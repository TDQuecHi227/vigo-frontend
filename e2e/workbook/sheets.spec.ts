import { mkdirSync, readFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { roles } from '../support/env';
import { auth, authBlocks } from './auth';
import { BookContext, freshSession, PrerequisiteError, type Handler } from './context';
import { tripHandlers, members, memberBlocks } from './trip';
import { ui, itinerary, plannerBlocks } from './planner';
import { votes } from './votes';
import { expenses, settlements, financeBlocks } from './finance';
import { streams, streamBlocks } from './streams';
import { maps, placeBlocks } from './places';
import { templates, templateBlocks } from './templates';
import { albums, albumBlocks } from './albums';
import { food, foodBlocks } from './food';
import { administration, adminBlocks } from './administration';
import { integration, integrationBlocks } from './integration';
import { delivery, deliveryBlocks } from './delivery';
import { confirmed, confirmedBlocks } from './confirmed';
import { confirmedFood } from './confirmed-food';
import { confirmedAssets } from './confirmed-assets';
import { confirmedLoad } from './confirmed-load';

interface Case { id: string; module: string; title: string; expected: string; requiresClarification: boolean }
const catalog = JSON.parse(readFileSync('e2e/cases/catalog.json', 'utf8')) as { cases: Case[] };
const decisions = (JSON.parse(readFileSync('e2e/cases/decisions.json', 'utf8')) as { decisions: Record<string, string> }).decisions;
const handlers: Record<string, Handler> = { ...auth, ...tripHandlers, ...members, ...ui, ...itinerary, ...votes, ...expenses, ...settlements, ...streams, ...maps, ...templates, ...albums, ...food, ...administration, ...integration, ...delivery, ...confirmed, ...confirmedFood, ...confirmedAssets, ...confirmedLoad };
const blocks: Record<string, string> = { ...authBlocks, ...memberBlocks, ...plannerBlocks, ...financeBlocks, ...streamBlocks, ...placeBlocks, ...templateBlocks, ...albumBlocks, ...foodBlocks, ...adminBlocks, ...integrationBlocks, ...deliveryBlocks, ...confirmedBlocks };
const readySheets = ['AUTH', 'TRIP', 'MEM', 'UI', 'ITIN', 'VOTE', 'EXP', 'SETTLE', 'SSE', 'MAP', 'TPL', 'ALBUM', 'FOOD', 'ADMIN', 'E2E', 'DEP'];

for (const sheet of readySheets) {
  test.describe(sheet, () => {
    for (const row of catalog.cases.filter((row) => row.module === sheet)) {
      const reason = row.requiresClarification && !decisions[row.id] ? `Sheet Cần xác nhận chưa chốt tiêu chí cho ${row.id}: ${row.expected}` : blocks[row.id];
      if (!reason && !handlers[row.id]) throw new Error(`Missing a real handler or a documented prerequisite for ${row.id}`);
      test.describe(row.id, () => {
        if (reason) test.skip(true, reason);
        test(row.title, { annotation: { type: 'workbook-case', description: row.id } }, async ({ request, browser }) => {
          const context = new BookContext(row.id, request, browser);
          if (['VIGO-ALBUM-005', 'VIGO-E2E-018'].includes(row.id)) test.setTimeout(240_000);
          if (decisions[row.id]) context.note(`Tiêu chí hiệu lực đã chốt 13/12/2026: ${decisions[row.id]}`);
          try {
            await handlers[row.id](context);
            test.info().annotations.push({ type: 'observation', description: context.notes.join('\n') || 'Đã thực hiện và đối chiếu các tiêu chí của case.' });
          } catch (error) {
            test.info().annotations.push({ type: 'observation', description: context.notes.join('\n') });
            if (error instanceof PrerequisiteError) test.skip(true, error.message);
            throw error;
          } finally {
            const pages = context.contexts.flatMap(browserContext => browserContext.pages()).filter(page => !page.isClosed());
            if (pages.length) {
              mkdirSync('.qa.local/workbook-run/evidence', { recursive: true });
              await pages.at(-1)!.screenshot({ path: `.qa.local/workbook-run/evidence/${row.id}.png` }).catch(() => undefined);
            }
            await context.cleanup();
          }
        });
      });
    }
  });
}

test.afterAll(async ({ request }) => { for (const role of roles) await freshSession(request, role); });
