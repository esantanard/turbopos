import express from "express";
import cookieParser from "cookie-parser";
import helmet from 'helmet';
import usersRoutes from "./routes/users.routes.js";
import authRoutes from "./routes/auth.routes.js";
import limiter from "./middlewares/limiter.middleware.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";

export function createApp() {
    const app = express();
    app.set('trust proxy', 1);
    app.use(helmet());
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

    app.use("/api/v1", usersRoutes);
    app.use("/api/v1", authRoutes);

    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}

const app = createApp();

export default app;