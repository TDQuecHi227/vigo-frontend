import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import axios from 'axios';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const storage = new Map();
globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)), removeItem: (key) => storage.delete(key) };
globalThis.window = new EventTarget();
const vite = await createServer({ configFile: false, envDir: false, plugins: [react()], optimizeDeps: { noDiscovery: true, include: [] }, resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
after(() => vite.close());
const load = (file) => vite.ssrLoadModule('/src/' + file);
const { parseTemplateSearch, validateFilters, filterSearchParams, readFilterValues } = await load('features/templates/utils/templateFilters.ts');
const { copyTemplateInput, todayInVietnam, templateEndDate, isCalendarDate, templateErrorMessage } = await load('features/templates/utils/templatePresentation.ts');
const { templateApi } = await load('features/templates/api/templateApi.ts');
const { axiosClient } = await load('lib/axiosClient.ts');
const { templateKeys } = await load('features/templates/hooks/useTemplates.ts');
const { default: TemplateLibraryPage } = await load('features/templates/pages/TemplateLibraryPage.tsx');
const { default: TemplateDetailPage } = await load('features/templates/pages/TemplateDetailPage.tsx');
const { RecommendedTemplates } = await load('features/templates/components/RecommendedTemplates.tsx');
const { CopyTemplateDialog } = await load('features/templates/components/CopyTemplateDialog.tsx');
const { useAuthStore } = await load('features/auth/stores/authStore.ts');

const template = {
  id: '65aaaaaaaaaaaaaaaaaaaaaa', name: 'Đà Nẵng ba ngày cùng gia đình', description: 'Biển, phố và những khoảng nghỉ.', destination: 'Đà Nẵng', durationDays: 3, estimatedBudget: 3500000, tags: ['gia-dinh', 'bien'], status: 'PUBLISHED', createdAt: '2026-12-05T00:00:00Z', updatedAt: '2026-12-05T00:00:00Z', publishedAt: '2026-12-05T00:00:00Z',
  days: [{ dayNumber: 2, activities: [] }, { dayNumber: 1, activities: [{ title: 'Đi dạo buổi sáng', order: 1, startTime: '07:00', endTime: '08:30', note: 'Mang theo nước', placeId: null }] }, { dayNumber: 3, activities: [] }],
};
const emptyFilters = () => readFilterValues(new URLSearchParams());
const response = (config, data, status = 200) => ({ config, data, status, statusText: String(status), headers: {} });
function render(element, { url = '/templates', configure = () => {}, authenticated = false, detail = false } = {}) {
  useAuthStore.setState({ isAuthenticated: authenticated, user: authenticated ? { id: 'user-a', displayName: 'Test user' } : null });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryOnMount: false, staleTime: Infinity, gcTime: 0 } } });
  configure(client);
  try {
    return renderToStaticMarkup(h(MemoryRouter, { initialEntries: [url] }, h(QueryClientProvider, { client }, detail ? h(Routes, null, h(Route, { path: '/templates/:templateId', element })) : element)));
  } finally { client.clear(); }
}
function seedSearch(client, params, content = [template], page = { number: 0, size: 12, totalElements: 1, totalPages: 1 }) {
  client.setQueryData(templateKeys.search(params), { content, page });
}
function seedError(client, key, error) {
  client.getQueryCache().build(client, { queryKey: key }).setState({ status: 'error', fetchStatus: 'idle', error });
}

test('URL filters preserve zero budget, trim text and send only supported API fields', () => {
  const result = parseTemplateSearch(new URLSearchParams('destination=%20Đà%20Nẵng%20&minBudget=0&maxDays=4&tag=gia-dinh&page=2&sort=popular&size=500'));
  assert.equal(result.error, null);
  assert.deepEqual(result.request, { page: 2, size: 12, destination: 'Đà Nẵng', tag: 'gia-dinh', maxDays: 4, minBudget: 0 });
  const serialized = filterSearchParams({ ...emptyFilters(), destination: ' Đà Nẵng ', minBudget: '0' });
  assert.equal(serialized.get('destination'), 'Đà Nẵng');
  assert.equal(serialized.get('minBudget'), '0');
  assert.equal(serialized.has('page'), false);
});

test('invalid, reversed and out-of-contract filter ranges are rejected before requesting', () => {
  for (const values of [{ minDays: '0' }, { maxDays: '61' }, { minDays: '1.5' }, { minDays: '3', maxDays: '2' }, { minBudget: '-1' }, { minBudget: '2000', maxBudget: '0' }, { maxBudget: 'Infinity' }]) assert.ok(validateFilters({ ...emptyFilters(), ...values }));
  assert.ok(parseTemplateSearch(new URLSearchParams('page=-1')).error);
  assert.ok(parseTemplateSearch(new URLSearchParams('page=abc')).error);
  assert.equal(validateFilters({ ...emptyFilters(), minDays: '1', maxDays: '60', minBudget: '0', maxBudget: '0' }), null);
});

