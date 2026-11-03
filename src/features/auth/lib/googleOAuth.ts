import { z } from 'zod';
import type { AuthSession } from '../types/auth.types';

const resultSchema = z.object({
  type: z.literal('vigo:auth:google'),
  response: z.discriminatedUnion('success', [
    z.object({
      success: z.literal(true),
      data: z.object({
        accessToken: z.string().min(1), refreshToken: z.string().min(1),
        tokenType: z.literal('Bearer'), expiresIn: z.number().positive(), sessionId: z.string().min(1),
        user: z.object({
          id: z.string().min(1), displayName: z.string().nullish().transform((name) => name?.trim() || 'Bạn'), email: z.string().email(),
          authProvider: z.literal('GOOGLE'), status: z.literal('ACTIVE'), systemRole: z.string().min(1),
        }),
      }),
    }),
    z.object({ success: z.literal(false), message: z.string().min(1), code: z.string().nullish() }),
  ]),
});

export function startGoogleOAuth(apiBaseUrl: string, signal: AbortSignal): Promise<AuthSession> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('Đã hủy đăng nhập Google.', 'AbortError')); return; }

    let authorizationUrl: URL;
    try {
      const base = new URL(apiBaseUrl, window.location.origin);
      if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) throw new Error();
      base.pathname = `${base.pathname.replace(/\/+$/, '')}/oauth2/authorization/google`;
      authorizationUrl = base;
    } catch {
      reject(new Error('Địa chỉ kết nối ViGo chưa hợp lệ. Vui lòng liên hệ hỗ trợ.'));
      return;
    }

    let popup: Window | null = null;
    let interval: number | undefined = undefined;
    let deadline: number | undefined = undefined;
    let closedGrace: number | undefined;
    let settled = false;

    function cleanup() {
      window.removeEventListener('message', onMessage);
      signal.removeEventListener('abort', onAbort);
      window.clearInterval(interval);
      window.clearTimeout(deadline);
      window.clearTimeout(closedGrace);
      // Closing a window we opened is safe even after navigation to Google's origin.
      try { popup?.close(); } catch { /* The browser may already have detached it. */ }
    }

    function fail(error: Error) {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    }

    function onAbort() { fail(new DOMException('Đã hủy đăng nhập Google.', 'AbortError')); }

    function onMessage(event: MessageEvent) {
      if (settled) return;
      // OAuth state/nonce/PKCE are verified by Spring; this verifies the browser handoff.
      if (event.origin !== authorizationUrl.origin || event.source !== popup) return;
      if (!event.data || typeof event.data !== 'object' || event.data.type !== 'vigo:auth:google') return;
      const parsed = resultSchema.safeParse(event.data);
      if (!parsed.success) { fail(new Error('Kết quả đăng nhập Google không hợp lệ. Vui lòng thử lại.')); return; }
      const result = parsed.data.response;
      if (!result.success) { fail(new Error(result.message)); return; }
      settled = true;
      cleanup();
      resolve(result.data);
    }

    window.addEventListener('message', onMessage);
    signal.addEventListener('abort', onAbort, { once: true });
    try {
      const left = Math.max(0, window.screenX + (window.outerWidth - 500) / 2);
      const top = Math.max(0, window.screenY + (window.outerHeight - 680) / 2);
      popup = window.open(authorizationUrl.href, '_blank', `popup,width=500,height=680,left=${Math.round(left)},top=${Math.round(top)}`);
    } catch { /* Treat exceptions and a null handle as a blocked popup. */ }
    if (!popup) { fail(new Error('Trình duyệt đang chặn cửa sổ Google. Hãy cho phép cửa sổ bật lên rồi thử lại.')); return; }
    try { popup.focus(); } catch { /* Some browsers restrict focus after a redirect. */ }
    interval = window.setInterval(() => {
      // Allow the final postMessage to arrive if the callback closes the popup immediately.
      if (popup?.closed && closedGrace === undefined) closedGrace = window.setTimeout(() => fail(new Error('Bạn đã đóng cửa sổ Google. Có thể thử lại khi sẵn sàng.')), 500);
    }, 500);
    deadline = window.setTimeout(() => fail(new Error('Phiên đăng nhập Google đã hết thời gian chờ. Vui lòng thử lại.')), 300_000);
  });
}
