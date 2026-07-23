import { apiAuth } from '@/constants/api';
import { setAuthCookie } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

async function loginRequest({ email, password }) {
    const res = await fetch(`${apiAuth}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
        throw new Error(data?.message || 'Could not sign in. Check your credentials and try again.');
    }

    setAuthCookie(data.token)

    return data;
}

async function fetchMe() {
    const res = await fetch('/api/auth/me');

    if (!res.ok) throw new Error("Gagal mengambil data akun.");

    const data = await res.json();

    return data.user;
}

async function logoutRequest() {
    await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
    });
}

/* ------------------------------------------------------------------ */
/*  Login                                                              */
/* ------------------------------------------------------------------ */
export function useLogin(redirect) {
    const router = useRouter();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: loginRequest,
        onSuccess: (user) => {
            queryClient.setQueryData(['me'], user);
            router.push(redirect);
        },
    });
}

export function useCurrentUser() {
    return useQuery({
        queryKey: ['me'],
        queryFn: fetchMe,
        staleTime: 5 * 60 * 1000,
        retry: false,
    });
}

export function useLogout() {
    const router = useRouter();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: logoutRequest,
        onSuccess: () => {
            queryClient.setQueryData(['me'], null);
            router.push('/login');
        },
    });
}