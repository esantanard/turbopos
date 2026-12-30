import { pool } from "../db.js"

export default class TenantController {
    static addMember = async (req, res) => {


        res.status(200).json({
            ok: true
        })
    }

}