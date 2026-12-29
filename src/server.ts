import { loadEnv } from "./env";
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import askStructured from "./ask_core";
import 'dotenv/config';

loadEnv();

const app = express();
app.use(cors({}));

app.use(express.json());

app.post("/ask", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { query } = req.body;
    if (!query || !String(query).trim()) {
      return res.status(400).json({ error: "Field 'query' is required" });
    }
    const data = await askStructured(query);
    return res.status(200).json(data);
  } catch (error: any) {
    return res.status(500).json({
      error: `error message: ${error.message}`,
    });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Api is listening or port ${process.env.PORT}`);
});
