import RefreshTokensModel from "../models/refreshTokenCleanUp.models.js";

const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

export async function cleanupExpiredRefreshTokens() {
    try {
        await RefreshTokensModel.deleteExpired();
    } catch (err) {

    }
}

export function startRefreshTokenCleanup() {
    void cleanupExpiredRefreshTokens();

    const timer = setInterval(cleanupExpiredRefreshTokens,
        CLEANUP_INTERVAL_MS);
    timer.unref();
    return timer;
}