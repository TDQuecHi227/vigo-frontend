import { defineConfig } from '@playwright/test';
import base from './playwright.workbook.config';
export default defineConfig({ ...base, projects: base.projects!.map(project => project.name === 'workbook-chrome' ? { ...project, testMatch: 'workbook/invitation-recheck.spec.ts' } : project) });
