import jwt from 'jsonwebtoken';
import * as cookie from "cookie";

const JWT_SECRET = process.env.JWT_SECRET;
const COOKIE_NAME = 'auth_token';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

if (!JWT_SECRET) {
    console.warn('[auth] JWT_SECRET belum di-set di environment variables.');
}

export function verifyToken(token) {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (err) {
        return null;
    }
}

export function setAuthCookie(token) {
    document.cookie = [
        `${COOKIE_NAME}=${encodeURIComponent(token)}`,
        "Path=/",
        `Max-Age=${MAX_AGE_SECONDS}`,
        "SameSite=Lax",
        process.env.NODE_ENV === "production" ? "Secure" : "",
    ]
        .filter(Boolean)
        .join("; ");
}

export function clearAuthCookie() {
    document.cookie = [
        `${COOKIE_NAME}=`,
        "Path=/",
        "Max-Age=0",
        "SameSite=Lax",
        process.env.NODE_ENV === "production" ? "Secure" : "",
    ]
        .filter(Boolean)
        .join("; ");
}

export function getAuthUser(req) {
    const cookies = cookie.parseCookie(req.headers.cookie || '');
    const token = cookies[COOKIE_NAME];
    if (!token) return null;
    return verifyToken(token);
}

export { COOKIE_NAME };