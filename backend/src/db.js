import { createPool } from "mysql2/promise"
import { config } from "./config.js"

export const pool = createPool({
    host: config.dbHost,
    user: config.dbUsername,
    password: config.dbPassword,
    database: config.dbName,
    timezone: 'Z',
    ...(config.dbSsl ? { ssl: { rejectUnauthorized: true } } : {}),
    ...(config.dbAllowPublicKeyRetrieval ? { allowPublicKeyRetrieval: true } : {})
})


export async function withTransaction(callback) {
    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        // Ejecuta las consultas pasando la conexión activa
        const result = await callback(conn);

        await conn.commit();
        return result;
    } catch (error) {
        try {
            await conn.rollback();
        } catch (rollbackError) {
            console.error('[DB] Rollback failed:', rollbackError);
        }
        throw error;
    } finally {
        // Imprescindible: devuelve la conexión al pool pase lo que pase
        conn.release();
    }
}