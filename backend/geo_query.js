const { InvalidValues } = require("./error")

/**  Build and throw and InvalidValues error*/
function invalidParameter(name, reason) {
    throw new InvalidValues(`Invalid ${name}`)
        .add_invalid_fields([{ name, reason }])
}

/**Parses and validate coordination type */
function parseCoordinate(value, name) {
    const coordinate = Number(value)
    if (!Number.isFinite(coordinate)) {
        invalidParameter("location", `${name} must be a number`)
    }
    return coordinate
}
/**
 * Parses and validate location to be in correct format
 * @param {*} location 
 * @returns 
 */
function parseLocation(location) {
    let latitude
    let longitude

    if (typeof location === "string") {
        const coordinates = location.split(",")
        if (coordinates.length !== 2) {
            invalidParameter("location", "Expected longitude,latitude")
        }
        longitude = parseCoordinate(coordinates[0], "longitude")
        latitude = parseCoordinate(coordinates[1], "latitude")
    }
    else if (location && typeof location === "object" && !Array.isArray(location)) {
        latitude = parseCoordinate(location.lat, "latitude")
        longitude = parseCoordinate(location.lng, "longitude")
    }
    else {
        invalidParameter("location", "Expected longitude,latitude or a Leaflet { lat, lng } object")
    }

    if (latitude < -90 || latitude > 90) {
        invalidParameter("location", "latitude must be between -90 and 90")
    }
    if (longitude < -180 || longitude > 180) {
        invalidParameter("location", "longitude must be between -180 and 180")
    }

    return { latitude, longitude }
}

/** Parses and validate radius as number
 * 
 * @param {Number} radius 
 * @returns Number
 */
function parseRadiusKm(radius) {
    const radiusKm = Number(radius)
    if (!Number.isFinite(radiusKm) || radiusKm <= 0) {
        invalidParameter("radius", "Must be a number greater than 0 (kilometers)")
    }
    return radiusKm
}

/**
 * Building valid MongoDb geospatial query 
 * @param {latitude: Number, longitude: Number} location 
 * @param {Number} radius Radius in km > 0.
 * @returns 
 */
function buildGeoQuery(location, radius) {
    const { latitude, longitude } = parseLocation(location)
    const radiusKm = parseRadiusKm(radius)

    return {
        "positions.geometry": {
            $near: {
                $geometry: {
                    type: "Point",
                    coordinates: [longitude, latitude]
                },
                $maxDistance: radiusKm * 1000
            }
        }
    }
}

module.exports = { buildGeoQuery }