test('copy request sends a calendar date; zero and omitted budgets remain distinct', () => {
  assert.deepEqual(copyTemplateInput({ name: ' Chuyến đi của tôi ', startDate: '2027-01-31', budget: '0' }).body, { name: 'Chuyến đi của tôi', startDate: '2027-01-31', estimatedBudget: 0 });
  assert.deepEqual(copyTemplateInput({ name: 'Chuyến đi', startDate: '2027-01-31', budget: '' }).body, { name: 'Chuyến đi', startDate: '2027-01-31' });
  assert.ok(copyTemplateInput({ name: ' ', startDate: '2027-01-31', budget: '' }).error);
  assert.ok(copyTemplateInput({ name: 'a'.repeat(161), startDate: '2027-01-31', budget: '' }).error);
  assert.ok(copyTemplateInput({ name: 'Chuyến đi', startDate: '2027-02-30', budget: '' }).error);
  assert.ok(copyTemplateInput({ name: 'Chuyến đi', startDate: '2027-02-01', budget: '-1' }).error);
});

test('calendar math is inclusive and independent of browser timezone across year and leap-day boundaries', () => {
  assert.equal(todayInVietnam(new Date('2026-12-31T18:00:00Z')), '2027-01-01');
  assert.equal(templateEndDate('2026-12-31', 3), '2027-01-02');
  assert.equal(templateEndDate('2028-02-28', 3), '2028-03-01');
  assert.equal(templateEndDate('2027-01-01', 1), '2027-01-01');
  assert.equal(isCalendarDate('2027-02-29'), false);
  assert.equal(isCalendarDate('2028-02-29'), true);
});

test('all template API methods consume raw DTO/page/array and copy via the real endpoint', async () => {
  const calls = [];
  const old = axiosClient.defaults.adapter;
  const signal = new AbortController().signal;
  axiosClient.defaults.adapter = async (config) => {
    calls.push(config);
    if (config.method === 'post') return response(config, { id: 'new-trip-id', itineraryDays: [{ id: 'new-day-id' }] }, 201);
    if (config.url.endsWith('/recommended')) return response(config, [template]);
    if (config.url.endsWith(template.id)) return response(config, template);
    return response(config, { content: [template], page: { number: 0, totalPages: 1, totalElements: 1, size: 12 } });
  };
  try {
    assert.equal((await templateApi.search({ page: 0, size: 12, minBudget: 0 }, signal)).content[0].id, template.id);
    assert.equal((await templateApi.recommended({ destination: 'Đà Nẵng', days: 3, budget: 0, size: 3 }, signal))[0].id, template.id);
    assert.equal((await templateApi.detail(template.id, signal)).name, template.name);
    const copied = await templateApi.copy(template.id, { name: 'Bản riêng', startDate: '2027-01-01', estimatedBudget: 0 });
    assert.equal(copied.id, 'new-trip-id');
    assert.notEqual(copied.id, template.id);
    assert.equal(calls[0].signal, signal);
    assert.equal(calls[0].params.minBudget, 0);
    assert.equal(calls[1].params.budget, 0);
    assert.equal(calls[2].signal, signal);
    assert.equal(calls[3].url, `/itinerary-templates/${template.id}/trips`);
    assert.deepEqual(JSON.parse(calls[3].data), { name: 'Bản riêng', startDate: '2027-01-01', estimatedBudget: 0 });
    assert.equal(calls.some((call) => call.url.startsWith('/admin/')), false);
  } finally { axiosClient.defaults.adapter = old; }
});

test('cancelled search requests never reach the transport', async () => {
  const old = axiosClient.defaults.adapter;
  let calls = 0;
  axiosClient.defaults.adapter = async () => { calls++; throw new Error('unexpected'); };
  const controller = new AbortController(); controller.abort();
  try {
    await assert.rejects(templateApi.search({ page: 0, size: 12 }, controller.signal), (error) => axios.isCancel(error));
    assert.equal(calls, 0);
  } finally { axiosClient.defaults.adapter = old; }
});

test('server rejection is preserved; a failed copy is not treated as a created trip', async () => {
  const old = axiosClient.defaults.adapter;
  let calls = 0;
  axiosClient.defaults.adapter = async (config) => { calls++; throw new axios.AxiosError('not published', undefined, config, undefined, response(config, { message: 'Mẫu đã ẩn' }, 404)); };
  try {
    await assert.rejects(templateApi.copy(template.id, { name: 'Trip', startDate: '2027-01-01' }), (error) => error.response.status === 404);
    assert.equal(calls, 1);
    assert.match(templateErrorMessage(new axios.AxiosError('404', undefined, undefined, undefined, { status: 404 })), /đã bị ẩn/);
  } finally { axiosClient.defaults.adapter = old; }
});

