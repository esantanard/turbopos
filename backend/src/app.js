import express from "express";
import cookieParser from "cookie-parser";
import helmet from 'helmet';
import cors from 'cors';
import { config } from "./config.js";
import usersRoutes from "./routes/users.routes.js";
import authRoutes from "./routes/auth.routes.js";
import tenantRoutes from "./routes/tenants.routes.js";
import limiter from "./middlewares/limiter.middleware.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";

const DEV_ORIGIN_PATTERN =
    /^https?:\/\/(?:localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(?::\d{1,5})?$/;

function isAllowedOrigin(origin) {
    if (!origin) return true;

    const allowed = new Set(config.corsOrigins);
    if (process.env.FRONTEND_URL?.trim()) {
        allowed.add(process.env.FRONTEND_URL?.trim());
    }

    if (process.env.CORS_ORIGINS) {
        for (const item of process.env.CORS_ORIGINS.split(',')) {
            const trimmed = item.trim();
            if (trimmed) allowed.add(trimmed);
        }
    }

    if (allowed.has(origin)) return true;

    if (process.env.NODE_ENV !== 'production' && DEV_ORIGIN_PATTERN.test(origin)) {
        return true
    }

    return false
}


export function createApp() {
    const app = express();
    app.set('trust proxy', 1);
    app.use(helmet());
    app.use(cors({
        origin(origin, callback) {
            if (isAllowedOrigin(origin)) {
                return callback(null, true);
            } else {
                return callback(null, false);
            }
        },
        credentials: true,
        methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Client-Platform', 'X-Device-Id']

    }))
    app.use(express.json());
    app.use(cookieParser());
    app.use(limiter);

    const startTime = Date.now();
    app.get('/health', (req, res) => {
        const upTimeSeconds = Math.floor((Date.now() - startTime) / 1000);
        res.json({
            mensaje: "Servidor corriendo",
            upTimeSeconds: upTimeSeconds,
            timestamp: new Date().toISOString()
        });
    });

    app.use("/api/v1", authRoutes);
    app.use("/api/v1", usersRoutes);
    app.use("/api/v1", tenantRoutes);

    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}

const app = createApp();

export default app;