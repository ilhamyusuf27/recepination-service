import { z } from "zod";
import { id, text } from "./common.ts";

const comment = text("Comment", 500);
const comment_id = id("Comment id");

export const create = z.object({ comment });
export const update = z.object({ comment_id, comment });
export const remove = z.object({ comment_id });
