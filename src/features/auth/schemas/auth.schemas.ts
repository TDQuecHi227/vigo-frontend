import { z } from 'zod';

const email = z.string().trim().min(1, 'Vui lòng nhập email.').max(320, 'Email quá dài.').email('Email không đúng định dạng.');
const passwordLimit = (value: string) => new TextEncoder().encode(value).length <= 72;
export const newPasswordSchema = z.string()
  .min(8, 'Mật khẩu cần ít nhất 8 ký tự.')
  .refine((value) => value.trim().length > 0, 'Mật khẩu không được chỉ chứa khoảng trắng.')
  .refine(passwordLimit, 'Mật khẩu quá dài (tối đa 72 byte, ký tự có dấu có thể chiếm nhiều byte).');

export const emailSchema = z.object({ email });
export const loginSchema = emailSchema.extend({
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.').refine(passwordLimit, 'Mật khẩu quá dài.'),
});
export const registerSchema = emailSchema.extend({
  displayName: z.string().trim().min(1, 'Vui lòng nhập họ tên.').max(100, 'Họ tên tối đa 100 ký tự.'),
  password: newPasswordSchema,
  confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu.'),
  acceptTerms: z.boolean().refine(Boolean, 'Bạn cần đồng ý với điều khoản để tiếp tục.'),
}).refine((data) => data.password === data.confirmPassword, { path: ['confirmPassword'], message: 'Mật khẩu nhập lại chưa khớp.' });

export const resetPasswordSchema = z.object({
  password: newPasswordSchema,
  confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu.'),
}).refine((data) => data.password === data.confirmPassword, { path: ['confirmPassword'], message: 'Mật khẩu nhập lại chưa khớp.' });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type EmailValues = z.infer<typeof emailSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
