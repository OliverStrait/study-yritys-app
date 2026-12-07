require("dotenv").config({ path: require("path").join(__dirname, ".env") })

const { MongoClient } = require("mongodb")
const mongoose = require("mongoose")
const { createApp } = require("./app.js")

const PORT = process.env.PORT || 5657;
const mongo_uri = process.env.MONGODB_URI_Y || process.env.MONGODB_URI

const mongo_collection = process.env.MONGODB_COLLECTION_Y || process.env.MONGODB_COLLECTION
const development_setting = process.env.DEVELOPMENT

if (!mongo_uri || !mongo_collection ||
    !["true", "false"].includes(development_setting)) {
    throw new Error("Set MONGODB_URI,  MONGODB_COLLECTION, and DEVELOPMENT in backend/.env")
}

const development = development_setting === "true"
const monClient = new MongoClient(mongo_uri)
mongoose.connect(mongo_uri)
    .then(() => console.log("MongoDB connected"))
    .catch(err => console.error(err));

const MDB = monClient.db()
const yritysCollection = MDB.collection(mongo_collection)
const app = createApp({ yritysCollection, development })
app.listen(PORT, () => { console.log(`✅ @ :${PORT}/ Node server started `) })
