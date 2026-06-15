const monClient = new MongoClient(mongo_uri)

// async function MongoDbCollection(uri, database, collection) {
//     console.log("ur", typeof uri)
//     const client = new MongoClient(uri)
//     try {
//         await client.connect();


//         const db = await client.db(database);
//         let colls = await db.collections()
//         let namespace = database + "." + collection
//         var collect_con = false
//         for (let col of colls)
//             if (col.namespace == namespace)
//                 connect = await db.collection(collection)
//         console.log("✅ Mongodb connection is created")
//         return connect

//     } catch (err) {
//         console.error("MongoDB connection error:", err);
//     }

// }
// var YRITYS = {}
// MongoDbCollection(mongo_uri, "yritysrekisteri", "tekniset_yritykset").then((a) => YRITYS = a)