test('library renders actual results and persisted filters without fake photos, authors or reviews', () => {
  const params = parseTemplateSearch(new URLSearchParams('destination=Đà Nẵng&minBudget=0')).request;
  const markup = render(h(TemplateLibraryPage), { url: '/templates?destination=Đà%20Nẵng&minBudget=0', configure(client) { seedSearch(client, params); } });
  assert.match(markup, /Đà Nẵng ba ngày cùng gia đình/);
  assert.match(markup, /1 lịch trình/);
  assert.match(markup, /name="minBudget"[^>]*value="0"/);
  assert.match(markup, /aria-label="Phân trang lịch trình"/);
  assert.match(markup, new RegExp(`/templates/${template.id}`));
  assert.doesNotMatch(markup, /<img|Mara Smith|Đánh giá 5 sao/);
});

test('library empty, loading and error states do not fall back to mock templates', () => {
  const params = { page: 0, size: 12 };
  const empty = render(h(TemplateLibraryPage), { configure(client) { seedSearch(client, params, [], { number: 0, size: 12, totalElements: 0, totalPages: 0 }); } });
  assert.match(empty, /Chưa có lịch trình mẫu phù hợp/);
  assert.doesNotMatch(empty, new RegExp(template.name));
  const loading = render(h(TemplateLibraryPage));
  assert.match(loading, /Đang tải lịch trình mẫu/);
  const error = render(h(TemplateLibraryPage), { configure(client) { seedError(client, templateKeys.search(params), new Error('API chưa sẵn sàng')); } });
  assert.match(error, /API chưa sẵn sàng/);
  assert.doesNotMatch(error, /Chưa có lịch trình mẫu phù hợp/);
});

test('invalid URL ranges render validation and reset instead of a search spinner', () => {
  const markup = render(h(TemplateLibraryPage), { url: '/templates?minDays=10&maxDays=2' });
  assert.match(markup, /Số ngày tối đa phải lớn hơn/);
  assert.doesNotMatch(markup, /Đang tải lịch trình mẫu/);
});

test('detail orders template days and retains time, notes and free-day states', () => {
  const markup = render(h(TemplateDetailPage), { url: `/templates/${template.id}`, detail: true, authenticated: true, configure(client) { client.setQueryData(templateKeys.detail(template.id), template); } });
  assert.match(markup, /Đi dạo buổi sáng/);
  assert.match(markup, /07:00.*08:30/);
  assert.match(markup, /Mang theo nước/);
  assert.match(markup, /Ngày tự do/);
  assert.ok(markup.indexOf('id="template-day-1"') < markup.indexOf('id="template-day-2"'));
  assert.match(markup, /Dùng lịch trình này/);
});

test('guests can read published templates but must sign in to copy', () => {
  const markup = render(h(TemplateDetailPage), { url: `/templates/${template.id}`, detail: true, configure(client) { client.setQueryData(templateKeys.detail(template.id), template); } });
  assert.match(markup, /Đăng nhập để tạo chuyến đi/);
  assert.match(markup, /href="\/login"/);
  assert.doesNotMatch(markup, />Dùng lịch trình này<|<dialog/);
});

test('an unpublished/deleted detail shows recovery navigation and no copy controls', () => {
  const markup = render(h(TemplateDetailPage), { url: `/templates/${template.id}`, detail: true, authenticated: true, configure(client) { seedError(client, templateKeys.detail(template.id), new axios.AxiosError('404', undefined, undefined, undefined, { status: 404 })); } });
  assert.match(markup, /đã bị ẩn/);
  assert.match(markup, /Về thư viện mẫu/);
  assert.doesNotMatch(markup, /Dùng lịch trình này/);
});

test('recommendations use server-ranked templates and preserve destination in browse link', () => {
  const markup = render(h(RecommendedTemplates, { destination: 'Đà Nẵng', days: 3, budget: 0, compact: true }), { configure(client) { client.setQueryData(templateKeys.recommended({ destination: 'Đà Nẵng', days: 3, budget: 0, size: 2 }), [template]); } });
  assert.match(markup, /Ý tưởng cho hành trình/);
  assert.match(markup, /Đà Nẵng ba ngày/);
  assert.match(markup, /href="\/templates\?destination=/);
  assert.doesNotMatch(markup, /unsplash|Mara Smith/);
});

test('copy dialog uses the actual template budget and explains independent trip creation', () => {
  const markup = render(h(CopyTemplateDialog, { template, onClose() {} }), { authenticated: true });
  assert.match(markup, /Tên chuyến đi của bạn/);
  assert.match(markup, /type="date"/);
  assert.match(markup, /value="3500000"/);
  assert.match(markup, /không thay đổi mẫu gốc/);
  assert.match(markup, /Tạo chuyến đi/);
});
