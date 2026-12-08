import { Router } from "express";
import { getUsers, addUsers, updateUsers } from "../controllers/users.controllers.js";

const router = Router();

router.get("/users", getUsers);

router.post("/users", addUsers);

router.put("/users/:public_id", updateUsers)

router.delete("/users/:id", (req, res) => { res.send("Eliminando usuario") })

export default router;