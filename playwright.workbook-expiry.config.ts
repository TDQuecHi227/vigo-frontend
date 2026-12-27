import { defineConfig } from '@playwright/test';
import base from './playwright.workbook.config';
export default defineConfig({ ...base, projects: base.projects!.map(project => project.name === 'workbook-chrome' ? { ...project, testMatch: 'workbook/expiry-recheck.spec.ts' } : project) });
