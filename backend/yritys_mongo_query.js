const valid = require("./validation/string")
const obj_tool = require("./obj_tools")
const err = require("./error")
const { Company } = require("./datatypes/yritys_rek")
const { SlowPoke } = require("./data_fetchers/slowPoke.js")
const axios = require('axios');

function inAnyString(data) {
    return new RegExp(`.* ${data}.*`, "i")
}
function startsWith(data) {
    return new RegExp(`^${data}`, "i")
}
/** Data schema-pattern that form MongoDb query in flexible matter
 * 
 */
class Yritys_Schema_model {
    kaupunki = startsWith
    osoite = inAnyString
    yhtiomuoto = inAnyString
    y_tunnus = inAnyString
    nimi = inAnyString
    toimiala = inAnyString
    toimialakoodi = startsWith
    rekisterointi_pvm = inAnyString
    website = a => { if (a == "true") { return { $ne: null } } else { return false } }
    page = (a) => { return false }
}


/** Ignore sanitazed versions and cause error
 * 
 * @param {*} a 
 * @returns 
 */
const RAISE_ERROR = (valid_ver, invalid_data, ErrorType) => { throw new ErrorType("Could not process input") }

const Yritys_value_sanitation = {
    _ALL_: [[valid.sanitizeReqEx, RAISE_ERROR]],
    kaupunki: [],
    osoite: [],
    yhtiomuoto: [],
    y_tunnus: [],
    nimi: [],
    toimiala: [],
    toimialakoodi: [[valid.isInt, RAISE_ERROR]],
    rekisterointi_pvm: [],
    website: [],
    page: [[valid.isInt, RAISE_ERROR]],
}

/** Form a new object with correct queries for mongoDb
 * 
 * @param {*} obj 
 * @param {*} schema 
 * @returns 
 */
function TransformValues(obj, schema) {
    var req = {}
    for (let [entr, dat] of Object.entries(obj)) {
        if (dat != " " && dat != null && dat != "") {
            let value = schema[entr](dat)
            if (value)
                req[entr] = value
        }
    }
    return req
}

class Cache {
    constructor(time) {
        this.cache = {}
        this.max_time = time
    }
    gen_key(...args) { return JSON.stringify(args) }
    push(key, value) {
        this.cache[key] = value
        setTimeout(() => { delete this.cache[key]; }, this.max_time)
    }

    /** Return value from cache using unique key-object
     * @param {object} key_obj Json.stringify object, using only string and number values
     * @param {*} callback Callback function where cached value can get if key is not found in the cache.
     * @returns any
     */
    async get(key_obj, callback) {
        let key = this.gen_key(key_obj)
        let res = this.cache[key]
        if (res) {
            return [key, res]
        }
        else {
            let new_res = await callback()
            this.push(key, new_res)
            return [key, new_res]
        }
    }
}

const DEFAULT_TIMEOUT = 1 * 60 * 60 * 1000
const USERAGENT_HDR = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 slowpoke',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    'Accept-Encoding': 'gzip, deflate',
    'Connection': 'keep-alive',
}
class YRITYS {
    /** Length for pagination system */
    PAGE_LENGTH = 20
    /** Basic data projection for MongoQuery */
    projection = { projection: { _id: false, tradeRegisterStatus: 0, status: 0, endDate: 0 } }
    query_valueTransfer = new Yritys_Schema_model()



    constructor(cursor, cache_timeout = DEFAULT_TIMEOUT) {
        // console.log("YRITYS API CONST")
        this.cursor = cursor
        this.total_cache = new Cache(cache_timeout)
        /**@type{[]} */
        this.geoquery_jono = Array()
        this.query_pause = 0
        this.query_lock = false
        this.slowPoke = new SlowPoke()
    }
    validate_schema() {

    }
    cleanUpSchemaValues() {

    }

    paging(page_number) {
        const len = this.PAGE_LENGTH
        var skip = 0
        if (page_number && Number.isInteger(page_number)) {
            skip = page_number > 1 ? (page_number - 1) * len : 0
        }
        return { page: page_number, skip, len }
    }

