const jwtSecretKey = process.env.JWT_SECRET_KEY
if (!jwtSecretKey || jwtSecretKey.length < 32) {
    throw new Error("JWT_SECRET_KEY is required and must be at least 32 characters long");
}

function parseCorsOrigins() {
    const origins = new Set();
    const rawList = process.env.CORS_ORIGINS ?? '';
    for (const item of rawList.split(',')) {
        const trimmed = item.trim();
        if (trimmed) origins.add(trimmed)
    }

    if (process.env.FRONTEND_URL?.trim()) {
        origins.add(process.env.FRONTEND_URL.trim());
    }

    if (process.env.NODE_ENV !== 'production') {
        origins.add('http://localhost:5173');
        origins.add('http://localhost:8081');
        origins.add('http://127.0.0.1:8081');
    }

    return Array.from(origins);
}


export const config = {
    port: process.env.PORT ?? 1234,
    dbHost: process.env.DB_HOST ?? 'localhost',
    dbUsername: process.env.DB_USERNAME,
    dbPassword: process.env.DB_PASSWORD,
    dbName: process.env.DB_DATABASE,
    dbSsl: process.env.DB_SSL === 'true',
    dbAllowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL !== undefined ?
        process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true' : process.env.NODE_ENV !== 'production',
    jwtSecretKey,
    corsOrigins: parseCorsOrigins()
}