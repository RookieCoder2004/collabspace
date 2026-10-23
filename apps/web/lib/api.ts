import ky, { type KyInstance, type Options } from 'ky';
import { useAuthStore } from '@/store/authStore';
import { refreshSocketAuth } from '@/lib/socket';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

function createClient(): KyInstance {
  return ky.create({
    prefixUrl: `${API_URL}/api`,
    timeout:   30_000,
    hooks: {
      beforeRequest: [
        (request) => {
          const token = useAuthStore.getState().accessToken;
          if (token) request.headers.set('Authorization', `Bearer ${token}`);
        },
      ],
      afterResponse: [
        async (request, _options, response) => {
          if (response.status !== 401) return response;

          const { refreshToken, setTokens, clearAuth } = useAuthStore.getState();
          if (!refreshToken) {
            clearAuth();
            document.cookie = 'cs-access-token=; path=/; max-age=0; samesite=lax';
            return response;
          }

          try {
            const data = await ky
              .post(`${API_URL}/api/auth/refresh`, { json: { refreshToken } })
              .json<{ tokens: { accessToken: string; refreshToken: string } }>();

            setTokens(data.tokens);
            document.cookie = `cs-access-token=${encodeURIComponent(data.tokens.accessToken)}; path=/; max-age=900; samesite=lax`;
            refreshSocketAuth();
            request.headers.set('Authorization', `Bearer ${data.tokens.accessToken}`);
            return ky(request);
          } catch {
            clearAuth();
            document.cookie = 'cs-access-token=; path=/; max-age=0; samesite=lax';
            return response;
          }
        },
      ],
    },
  });
}

export const api = createClient();

// ─── Typed helpers ────────────────────────────────────────────────────
export function get<T>(url: string, opts?: Options)                     { return api.get(url, opts).json<T>(); }
export function post<T>(url: string, json: unknown, opts?: Options)     { return api.post(url, { ...opts, json }).json<T>(); }
export function patch<T>(url: string, json: unknown, opts?: Options)    { return api.patch(url, { ...opts, json }).json<T>(); }
export function del(url: string, opts?: Options)                        { return api.delete(url, opts); }