    aggregate_count(req) {
        return async () => {
            let res = await this.cursor.aggregate([{ $match: req }, { $group: { _id: null, n: { $sum: 1 } } }]).toArray()
            return res[0]?.n || 0
        }
    }
    async total_count_cache(name, callback) {
        let res = await this.total_cache.get(name, callback)
        return res
    }

    async get_query(params) {
        const param_copy = obj_tool.CopyObject(params)
        const paging = this.paging(Number(obj_tool.PopProperty(param_copy, "page")))

        var { osoite, kaupunki, ...req } = TransformValues(params, this.query_valueTransfer)
        // Halpa paikka versio kakkoseen, koska schema muutos aiheuttaa tiedon olemassaolon listassa...
        {
            if (osoite || kaupunki) {
                let positions = {}
                if (osoite) {
                    Object.assign(positions, { osoite })
                }
                if (kaupunki) {
                    Object.assign(positions, { kaupunki })
                }
                req.positions = { $elemMatch: positions }
            }
        }
        console.debug("actual request to db", req)
        var [key, total_count] = await this.total_count_cache(param_copy, this.aggregate_count(req))

        let result = await this.cursor.find(req, this.projection).skip(paging.skip)
            .limit(paging.len)
            .toArray()
        result.forEach((d) => this.build_geodata_fetch(d))
        this.slowPoke.start()

        const meta = { total: total_count, pages: Math.ceil(total_count / paging.len) }
        console.debug("Found results, meta:", meta, "paging", paging, result.length)

        return {
            data: result,
            meta
        }
    }


    build_geodata_fetch(data) {
        if (data !== undefined &&
            data.positions.length > 0 &&
            data.positions?.[0]?.geometry === undefined &&
            !(data.positions?.[0]?.failed)
        ) {
            let posi = data.positions[0]
            let func = createGeoDataFetch(posi.osoite, posi.kaupunki, posi.postinumero)
            this.slowPoke.push(func, (res) => this.resolve_new_geodata(data, res))

        }
    }
    async resolve_new_geodata(data, result) {
        if (result == 500) { return }
        if (result) {
            data.positions[0].geometry = { type: "Point", coordinates: [result.lon, result.lat], }
            data.positions[0].geocoding = result.geocoding

            let realmy = await Company.findOneAndUpdate({ y_tunnus: data.y_tunnus },
                { positions: data.positions, },
                { returnDocument: 'after', runValidators: false, context: "query" }
            )
            if (!realmy) {
                console.warn("NO RETURN FROM DB", data)
            }
        }
        else {
            data.positions[0].failed = true
            delete data.positions[0].geometry
            let realmy = await Company.findOneAndUpdate({ y_tunnus: data.y_tunnus }, { positions: data.positions, },
                { returnDocument: 'after', runValidators: false, context: "query" }
            )
        }
    }
}
var limit_calls = false
function createGeoDataFetch(address, city, postalCode, country = "FINLAND") {

    const postal_data = `street=${encodeURIComponent(address)}&city=${encodeURIComponent(city)}&postalcode=${encodeURIComponent(postalCode)}`
    const url = `https://nominatim.openstreetmap.org/search?${postal_data}&county=${country}&format=geojson&limit=1`
    async function geoCodeFetch() {

        if (limit_calls) return 500;
        try {
            const response = await axios.get(url, { headers: SlowPoke.USERAGENT }
            );
            if (response.data.features?.length == 0) return false
            const feature = response.data?.features?.[0]

            const [lon, lat] = feature?.geometry?.coordinates;

            if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
                console.log('No coordinates found', address);
                return null
            }
            return {
                lat,
                lon,
                geocoding: feature?.properties
            };
        } catch (error) {
            if ([403, 425, 429].includes(error?.status)) {
                console.error("LIMIT By SERVER", error, SlowPoke.USERAGENT)
                limit_calls = true;
                setTimeout(() => {
                    limit_calls = false
                    console.log("LIMIT Lifted, try again")
                }, 50000)
            }
            console.error('Geocoding failed for address:', address, error.message);
            return null;
        }
    }
    return geoCodeFetch
}


module.exports = { YRITYS, Yritys_value_sanitation }
