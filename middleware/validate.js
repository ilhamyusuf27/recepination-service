/** Checks parts of the request, e.g. validate({ body: schema }), and puts the parsed values in req.valid. */
const validate = (schemas) => (req, res, next) => {
	req.valid = {};
	for (const [part, schema] of Object.entries(schemas)) {
		req.valid[part] = schema.parse(req[part] ?? {});
	}
	next();
};

module.exports = validate;
