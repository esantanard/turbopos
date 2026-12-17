const jwtSecretKey = process.env.JWT_SECRET_KEY
if (!jwtSecretKey || jwtSecretKey.length < 32) {
    throw new Error("JWT_SECRET_KEY is required and must be at least 32 characters long");
}

export const config = {
    port: process.env.PORT ?? 1234,
    dbHost: process.env.DB_HOST ?? 'localhost',
    dbUsername: process.env.DB_USERNAME,
    dbPassword: process.env.DB_PASSWORD,
    dbName: process.env.DB_DATABASE,
    jwtSecretKey
}