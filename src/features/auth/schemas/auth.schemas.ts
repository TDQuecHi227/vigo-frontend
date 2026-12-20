import { z } from 'zod';

const email = z.string().trim().min(1, 'Vui lòng nhập email.').max(320, 'Email quá dài.').email('Email không đúng định dạng.');
const passwordLimit = (value: string) => new TextEncoder().encode(value).length <= 72;
export const newPasswordSchema = z.string()
  .min(8, 'Mật khẩu cần ít nhất 8 ký tự.')
  .refine((value) => value.trim().length > 0, 'Mật khẩu không được chỉ chứa khoảng trắng.')
  .refine(passwordLimit, 'Mật khẩu quá dài (tối đa 72 byte, ký tự có dấu có thể chiếm nhiều byte).');

export const displayNameSchema = z
  .string()
  .trim()
  .min(2, 'Tên hiển thị cần ít nhất 2 ký tự.')
  .max(80, 'Tên hiển thị tối đa 80 ký tự.');

export const emailSchema = z.object({ email });
export const verifyEmailSchema = emailSchema.extend({
  code: z.string().regex(/^\d{6}$/, 'Vui lòng nhập đủ 6 chữ số của mã xác nhận.'),
});
export const loginSchema = emailSchema.extend({
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.').refine(passwordLimit, 'Mật khẩu quá dài.'),
});
export const registerSchema = emailSchema.extend({
  displayName: displayNameSchema,
  password: newPasswordSchema,
  confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu.'),
  acceptTerms: z.boolean().refine(Boolean, 'Bạn cần đồng ý với điều khoản để tiếp tục.'),
}).refine((data) => data.password === data.confirmPassword, { path: ['confirmPassword'], message: 'Mật khẩu nhập lại chưa khớp.' });

export const resetPasswordSchema = z.object({
  password: newPasswordSchema,
  confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu.'),
}).refine((data) => data.password === data.confirmPassword, { path: ['confirmPassword'], message: 'Mật khẩu nhập lại chưa khớp.' });

export const profileSchema = z.object({
  displayName: displayNameSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại.').refine(passwordLimit, 'Mật khẩu quá dài.'),
  newPassword: newPasswordSchema,
  confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu mới.'),
})
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu xác nhận chưa khớp.',
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'Mật khẩu mới cần khác mật khẩu hiện tại.',
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type EmailValues = z.infer<typeof emailSchema>;
export type VerifyEmailValues = z.infer<typeof verifyEmailSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
