
const express = require("express")

const valid = require("./validation")
const MQ = require("./yritys_mongo_query")
const { buildGeoQuery } = require("./geo_query")
const error = require("./error")

function createApp({ yritysCollection, development = true }) {
    const app = express()
    const YRITYS_API = new MQ.YRITYS(yritysCollection)

    app.get("/api/yritys",
        valid.QuerySchema(YRITYS_API.query_valueTransfer, "YRITYS_SCHEMA", false),
        valid.QueryValues(MQ.Yritys_value_sanitation, "YRITYS_VALUES"),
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

    app.use(error.ErrorEndware(development))
    return app
}

module.exports = { createApp }