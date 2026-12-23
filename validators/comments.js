const { z } = require("zod");
const { id, text } = require("./common");

const comment = text("Comment", 500);
const comment_id = id("Comment id");

module.exports = {
	create: z.object({ comment }),
	update: z.object({ comment_id, comment }),
	remove: z.object({ comment_id }),
};
