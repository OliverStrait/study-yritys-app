
const express = require("express")
const { MongoClient } = require("mongodb")
const mongoose = require("mongoose")

const valid = require("./validation")
const MQ = require("./yritys_mongo_query")
const { buildGeoQuery, GEO_INDEX } = require("./geo_query")
const mongo_uri = "mongodb://localhost:27017"
const error = require("./error")

const app = express()

const monClient = new MongoClient(mongo_uri)
mongoose.connect(mongo_uri + "/yritysrekisteri")
    .then(() => console.log("MongoDB connected"))
    .catch(err => console.error(err));

const MDB = monClient.db("yritysrekisteri",)
// const MDB_yritys_coll = MDB.collection("tekniset_yritykset")
//tekninen_v2,
const MDB_yritys_coll = MDB.collection("tekninen_v2")
const YRITYS_API = new MQ.YRITYS(MDB_yritys_coll)
const DEVELOPMENT = true
let geoIndexPromise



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
        const result = await MDB_yritys_coll.find(query, YRITYS_API.projection).toArray()
        res.json({ data: result })
    }
    catch (err) { next(err) }
})

app.use(error.ErrorEndware(DEVELOPMENT))

module.exports = { app }