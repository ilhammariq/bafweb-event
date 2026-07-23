import { useEvents } from '@/hooks/useEvent';
import { Activity, ArrowRight, CalendarPlus, CalendarX, ChevronDown, CircleCheck, Clock, Coffee, Film, LayoutGrid, List, Loader2, MapPin, Palette, Plane, Search, Sparkles, Star, Ticket, Trees, Users } from 'lucide-react';
import Link from 'next/link';
import React, { useState, useMemo, useEffect, useRef } from 'react';

// Event categories (type: CATEGORY_EVENT)
const categorySettings = [
    { code: 'TRAVEL_LEISURE', desc: '🧳 Travel & Leisure', icon: Plane },
    { code: 'OUTDOOR', desc: '🌳 Outdoor', icon: Trees },
    { code: 'ENTERTAINMENT', desc: '🎬 Entertainment', icon: Film },
    { code: 'SPORTS', desc: '🏃 Sports', icon: Activity },
    { code: 'SOCIAL', desc: '🤝 Social', icon: Users },
];

// All events belong to a single group
const GROUP_NAME = 'BAFWEB';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function sortedSessions(sessions) {
    return [...sessions].sort((a, b) =>
        `${a.event_date}T${a.start_time}`.localeCompare(`${b.event_date}T${b.start_time}`)
    );
}

function nextUpcoming(sessions) {
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = sortedSessions(sessions);
    return upcoming.find((s) => s.event_date >= today) ?? upcoming[0];
}

function formatTimeRange(session) {
    const start = session?.start_time.slice(0, 5);
    if (!session?.end_time) return `${start} – End`;
    return `${start} – ${session.end_time.slice(0, 5)}`;
}

