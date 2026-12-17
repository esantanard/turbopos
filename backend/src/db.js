import { createPool } from "mysql2/promise"
import { config } from "./config.js"

export const pool = createPool({
    host: config.dbHost,
    user: config.dbUsername,
    password: config.dbPassword,
    database: config.dbName,
    timezone: 'Z'
})


