
const express = require("express")
const fs = require("node:fs")
const path = require("node:path")

const MQ = require("./yritys_mongo_query")
const { buildGeoQuery } = require("./geo_query")
const error = require("./error")
const { Validator, ExpressValidation } = require("./validation/objectPatternValidator")

function createApp({ yritysCollection, development = true }) {
    const app = express()
    const YRITYS_API = new MQ.YRITYS(yritysCollection)
    const validator = new ExpressValidation(
        new Validator(YRITYS_API.query_valueTransfer,
            MQ.Yritys_value_sanitation,
            "YritysAPI", error.InvalidValues)
    );

    app.get("/api/yritys",
        validator.schemaValidation(),
        validator.QueryValues(),
        async (req, res, next) => {
            try {
                let result = await YRITYS_API.get_query(req.valid_query)
                res.json(result)
            }
            catch (err) { next(err) }
        }
    )

    app.get("/api/yritys/geo", async (req, res, next) => {
        try {
            const query = buildGeoQuery(req.query.location, req.query.radius)
            const result = await yritysCollection.find(query, YRITYS_API.projection).toArray()
            res.json({ data: result })
        }
        catch (err) { next(err) }
    })

    const frontendPath = path.join(__dirname, "..", "frontend", "dist")
    const frontendIndexPath = path.join(frontendPath, "index.html")
    if (fs.existsSync(frontendIndexPath)) {
        app.use(express.static(frontendPath))
        app.get("/{*path}", (req, res, next) => {
            if (req.path.startsWith("/api")) {
                return next()
            }
            res.sendFile(frontendIndexPath)
        })
    }

    app.use(error.ErrorEndware(development))
    return app
}

module.exports = { createApp }