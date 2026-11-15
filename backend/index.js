const { MongoClient } = require("mongodb")
const mongoose = require("mongoose")
const { createApp } = require("./app.js")

const PORT = 5657;
const mongo_uri = "mongodb://localhost:27017"

const monClient = new MongoClient(mongo_uri)
mongoose.connect(mongo_uri + "/yritysrekisteri")
    .then(() => console.log("MongoDB connected"))
    .catch(err => console.error(err));

const MDB = monClient.db("yritysrekisteri")
const yritysCollection = MDB.collection("tekninen_v2")
const app = createApp({ yritysCollection, development: true })
app.listen(PORT, () => { console.log(`✅ @ :${PORT}/ Node server started `) })
