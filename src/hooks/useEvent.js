import { apiGetEvent } from '@/constants/api';
import { useQuery } from '@tanstack/react-query';

async function fetchEvents(params = {}) {
    console.log(apiGetEvent)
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
