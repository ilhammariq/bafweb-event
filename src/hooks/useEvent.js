import { apiGetEvent } from '@/constants/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

async function fetchEvents(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${apiGetEvent}${query ? `?${query}` : ''}`);

    if (!res.ok) {
        throw new Error('Gagal mengambil data events');
    }

    return res.json();
}

export function useEvents(params = {}) {
    return useQuery({
        queryKey: ['events', params],
        queryFn: () => fetchEvents(params),
    });
}

export function useEventId(params = {}) {
    return useQuery({
        queryKey: ['events', params],
        queryFn: () => fetchEvents(params),
        enabled: !!params.id,
    });
}

async function updateParticipantStatus(payload) {
    const res = await fetch(`${apiGetEvent}/participant`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.message || 'Gagal menambahkan participant');
    }

    return data;
}

export function useUpdateParticipantStatus() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateParticipantStatus,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['participants'],
            });
        },
    });
}
