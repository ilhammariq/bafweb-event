import { useLogin } from '@/hooks/useAuth';
import { Eye, EyeOff, Lock, Mail, Ticket, ArrowRight, Star, Loader2 } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
// Kalau project ini pakai Pages Router (bukan App Router), ganti import di atas jadi:
// import { useRouter } from 'next/router';
// const router = useRouter();
// const redirectTo = typeof router.query.redirect === 'string' ? router.query.redirect : '/';

import React, { useState } from 'react';

const GROUP_NAME = 'BAFWEB';
const DEFAULT_REDIRECT = '/';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [formError, setFormError] = useState('');
    const searchParams = useSearchParams();
    const redirectTo = searchParams.get('redirect') || DEFAULT_REDIRECT;

    const login = useLogin(redirectTo);

    const handleSubmit = (e) => {
        e.preventDefault();
        setFormError('');

        if (!email.trim() || !password.trim()) {
            setFormError('Isi email dan password dulu, ya.');
            return;
        }

        login.mutate({ email, password });
    };

    const errorMessage = formError || login.error?.message;

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* Header — sama seperti page event */}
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

            {/* Hero + Login card */}
            <section className="relative overflow-hidden flex-1 flex items-center pt-10 pb-16 sm:pb-24 bg-gradient-to-br from-slate-50 via-white to-slate-100">
                <div className="absolute -top-20 -left-16 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl" />
                <div className="absolute -bottom-12 right-0 w-72 h-72 rounded-full bg-blue-500/10 blur-3xl" />

                <div className="relative w-full max-w-md mx-auto px-4 sm:px-6">
                    <div className="text-center mb-8">
                        <span className="inline-flex items-center gap-2 bg-slate-200/50 text-slate-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-5">
                            <Star className="w-3.5 h-3.5 text-amber-500" />
                            {GROUP_NAME} Events
                        </span>
                        <h1 className="text-3xl sm:text-4xl font-bold text-slate-800 tracking-tight leading-tight">
                            Masuk ke <span className="text-amber-600">akunmu</span>
                        </h1>
                        <p className="text-slate-600 mt-3 text-sm sm:text-base">
                            {redirectTo !== DEFAULT_REDIRECT
                                ? 'Login dulu, nanti kamu balik lagi ke halaman tadi.'
                                : 'Login dulu buat lihat dan ikutan event seru dari kita.'}
                        </p>
                    </div>

                    <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg shadow-slate-200/50 border border-slate-200">
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label htmlFor="email" className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    Email
                                </label>
                                <div className="relative">
                                    <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                                    <input
                                        id="email"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="nama@email.com"
                                        className="w-full pl-11 pr-4 py-2.5 rounded-xl border-0 bg-slate-50 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                                    />
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label htmlFor="password" className="block text-xs font-semibold text-slate-600">
                                        Password
                                    </label>
                                    <a href="#" className="text-xs font-medium text-amber-600 hover:text-amber-700 transition-colors">
                                        Lupa password?
                                    </a>
                                </div>
                                <div className="relative">
                                    <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                                    <input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full pl-11 pr-11 py-2.5 rounded-xl border-0 bg-slate-50 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((v) => !v)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>

                            {errorMessage && (
                                <p className="text-xs font-medium text-red-500 bg-red-50 rounded-lg px-3 py-2">
                                    {errorMessage}
                                </p>
                            )}

                            <label className="flex items-center gap-2 text-xs text-slate-600 select-none">
                                <input
                                    type="checkbox"
                                    className="w-3.5 h-3.5 rounded border-slate-300 text-amber-500 focus:ring-amber-400/30"
                                />
                                Ingat aku di perangkat ini
                            </label>

                            <button
                                type="submit"
                                disabled={login.isPending}
                                className="w-full bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            >
                                {login.isPending ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Masuk...
                                    </>
                                ) : (
                                    <>
                                        Masuk
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            </section>

            {/* Footer — sama seperti page event */}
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