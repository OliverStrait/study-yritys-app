const express = require("express")
const { MongoClient } = require("mongodb")
const mongoose = require("mongoose")

const valid = require("./validation")
const MQ = require("./yritys_mongo_query")
const mongo_uri = "mongodb://localhost:27017"
const error = require("./error")

const app = express()
const PORT = 5657;
const monClient = new MongoClient(mongo_uri)
mongoose.connect(mongo_uri + "/yritysrekisteri").then(() => console.log("MongoDB connected"))
    .catch(err => console.error(err));

const MDB = monClient.db("yritysrekisteri",)
// const MDB_yritys_coll = MDB.collection("tekniset_yritykset")
//tekninen_v2,
const MDB_yritys_coll = MDB.collection("tekninen_v2")
const YRITYS_API = new MQ.YRITYS(MDB_yritys_coll)
const DEVELOPMENT = true

app.get("/api/yritys", (req, res, next) => {
    return next()
},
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

app.listen(PORT, () => { console.log(`✅ @ :${PORT}/ Node server started `) })
app.use(error.ErrorEndware(DEVELOPMENT))