function formatDateLong(dateStr) {
    const d = new Date(`${dateStr}T00:00:00`);
    return `${DAYS_LONG[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

function getCategoryDesc(code) {
    return categorySettings.find((c) => c.code === code)?.desc ?? code;
}

function getCategoryIcon(code) {
    const cat = categorySettings.find((c) => c.code === code);
    return cat?.icon || Coffee;
}

// --- Category colors using Tailwind classes (general) ---
const categoryTheme = {
    TRAVEL_LEISURE: { bg: 'from-amber-100 to-amber-200', chip: 'bg-amber-100 text-amber-800' },
    OUTDOOR: { bg: 'from-lime-100 to-lime-200', chip: 'bg-lime-100 text-lime-800' },
    ENTERTAINMENT: { bg: 'from-purple-100 to-purple-200', chip: 'bg-purple-100 text-purple-800' },
    SPORTS: { bg: 'from-blue-100 to-blue-200', chip: 'bg-blue-100 text-blue-800' },
    SOCIAL: { bg: 'from-rose-100 to-rose-200', chip: 'bg-rose-100 text-rose-800' },
};

function getCategoryTheme(code) {
    return categoryTheme[code] || categoryTheme.SOCIAL;
}

// --- Determine event status based on the nearest session ---
function getEventStatus(event) {
    const today = new Date().toISOString().slice(0, 10);
    const sessions = sortedSessions(event.event_sessions);
    const nearest = sessions.find((s) => s.event_date >= today);
    if (!nearest) return 'past';
    if (nearest.event_date === today) return 'ongoing';
    return 'upcoming';
}

// --- Main component ---
export default function EventDiscoveryPage() {
    const { data: rawEvents, isLoading, isError, error } = useEvents({ active: true });

    const events = useMemo(() => {
        return (rawEvents ?? []).map((item) => ({
            id: item.id,
            event_title: item.title,
            category_code: item.categoryCode,
            location: item.location,
            description: item.description ?? "",
            is_active: item.isActive,

            event_sessions: (item.sessions ?? []).map((session) => ({
                id: session.id,
                event_date: session.date,
                start_time: session.startTime,
                end_time: session.endTime,
                is_active: session.isActive,
            })),

            tags: [],
        }));
    }, [rawEvents]);

    const [query, setQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('ALL');
    const [expandedId, setExpandedId] = useState(null);
    const [slideIndex, setSlideIndex] = useState(0);
    const [isAutoPlay, setIsAutoPlay] = useState(true);
    const slideContainerRef = useRef(null);
    const autoPlayTimerRef = useRef(null);

    // Filter based on query and category
    const filteredEvents = useMemo(() => {
        return events
            .filter((e) => activeCategory === "ALL" || e.category_code === activeCategory)
            .filter(
                (e) =>
                    query.trim() === "" ||
                    e.event_title.toLowerCase().includes(query.toLowerCase()) ||
                    e.location.toLowerCase().includes(query.toLowerCase()) ||
                    e.description.toLowerCase().includes(query.toLowerCase())
            );
    }, [events, query, activeCategory]);

    // Group events by status
    const { featuredEvents, restEvents, pastEvents } = useMemo(() => {
        const today = new Date().toISOString().slice(0, 10);

        const upcoming = [];
        const ongoing = [];
        const past = [];

        filteredEvents.forEach((e) => {
            const status = getEventStatus(e);
            if (status === 'upcoming') upcoming.push(e);
            else if (status === 'ongoing') ongoing.push(e);
            else past.push(e);
        });

        const getNearestDate = (event) => {
            const sessions = sortedSessions(event.event_sessions);
            const nearest = sessions.find((s) => s.event_date >= today) ?? sessions[sessions.length - 1];
            return nearest ? nearest.event_date : '9999-12-31';
        };

        const getLatestPastDate = (event) => {
            const sessions = sortedSessions(event.event_sessions);
            return sessions[sessions.length - 1]?.event_date ?? '0000-01-01';
        };

        upcoming.sort((a, b) => getNearestDate(a).localeCompare(getNearestDate(b)));
        past.sort((a, b) => getLatestPastDate(b).localeCompare(getLatestPastDate(a)));

        let featured = [];
        let rest = [];

        if (ongoing.length > 0) {
            featured = [...ongoing];
            rest = [...upcoming];
        } else {
            if (upcoming.length > 0) {
                featured = [upcoming[0]];
                rest = upcoming.slice(1);
            } else {
                featured = [];
                rest = [];
            }
        }

        return { featuredEvents: featured, restEvents: rest, pastEvents: past };
    }, [filteredEvents]);

    // Auto-play
    useEffect(() => {
        if (!isAutoPlay || featuredEvents.length <= 1) {
            if (autoPlayTimerRef.current) {
                clearInterval(autoPlayTimerRef.current);
                autoPlayTimerRef.current = null;
            }
            return;
        }
        autoPlayTimerRef.current = setInterval(() => {
            setSlideIndex((prev) => (prev + 1) % featuredEvents.length);
        }, 5000);
        return () => {
            if (autoPlayTimerRef.current) {
                clearInterval(autoPlayTimerRef.current);
                autoPlayTimerRef.current = null;
            }
        };
    }, [isAutoPlay, featuredEvents.length]);

    // Pause on hover
    const handleMouseEnter = () => setIsAutoPlay(false);
    const handleMouseLeave = () => setIsAutoPlay(true);

    const goToPrev = () => {
        setSlideIndex((prev) => (prev - 1 + featuredEvents.length) % featuredEvents.length);
    };

    const goToNext = () => {
        setSlideIndex((prev) => (prev + 1) % featuredEvents.length);
    };

    if (isError) {
        return (
            <div className="min-h-screen flex items-center justify-center text-red-500">
                {error?.message ?? "Failed to load events"}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* Header */}
            <header className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-4 flex items-center justify-between border-b border-slate-200">
                <div className="flex items-center gap-2.5 font-bold text-lg tracking-tight text-slate-800">
                    <span>
                        {GROUP_NAME} <span className="text-amber-600">· Events</span>
                    </span>
                </div>
                <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-600">
                    <a href="#" className="hover:text-slate-800 transition-colors">Explore</a>
                    <a href="#" className="hover:text-slate-800 transition-colors">Categories</a>
                    <a href="#" className="hover:text-slate-800 transition-colors">About</a>
                </nav>
            </header>

            {/* Hero */}
            <section className="relative overflow-hidden pt-8 pb-20 sm:pb-28 bg-gradient-to-br from-slate-50 via-white to-slate-100">
                <div className="absolute -top-20 -left-16 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl" />
                <div className="absolute -bottom-12 right-0 w-72 h-72 rounded-full bg-blue-500/10 blur-3xl" />

                <div className="relative max-w-6xl mx-auto px-4 sm:px-6 text-center">
                    <span className="inline-flex items-center gap-2 bg-slate-200/50 text-slate-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-5">
                        <Star className="w-3.5 h-3.5 text-amber-500" />
                        {GROUP_NAME} Events
                    </span>
                    <h1 className="text-4xl sm:text-5xl font-bold text-slate-800 tracking-tight max-w-2xl mx-auto leading-tight">
                        Fun activities <br className="sm:hidden" />
                        <span className="text-amber-600">for all of us</span>
                    </h1>
                    <p className="text-slate-600 mt-4 max-w-md mx-auto text-base">
                        From sports to casual hangouts, all the events hosted by our group.
                    </p>
                </div>

                <div className="relative max-w-3xl mx-auto px-4 sm:px-6 mt-8">
                    <div className="bg-white rounded-2xl p-2.5 flex flex-col sm:flex-row gap-2 shadow-lg shadow-slate-200/50 border border-slate-200">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                            <input
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                type="text"
                                placeholder="Search event, location, or description..."
                                className="w-full pl-11 pr-4 py-2.5 rounded-xl border-0 bg-slate-50 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                            />
                        </div>
                        <button className="shrink-0 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all cursor-pointer">
                            <Search className="w-4 h-4 inline mr-1.5" />
                            Search
                        </button>
                    </div>
                </div>
            </section>

            {/* Main */}
            <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 mt-6 pb-20">
                {/* Category pills */}
                <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2 mb-6 pt-4">
                    <button
                        onClick={() => setActiveCategory('ALL')}
                        className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${activeCategory === 'ALL'
                            ? 'bg-slate-800 text-white shadow-md'
                            : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
                            }`}
                    >
                        <LayoutGrid className="w-4 h-4 inline mr-1.5" />
                        All
                    </button>
                    {categorySettings.map((cat) => {
                        const Icon = cat.icon;
                        return (
                            <button
                                key={cat.code}
                                onClick={() => setActiveCategory(cat.code)}
                                className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${activeCategory === cat.code
                                    ? 'bg-slate-800 text-white shadow-md'
                                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
                                    }`}
                            >
                                <Icon className="w-4 h-4 inline mr-1.5" />
                                {cat.desc}
                            </button>
                        );
                    })}
                </div>

                {isLoading ? (
                    <LoadingState />
                ) : filteredEvents.length === 0 ? (
                    <div className="flex flex-col items-center justify-center text-center py-24 bg-white rounded-3xl border border-dashed border-slate-300">
                        <CalendarX className="w-10 h-10 text-slate-300 mb-3" />
                        <p className="text-slate-700 font-medium">No matching events yet</p>
                        <p className="text-sm text-slate-500 mt-1">Try a different keyword or browse all categories.</p>
                    </div>
                ) : (
                    <>
                        {/* Featured Slider */}
                        {featuredEvents.length > 0 && (
                            <div
                                className="mb-8 relative"
                                onMouseEnter={handleMouseEnter}
                                onMouseLeave={handleMouseLeave}
                            >
                                <div className="overflow-hidden rounded-3xl relative">
                                    <div
                                        ref={slideContainerRef}
                                        className="flex transition-transform duration-500 ease-in-out"
                                        style={{ transform: `translateX(-${slideIndex * 100}%)` }}
                                    >
                                        {featuredEvents.map((event) => (
                                            <div key={event.id} className="w-full flex-shrink-0">
                                                <FeaturedCard
                                                    event={event}
                                                    theme={getCategoryTheme(event.category_code)}
                                                    categoryLabel={getCategoryDesc(event.category_code)}
                                                    status={getEventStatus(event)}
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    {/* Prev/next navigation buttons (shown if more than 1 slide) */}
                                    {featuredEvents.length > 1 && (
                                        <>
                                            <button
                                                onClick={goToPrev}
                                                className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-slate-700 p-2 rounded-full shadow-md transition-all z-10"
                                            >
                                                <ChevronDown className="w-5 h-5 rotate-90" />
                                            </button>
                                            <button
                                                onClick={goToNext}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-slate-700 p-2 rounded-full shadow-md transition-all z-10"
                                            >
                                                <ChevronDown className="w-5 h-5 -rotate-90" />
                                            </button>
                                        </>
                                    )}
                                </div>

                                {/* Dots indicator */}
                                {featuredEvents.length > 1 && (
                                    <div className="flex justify-center gap-2 mt-4">
                                        {featuredEvents.map((_, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => setSlideIndex(idx)}
                                                className={`w-2.5 h-2.5 rounded-full transition-colors ${slideIndex === idx ? 'bg-amber-500' : 'bg-slate-300'
                                                    }`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Grid of the rest of the events */}
                        {restEvents.length > 0 && (
                            <>
                                <div className="flex items-center gap-3 mt-10 mb-5">
                                    <h2 className="text-lg font-semibold text-slate-800 tracking-tight">More events</h2>
                                    <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                                        {restEvents.length} events
                                    </span>
                                </div>
                                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {restEvents.map((event) => (
                                        <EventCard
                                            key={event.id}
                                            event={event}
                                            theme={getCategoryTheme(event.category_code)}
                                            categoryLabel={getCategoryDesc(event.category_code)}
                                            status={getEventStatus(event)}
                                            isExpanded={expandedId === event.id}
                                            onToggle={() => setExpandedId(expandedId === event.id ? null : event.id)}
                                        />
                                    ))}
                                </div>
                            </>
                        )}

                        {/* Separate section for past events */}
                        {pastEvents.length > 0 && (
                            <details className="mt-12 group">
                                <summary className="cursor-pointer list-none flex items-center gap-3 mb-5 select-none">
                                    <h2 className="text-lg font-semibold text-slate-500 tracking-tight">
                                        Past events
                                    </h2>
                                    <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                                        {pastEvents.length} events
                                    </span>
                                    <ChevronDown className="w-4 h-4 text-slate-400 transition-transform group-open:rotate-180" />
                                </summary>
                                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 opacity-60">
                                    {pastEvents.map((event) => (
                                        <EventCard
                                            key={event.id}
                                            event={event}
                                            theme={getCategoryTheme(event.category_code)}
                                            categoryLabel={getCategoryDesc(event.category_code)}
                                            status={getEventStatus(event)}
                                            isExpanded={expandedId === event.id}
                                            onToggle={() => setExpandedId(expandedId === event.id ? null : event.id)}
                                        />
                                    ))}
                                </div>
                            </details>
                        )}
                    </>
                )}
            </main>

            {/* Footer */}
            <footer className="border-t border-slate-200 py-8 bg-white">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-600">
                    <span className="flex items-center gap-2 font-semibold text-slate-800">
                        <div className="w-7 h-7 rounded-full bg-amber-500 flex items-center justify-center text-white text-xs">
                            <Ticket className="w-3.5 h-3.5" />
                        </div>
                        {GROUP_NAME}
                    </span>
                    <span>&copy; {new Date().getFullYear()} {GROUP_NAME} — All events for all of us.</span>
                </div>
            </footer>
        </div>
    );
}

// --- Loading State (skeleton + spinner) ---
function LoadingState() {
    return (
        <div>
            {/* Status pill */}
            <div className="flex items-center justify-center gap-2 mb-6 text-sm font-medium text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                Finding fun activities for you...
            </div>

            {/* Featured slider skeleton */}
            <div className="mb-8 rounded-3xl overflow-hidden bg-white shadow-md">
                <div className="grid sm:grid-cols-[1fr_1.6fr] animate-pulse">
                    <div className="h-56 sm:h-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-end p-6">
                        <div className="bg-white/70 rounded-2xl w-16 h-14" />
                    </div>
                    <div className="p-6 sm:p-8 space-y-3">
                        <div className="h-5 w-28 bg-slate-100 rounded-full" />
                        <div className="h-6 w-3/4 bg-slate-200 rounded-lg" />
                        <div className="h-4 w-full bg-slate-100 rounded-lg" />
                        <div className="h-4 w-2/3 bg-slate-100 rounded-lg" />
                        <div className="h-4 w-1/2 bg-slate-100 rounded-lg mt-2" />
                        <div className="h-9 w-32 bg-slate-200 rounded-xl mt-4" />
                    </div>
                </div>
            </div>

            {/* Grid skeleton */}
            <div className="flex items-center gap-3 mb-5">
                <div className="h-5 w-28 bg-slate-200 rounded-full animate-pulse" />
                <div className="h-4 w-16 bg-slate-100 rounded-full animate-pulse" />
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                    <div
                        key={i}
                        className="rounded-2xl bg-white shadow-sm overflow-hidden animate-pulse"
                        style={{ animationDelay: `${i * 75}ms` }}
                    >
                        <div className="h-32 bg-gradient-to-br from-slate-100 to-slate-200" />
                        <div className="p-4 space-y-2.5">
                            <div className="h-4 w-4/5 bg-slate-200 rounded-lg" />
                            <div className="h-3 w-full bg-slate-100 rounded-lg" />
                            <div className="h-3 w-1/2 bg-slate-100 rounded-lg" />
                            <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100">
                                <div className="h-3 w-14 bg-slate-100 rounded-full" />
                                <div className="h-3 w-16 bg-slate-100 rounded-full" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// --- Featured Card ---
function FeaturedCard({ event, theme, categoryLabel, status }) {
    const sessions = sortedSessions(event?.event_sessions);
    const next = nextUpcoming(sessions);
    const day = new Date(`${next?.event_date}T00:00:00`);

    const statusColor =
        status === 'ongoing' ? 'bg-emerald-100 text-emerald-700' :
            status === 'upcoming' ? 'bg-blue-100 text-blue-700' :
                'bg-slate-100 text-slate-600';

    const statusLabel = status === 'ongoing' ? 'Happening Now' :
        status === 'upcoming' ? 'Upcoming' : 'Past';

    return (
        <div className="overflow-hidden bg-white rounded-2xl shadow-md">
            <div className="grid sm:grid-cols-[1fr_1.6fr]">
                <div className={`relative h-56 sm:h-full bg-gradient-to-br ${theme.bg} p-6 flex items-end`}>
                    <div className="relative flex items-end gap-3">
                        <div className="bg-white/95 rounded-2xl px-4 py-2 text-center shadow-sm">
                            <div className="text-2xl font-bold text-slate-800 leading-none">{day.getDate()}</div>
                            <div className="text-[11px] font-medium text-slate-500 uppercase">{MONTHS_SHORT[day.getMonth()]}</div>
                        </div>
                        <span className={`text-[11px] font-semibold px-3 py-1 rounded-full ${statusColor}`}>
                            {statusLabel}
                        </span>
                    </div>
                </div>

                <div className="p-6 sm:p-8 flex flex-col justify-center">
                    <span className={`w-fit text-[11px] font-semibold px-3 py-1 rounded-full mb-3 ${theme.chip}`}>
                        {React.createElement(getCategoryIcon(event.category_code), { className: 'w-3 h-3 inline mr-1.5' })}
                        {categoryLabel}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight leading-snug">
                        {event.event_title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{event.description}</p>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                        {event.tags?.map((tag, i) => (
                            <span key={i} className="text-[11px] font-medium bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">
                                #{tag}
                            </span>
                        ))}
                    </div>

                    <div className="flex items-center gap-1.5 text-sm text-slate-600 mt-3">
                        <MapPin className="w-4 h-4 text-amber-500" />
                        {event.location}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600 mt-1">
                        <Clock className="w-4 h-4" />
                        {formatDateLong(next.event_date)} · {formatTimeRange(next)}
                        {sessions.length > 1 && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
                                <CalendarPlus className="w-3 h-3" />
                                {sessions.length} sessions
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-3 mt-5">
                        <Link href={`/event/${event.id}`} className="bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all cursor-pointer">
                            View Details
                            <ArrowRight className="w-4 h-4 inline ml-1.5" />
                        </Link>
                        <span className="text-xs text-slate-500">
                            <CircleCheck className="w-3.5 h-3.5 inline mr-1 text-emerald-500" />
                            Join us!
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

// --- Event Card ---
function EventCard({ event, theme, categoryLabel, status, isExpanded, onToggle }) {
    const sessions = sortedSessions(event?.event_sessions);
    const next = nextUpcoming(sessions);
    const day = new Date(`${next?.event_date}T00:00:00`);
    const hasMultipleSessions = sessions.length > 1;

    const statusColor =
        status === 'ongoing' ? 'bg-emerald-100 text-emerald-700' :
            status === 'upcoming' ? 'bg-blue-100 text-blue-700' :
                'bg-slate-100 text-slate-600';

    const statusLabel = status === 'ongoing' ? 'Happening Now' :
        status === 'upcoming' ? 'Upcoming' : 'Past';

    return (
        <div className="relative bg-white rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col h-full">
            <div className={`h-35 bg-gradient-to-br ${theme.bg} p-3 flex items-start justify-between rounded-t-2xl`}>
                <div className="relative flex items-center gap-2.5">
                    <div className="bg-white/95 rounded-xl px-2.5 py-1 text-center leading-none shadow-sm">
                        <span className="block text-base font-bold text-slate-800">{day.getDate()}</span>
                        <span className="block text-[10px] font-medium text-slate-500 uppercase">{MONTHS_SHORT[day.getMonth()]}</span>
                    </div>
                </div>
                <div className="relative flex flex-col items-end gap-1">
                    <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${theme.chip}`}>
                        {React.createElement(getCategoryIcon(event.category_code), { className: 'w-3 h-3 inline mr-1' })}
                        {categoryLabel}
                    </span>
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${statusColor}`}>
                        {statusLabel}
                    </span>
                </div>
            </div>

            <div className="p-4 flex flex-col flex-1">
                <div className='mb-4'>
                    <h3 className="font-semibold text-slate-800 leading-snug text-sm">{event.event_title}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{event.description}</p>

                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
                        <MapPin className="w-3.5 h-3.5 text-amber-500" />
                        <span className="truncate">{event.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                        <Clock className="w-3.5 h-3.5" />
                        {formatTimeRange(next)}
                        {hasMultipleSessions && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full ml-1">
                                <CalendarPlus className="w-3 h-3" />
                                {sessions.length}
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-100 mt-3.5">
                    <div className="flex gap-1.5">
                        {event.tags?.slice(0, 2).map((tag, i) => (
                            <span key={i} className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                                #{tag}
                            </span>
                        ))}
                    </div>
                    <div className="flex items-center gap-2">
                        {hasMultipleSessions && (
                            <button
                                onClick={onToggle}
                                className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer flex items-center gap-0.5"
                            >
                                <List className="w-3.5 h-3.5" />
                                Schedule
                                <ChevronDown
                                    className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                />
                            </button>
                        )}
                        <Link href={`/event/${event.id}`} className="text-sm font-semibold text-amber-600 hover:text-amber-700 transition-colors cursor-pointer flex items-center gap-1">
                            Details
                            <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </div>
            </div>

            {/* Schedule dropdown: floating, doesn't push the card / grid row height */}
            {isExpanded && (
                <div className="absolute top-full left-0 right-0 mt-2 z-20 bg-white border border-slate-200 rounded-2xl shadow-lg p-3 space-y-1.5">
                    {sessions.map((s) => (
                        <div key={s.id} className="flex items-center justify-between text-xs bg-slate-50 rounded-lg px-2.5 py-1.5">
                            <span className="text-slate-500">{formatDateLong(s.event_date)}</span>
                            <span className="font-medium text-slate-700">{formatTimeRange(s)}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}