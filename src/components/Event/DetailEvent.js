import { useCurrentUser } from '@/hooks/useAuth';
import { useEventId, useUpdateParticipantStatus } from '@/hooks/useEvent';
import {
    ArrowLeft, MapPin, Clock, CalendarPlus, Share2, CircleCheck,
    CalendarX, Users, ChevronRight, Navigation, Copy, Check,
    Plane, Trees, Film, Activity, Coffee, Loader2,
    Sparkles, MapPinned, BadgeCheck, PartyPopper, UserPlus,
} from 'lucide-react';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import React, { useState, useMemo } from 'react';

/* ------------------------------------------------------------------ */
/*  Constants & helpers                                                */
/* ------------------------------------------------------------------ */
const categorySettings = [
    { code: 'TRAVEL_LEISURE', desc: '🧳 Travel & Leisure', icon: Plane },
    { code: 'OUTDOOR', desc: '🌳 Outdoor', icon: Trees },
    { code: 'ENTERTAINMENT', desc: '🎬 Entertainment', icon: Film },
    { code: 'SPORTS', desc: '🏃 Sports', icon: Activity },
    { code: 'SOCIAL', desc: '🤝 Social', icon: Users },
];

const categoryTheme = {
    TRAVEL_LEISURE: {
        bg: 'from-amber-50 via-orange-50 to-amber-100',
        chip: 'bg-amber-100/80 text-amber-700',
        icon: 'text-amber-600',
        accent: 'amber',
    },
    OUTDOOR: {
        bg: 'from-emerald-50 via-lime-50 to-green-100',
        chip: 'bg-emerald-100/80 text-emerald-700',
        icon: 'text-emerald-600',
        accent: 'emerald',
    },
    ENTERTAINMENT: {
        bg: 'from-purple-50 via-violet-50 to-purple-100',
        chip: 'bg-purple-100/80 text-purple-700',
        icon: 'text-purple-600',
        accent: 'purple',
    },
    SPORTS: {
        bg: 'from-sky-50 via-blue-50 to-indigo-100',
        chip: 'bg-blue-100/80 text-blue-700',
        icon: 'text-blue-600',
        accent: 'blue',
    },
    SOCIAL: {
        bg: 'from-rose-50 via-pink-50 to-rose-100',
        chip: 'bg-rose-100/80 text-rose-700',
        icon: 'text-rose-600',
        accent: 'rose',
    },
};

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getCategoryDesc(code) {
    return categorySettings.find((c) => c.code === code)?.desc ?? code;
}
function getCategoryIcon(code) {
    return categorySettings.find((c) => c.code === code)?.icon || Coffee;
}
function getCategoryTheme(code) {
    return categoryTheme[code] || categoryTheme.SOCIAL;
}
function formatDateLong(dateStr) {
    const d = new Date(`${dateStr}T00:00:00`);
    return `${DAYS_LONG[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}
function formatTimeRange(s) {
    const start = s?.start_time?.slice(0, 5);
    if (!s?.end_time) return `${start} – End`;
    return `${start} – ${s.end_time.slice(0, 5)}`;
}
function sortedSessions(sessions) {
    return [...sessions].sort((a, b) =>
        `${a.event_date}T${a.start_time}`.localeCompare(`${b.event_date}T${b.start_time}`)
    );
}
function initials(name) {
    return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

function mapEvent(item) {
    if (!item) return null;
    return {
        id: item.id,
        event_title: item.title,
        category_code: item.categoryCode,
        location: item.location,
        description: item.description ?? '',
        capacity: item.capacity ?? null,
        organizer: item.organizer
            ? { name: item.organizer.name, role: item.organizer.role ?? 'Event Organizer' }
            : null,
        event_sessions: (item.sessions ?? []).map((session) => ({
            id: session.id,
            event_date: session.date,
            start_time: session.startTime,
            end_time: session.endTime,
            is_active: session.isActive,
        })),
        participants: (item.participants ?? []).map((p) => ({
            id: p.id,
            member_id: p.memberId,
            name: p.member?.name ?? 'Member',
            status_code: p.statusCode,
        })),
    };
}

/* ------------------------------------------------------------------ */
/*  Main page component                                                */
/* ------------------------------------------------------------------ */
export default function EventDetailPage() {
    const eventId = useParams()?.id;
    const { data: rawEvent, isLoading, isError, error } = useEventId({ id: eventId });
    const { mutate: updateStatus, isLoading: isSubmittingRsvp } = useUpdateParticipantStatus();

    const { data: currentUser, isLoading: isLoadingUser } = useCurrentUser();
    
    const currentMemberId = currentUser?.member_id ?? '';

    const event = useMemo(() => {
        const item = Array.isArray(rawEvent) ? rawEvent[0] : rawEvent;
        return mapEvent(item);
    }, [rawEvent]);

    const sessions = useMemo(() => (event ? sortedSessions(event?.event_sessions) : []), [event]);

    const participants = event?.participants ?? [];

    const spotsLeft = event?.capacity ? event.capacity - attended.length : null;


    const myParticipant = participants.find((p) => p.member_id === currentMemberId);
    const [myStatus, setMyStatus] = useState(null);
    const effectiveStatus = myStatus ?? myParticipant?.status_code ?? null;

    const [copied, setCopied] = useState(false);
    const [copiedUrl, setCopiedUrl] = useState(false);
    const [showAllParticipants, setShowAllParticipants] = useState(false);

    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const isLoggedIn = !!currentUser;

    const handleCopyLocation = () => {
        if (event?.location) {
            navigator.clipboard?.writeText(event.location);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        }
    };

    // Bawa balik ke halaman event ini setelah login berhasil.
    // Query string yang lagi aktif (kalau ada) ikut dibawa juga.
    const goLogin = () => {
        const query = searchParams.toString();
        const currentUrl = query ? `${pathname}?${query}` : pathname;
        router.push(`/login?redirect=${encodeURIComponent(currentUrl)}`);
    };

    const handleRsvp = (nextStatus) => {
        if (!isLoggedIn) {
            goLogin();
            return;
        }

        const resolved = effectiveStatus === nextStatus ? null : nextStatus;
        setMyStatus(resolved);
        updateStatus({ eventId, memberId: currentMemberId, status: resolved });
    };

    const handleCopyUrl = () => {
        const url = window.location.href;
        navigator.clipboard?.writeText(url);
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 1500);
    }

    /* ---- Error / empty states ---- */
    if (!eventId) {
        return (
            <StateScreen
                icon={CalendarX}
                title="No event selected"
                message="Missing ?id= in the URL — go back and pick an event."
                actionLabel="Browse Events"
            />
        );
    }

    if (isError) {
        return (
            <StateScreen
                icon={CalendarX}
                title="Couldn't load this event"
                message={error?.message ?? 'Something went wrong. Try again in a moment.'}
                actionLabel="Try Again"
                onAction={() => window.location.reload()}
            />
        );
    }

    if (isLoading || !event) {
        return <DetailSkeleton />;
    }

    const theme = getCategoryTheme(event.category_code);

    return (
        <div className="min-h-screen bg-[#fafafa] pb-28 sm:pb-12">
            <header className="sticky top-0 z-40 bg-[#fafafa]/80 backdrop-blur-xl border-b border-gray-100/60">
                <div className="max-w-4xl mx-auto w-full px-5 sm:px-8 h-14 flex items-center justify-between">
                    <button
                        onClick={() => window.history.back()}
                        className="group flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 transition-all duration-200 cursor-pointer"
                    >
                        <div className="w-8 h-8 rounded-full bg-gray-100 group-hover:bg-gray-200 flex items-center justify-center transition-colors duration-200">
                            <ArrowLeft className="w-4 h-4" />
                        </div>
                        <span className="hidden sm:inline">Back</span>
                    </button>
                    {/* Sisi kanan kosong — tombol share sudah di hero card */}
                </div>
            </header>

            <main className="max-w-4xl mx-auto w-full px-5 sm:px-8">
                <div
                    className={`relative mt-6 rounded-3xl overflow-hidden bg-gradient-to-br ${theme.bg} p-6 sm:p-10 shadow-sm border border-gray-100/50`}
                >
                    <button
                        onClick={handleCopyUrl}
                        className={`absolute top-4 right-4 z-30 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer group shadow-md backdrop-blur-sm border ${copiedUrl
                            ? 'bg-emerald-500 border-emerald-400 hover:bg-emerald-600'  // Warna hijau saat berhasil
                            : 'bg-white/80 border-white/20 hover:bg-white'              // Warna normal
                            }`}
                        title={copiedUrl ? 'Tersalin!' : 'Bagikan event'}
                    >
                        {copiedUrl ? (
                            <Check className="w-4 h-4 text-white" />
                        ) : (
                            <Share2 className="w-4 h-4 text-gray-600 group-hover:text-gray-900 transition-colors" />
                        )}
                    </button>

                    {/* Category chip */}
                    <span
                        className={`inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-full ${theme.chip} backdrop-blur-sm shadow-sm`}
                    >
                        {React.createElement(getCategoryIcon(event.category_code), {
                            className: 'w-3.5 h-3.5',
                        })}
                        {getCategoryDesc(event.category_code)}
                    </span>

                    {/* Title */}
                    <h1 className="mt-5 text-[1.75rem] sm:text-3xl font-bold text-gray-800 tracking-tight leading-tight max-w-2xl">
                        {event.event_title}
                    </h1>

                    {/* Date, time, location */}
                    <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-600">
                        {sessions[0] && (
                            <span className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-white/60 flex items-center justify-center">
                                    <Clock className="w-3.5 h-3.5 text-gray-500" />
                                </div>
                                <span>
                                    <span className="font-medium text-gray-700">
                                        {formatDateLong(sessions[0].event_date)}
                                    </span>
                                    <span className="mx-1.5 text-gray-300">·</span>
                                    {formatTimeRange(sessions[0])}
                                </span>
                            </span>
                        )}
                        <span className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-white/60 flex items-center justify-center">
                                <MapPin className="w-3.5 h-3.5 text-gray-500" />
                            </div>
                            <span className="font-medium text-gray-700">{event.location}</span>
                        </span>
                    </div>

                    {/* Capacity badge */}
                    {spotsLeft !== null && (
                        <div className="mt-5">
                            <span
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full ${spotsLeft <= 5
                                    ? 'bg-red-100 text-red-700'
                                    : spotsLeft <= 10
                                        ? 'bg-amber-100 text-amber-700'
                                        : 'bg-emerald-100 text-emerald-700'
                                    }`}
                            >
                                <Users className="w-3 h-3" />
                                {spotsLeft <= 0
                                    ? 'Fully booked'
                                    : `${spotsLeft} spot${spotsLeft > 1 ? 's' : ''} left`}
                            </span>
                        </div>
                    )}
                </div>

                {/* ============ MAIN GRID ============ */}
                <div className="mt-8 grid sm:grid-cols-[1fr_320px] gap-8">
                    {/* -------- MAIN COLUMN -------- */}
                    <div className="space-y-10 min-w-0">
                        {/* Description */}
                        <Section title="About this event" icon={Sparkles}>
                            <p className="text-[15px] text-gray-600 leading-relaxed whitespace-pre-line">
                                {event.description}
                            </p>
                        </Section>

                        {/* Schedule */}
                        <Section title="Schedule" icon={Clock}>
                            <div className="space-y-2.5">
                                {sessions.map((s, i) => {
                                    const sessionDate = new Date(`${s.event_date}T00:00:00`);
                                    const isToday =
                                        new Date().toDateString() === sessionDate.toDateString();
                                    return (
                                        <div
                                            key={s.id}
                                            className="group flex items-center gap-4 bg-white rounded-2xl border border-gray-100 px-5 py-4 hover:border-gray-200 hover:shadow-md transition-all duration-200"
                                        >
                                            <div
                                                className={`shrink-0 rounded-xl px-3.5 py-2 text-center transition-colors duration-200 ${isToday
                                                    ? 'bg-gray-800 text-white'
                                                    : 'bg-gray-50 text-gray-800 group-hover:bg-gray-100'
                                                    }`}
                                            >
                                                <div
                                                    className={`text-lg font-bold leading-none ${isToday ? 'text-white' : ''
                                                        }`}
                                                >
                                                    {sessionDate.getDate()}
                                                </div>
                                                <div
                                                    className={`text-[10px] font-semibold uppercase tracking-wider ${isToday ? 'text-gray-300' : 'text-gray-400'
                                                        }`}
                                                >
                                                    {MONTHS_SHORT[sessionDate.getMonth()]}
                                                </div>
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <div className="text-sm font-semibold text-gray-700">
                                                        {formatDateLong(s.event_date)}
                                                    </div>
                                                    {isToday && (
                                                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full uppercase tracking-wide">
                                                            Today
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                                                    <Clock className="w-3 h-3" />
                                                    {formatTimeRange(s)}
                                                </div>
                                            </div>
                                            {sessions.length > 1 && (
                                                <span className="shrink-0 text-[11px] font-semibold text-gray-300 bg-gray-50 px-2.5 py-1 rounded-full group-hover:bg-gray-100 transition-colors">
                                                    S{i + 1}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </Section>

                        {/* Location */}
                        <Section title="Location" icon={MapPinned}>
                            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-200">
                                <div className="p-5">
                                    <div className="flex items-start gap-4">
                                        <div className="shrink-0 w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
                                            <MapPin className="w-5 h-5 text-amber-500" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-sm font-semibold text-gray-800">
                                                {event.location}
                                            </div>
                                            <div className="text-xs text-gray-400 mt-0.5">
                                                Event venue
                                            </div>
                                            <div className="flex items-center gap-3 mt-3">
                                                <button className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 hover:text-amber-700 transition-colors cursor-pointer bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-lg">
                                                    <Navigation className="w-3.5 h-3.5" />
                                                    Directions
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="relative h-36 bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center border-t border-gray-50">
                                    <div className="text-center">
                                        <MapPinned className="w-8 h-8 text-gray-300 mx-auto mb-1" />
                                        <span className="text-xs text-gray-400 font-medium">
                                            Map preview
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </Section>

                        {/* Participants */}
                        <Section
                            title="Who's going"
                            icon={Users}
                            action={
                                participants.length > 2 ? (
                                    <button
                                        onClick={() =>
                                            setShowAllParticipants(!showAllParticipants)
                                        }
                                        className="text-xs font-semibold text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                                    >
                                        {showAllParticipants
                                            ? 'Show less'
                                            : `See all (${participants.length})`}
                                    </button>
                                ) : null
                            }
                        >
                            <div className="bg-white rounded-2xl border border-gray-100 p-5">
                                <div className="flex items-center gap-4">
                                    <div className="flex -space-x-3">
                                        {(showAllParticipants
                                            ? participants
                                            : participants.slice(0, 2)
                                        ).map((p, i) => (
                                            <div
                                                key={p.id}
                                                title={`${p.name} (${p.status_code})`}
                                                className={`w-10 h-10 rounded-full border-[3px] border-white flex items-center justify-center text-[11px] font-bold shadow-sm hover:scale-110 transition-transform duration-200 ${p.status_code === 'ATTENDED'
                                                        ? 'bg-gradient-to-br from-emerald-100 to-emerald-200 text-emerald-700'
                                                        : 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-600'
                                                    }`}
                                                style={{ zIndex: 10 - i }}
                                            >
                                                {initials(p.name)}
                                            </div>
                                        ))}

                                        {!showAllParticipants && participants.length > 2 && (
                                            <div className="w-10 h-10 rounded-full bg-gray-100 border-[3px] border-white flex items-center justify-center text-[11px] font-bold text-gray-500 shadow-sm">
                                                +{participants.length - 2}
                                            </div>
                                        )}
                                    </div>
                                    <div className="text-sm">
                                        <span className="font-bold text-gray-800">
                                            {participants.length}
                                        </span>
                                        <span className="text-gray-400"> responded</span>
                                        {spotsLeft !== null && (
                                            <span className="text-gray-300 mx-1">·</span>
                                        )}
                                        {spotsLeft !== null && spotsLeft > 0 && (
                                            <span className="text-gray-500">
                                                {spotsLeft} spot{spotsLeft > 1 ? 's' : ''} left
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </Section>
                    </div>

                    {/* -------- SIDEBAR (desktop) -------- */}
                    <aside className="hidden sm:block">
                        <div className="sticky top-20 space-y-4">
                            <RsvpCard
                                status={effectiveStatus}
                                onChange={handleRsvp}
                                spotsLeft={spotsLeft}
                                disabled={false}
                                theme={theme}
                                isLoggedIn={isLoggedIn}
                                isCheckingAuth={isLoadingUser}
                                onLogin={() => goLogin()}
                            />

                            {event.organizer && (
                                <div className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow duration-200">
                                    <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                                        Organized by
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-xs font-bold text-gray-600 shadow-sm">
                                            {initials(event.organizer.name)}
                                        </div>
                                        <div>
                                            <div className="text-sm font-semibold text-gray-800">
                                                {event.organizer.name}
                                            </div>
                                            <div className="text-xs text-gray-400">
                                                {event.organizer.role}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3">
                                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                                    Event details
                                </div>
                                <div className="space-y-3 text-sm">
                                    <div className="flex items-center gap-3 text-gray-600">
                                        <BadgeCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                                        <span>
                                            {sessions.length} session
                                            {sessions.length > 1 ? 's' : ''}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3 text-gray-600">
                                        <PartyPopper className="w-4 h-4 text-purple-500 shrink-0" />
                                        <span>Free to join</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-gray-600">
                                        <UserPlus className="w-4 h-4 text-blue-500 shrink-0" />
                                        <span>Open invitation</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>
                </div>
            </main>

            {/* ============ MOBILE STICKY RSVP BAR ============ */}
            <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-gray-100 px-5 py-4 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
                <RsvpButtons
                    status={effectiveStatus}
                    onChange={handleRsvp}
                    disabled={false}
                    compact
                />
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Section wrapper                                                    */
/* ------------------------------------------------------------------ */
function Section({ title, icon: Icon, action, children }) {
    return (
        <section>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                    {Icon && <Icon className="w-4 h-4 text-gray-400" />}
                    <h2 className="text-base font-bold text-gray-800">{title}</h2>
                </div>
                {action}
            </div>
            {children}
        </section>
    );
}

/* ------------------------------------------------------------------ */
/*  Loading / error / empty states                                     */
/* ------------------------------------------------------------------ */
function StateScreen({ icon: Icon, title, message, actionLabel, onAction }) {
    return (
        <div className="min-h-screen bg-[#fafafa] flex items-center justify-center px-6">
            <div className="text-center max-w-sm">
                <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-5">
                    <Icon className="w-7 h-7 text-gray-400" />
                </div>
                <p className="text-lg font-bold text-gray-800 mb-1">{title}</p>
                <p className="text-sm text-gray-500 leading-relaxed">{message}</p>
                {actionLabel && onAction && (
                    <button
                        onClick={onAction}
                        className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-gray-700 bg-white border border-gray-200 px-5 py-2.5 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 cursor-pointer shadow-sm"
                    >
                        {actionLabel}
                        <ChevronRight className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>
    );
}

function DetailSkeleton() {
    return (
        <div className="min-h-screen bg-[#fafafa]">
            <header className="sticky top-0 z-40 bg-[#fafafa]/80 backdrop-blur-xl border-b border-gray-100/60">
                <div className="max-w-4xl mx-auto w-full px-5 sm:px-8 h-14 flex items-center">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse" />
                        <div className="h-4 w-20 bg-gray-200 rounded-lg animate-pulse" />
                    </div>
                </div>
            </header>
            <main className="max-w-4xl mx-auto w-full px-5 sm:px-8">
                <div className="mt-6 rounded-3xl bg-gradient-to-br from-gray-100 to-gray-50 p-6 sm:p-10 animate-pulse">
                    <div className="h-7 w-28 bg-gray-200/70 rounded-full" />
                    <div className="mt-5 h-8 w-3/4 bg-gray-200/70 rounded-xl" />
                    <div className="mt-5 flex gap-4">
                        <div className="h-6 w-48 bg-gray-200/70 rounded-lg" />
                        <div className="h-6 w-32 bg-gray-200/70 rounded-lg" />
                    </div>
                </div>
                <div className="mt-8 grid sm:grid-cols-[1fr_320px] gap-8">
                    <div className="space-y-6">
                        <div className="h-4 w-24 bg-gray-200 rounded-lg animate-pulse" />
                        <div className="space-y-2">
                            <div className="h-3.5 w-full bg-gray-100 rounded-lg" />
                            <div className="h-3.5 w-5/6 bg-gray-100 rounded-lg" />
                            <div className="h-3.5 w-4/6 bg-gray-100 rounded-lg" />
                        </div>
                        <div className="h-32 w-full bg-gray-100 rounded-2xl mt-6" />
                    </div>
                    <div className="space-y-3">
                        <div className="h-44 bg-gray-100 rounded-2xl" />
                        <div className="h-24 bg-gray-100 rounded-2xl" />
                    </div>
                </div>
            </main>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  RSVP components                                                    */
/* ------------------------------------------------------------------ */
function RsvpCard({ status, onChange, spotsLeft, disabled, theme, isLoggedIn, isCheckingAuth, onLogin }) {
    if (isCheckingAuth) {
        return (
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">
                    Your response
                </div>
                <div className="h-11 bg-gray-100 rounded-xl animate-pulse" />
            </div>
        );
    }
    if (!isLoggedIn) {
        return (
            <div className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow duration-200">
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">
                    Your response
                </div>
                <div className="flex flex-col items-center gap-3 py-2">
                    <p className="text-sm text-gray-500">Please log in to response</p>
                    <button
                        onClick={onLogin}
                        className="text-sm font-semibold text-white bg-gray-800 px-6 py-2.5 rounded-xl hover:bg-gray-700 transition cursor-pointer"
                    >
                        Log In
                    </button>
                </div>
            </div>
        );
    }
    return (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow duration-200">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Your response</div>
            <RsvpButtons status={status} onChange={onChange} disabled={disabled} />
            {spotsLeft !== null && spotsLeft <= 5 && spotsLeft > 0 && (
                <div className="flex items-center gap-2 mt-4 p-3 rounded-xl bg-red-50 border border-red-100">
                    <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                    <p className="text-xs font-semibold text-red-600">
                        Only {spotsLeft} spot{spotsLeft > 1 ? 's' : ''} left — don't miss out!
                    </p>
                </div>
            )}
            {spotsLeft === 0 && (
                <div className="flex items-center gap-2 mt-4 p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <Users className="w-4 h-4 text-gray-400" />
                    <p className="text-xs font-semibold text-gray-500">This event is fully booked</p>
                </div>
            )}
        </div>
    );
}

function RsvpButtons({ status, onChange, disabled = false, compact = false }) {
    const going = status === 'ATTENDED';
    const declined = status === 'ABSENT';

    return (
        <div className={`flex gap-2.5 ${compact ? '' : 'flex-col'}`}>
            <button
                onClick={() => onChange('ATTENDED')}
                disabled={disabled || going}
                className={`flex-1 flex items-center justify-center gap-2 text-sm font-semibold px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] ${going
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200'
                    : 'bg-gray-50 text-gray-600 border border-gray-200 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700'
                    }`}
            >
                <CircleCheck className={`w-4 h-4 ${going ? 'text-white' : ''}`} />
                {going ? 'Going ✓' : 'Going'}
            </button>
            <button
                onClick={() => onChange('ABSENT')}
                disabled={disabled || declined}
                className={`flex-1 flex items-center justify-center gap-2 text-sm font-semibold px-4 py-3 rounded-xl transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] ${declined
                    ? 'bg-gray-700 text-white shadow-lg shadow-gray-200'
                    : 'bg-gray-50 text-gray-600 border border-gray-200 hover:border-gray-400 hover:bg-gray-100 hover:text-gray-800'
                    }`}
            >
                <CalendarX className={`w-4 h-4 ${declined ? 'text-white' : ''}`} />
                {declined ? 'Declined ✕' : 'Declined'}
            </button>
        </div>
    );
}