import express from "express";
import { getColumn } from "../Controller/columnController.js";
import protect from "../middleware/authMiddleware.js";
import {validateId} from "../Middleware/validateId.js";

const columnroute = express.Router();

columnroute.param("boardId", validateId)

columnroute.get("/get-columns/:boardId",protect,getColumn);

export default columnroute;