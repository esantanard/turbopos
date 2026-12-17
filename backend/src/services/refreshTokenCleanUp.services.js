import RefreshTokensModel from "../models/refreshTokens.models.js";

const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

export async function cleanupExpiredRefreshTokens() {
    try {
        await RefreshTokensModel.deleteExpired();
    } catch (err) {
        console.log('Hubo un error limpiando tokens');
    }
}

export function startRefreshTokenCleanup() {
    void cleanupExpiredRefreshTokens();

    const timer = setInterval(cleanupExpiredRefreshTokens,
        CLEANUP_INTERVAL_MS);
    timer.unref();
    return timer;
}