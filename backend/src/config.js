export const config = {
    port: 1234,
    dbHost: process.env.DB_HOST ?? localhost,
    dbUsername: process.env.DB_USERNAME,
    dbPassword: process.env.DB_PASSWORD,
    dbName: process.env.DB_DATABASE,
    jwtSecretKey: process.env.JWT_SECRET_KEY
}