import express from "express";
import { pool } from "./db.js";
import { config } from "./config.js";
import usersRoutes from "./routes/users.routes.js";

const app = express();
const PORT = config.port || 3000;

const startTime = Date.now();

app.get('/health', (req, res) => {
    const upTimeSeconds = Math.floor((Date.now() - startTime) / 1000)
    res.json(
        {
            mensaje: "Servidor corriendo",
            upTimeSeconds: upTimeSeconds,
            timestamp: new Date().toISOString()
        }
    );
})

app.use(express.json());

app.use(usersRoutes);


app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
})

export default app;