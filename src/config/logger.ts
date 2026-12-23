import { pino } from "pino";
import env from "./env.ts";

export default pino({ level: env.LOG_LEVEL });
