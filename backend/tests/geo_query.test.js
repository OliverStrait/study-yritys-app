import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { buildGeoQuery } = require("../geo_query.js");
const { InvalidValues } = require("../error.js");

describe("buildGeoQuery", () => {
    it("treats comma-separated coordinates as GeoJSON longitude,latitude", () => {
        expect(buildGeoQuery("24.9384,60.1699", "2.5")).toEqual({
            "positions.geometry": {
                $near: {
                    $geometry: {
                        type: "Point",
                        coordinates: [24.9384, 60.1699],
                    },
                    $maxDistance: 2500,
                },
            },
        });
    });

    it("accepts a Leaflet location object", () => {
        expect(buildGeoQuery({ lat: 60, lng: 25 }, 1)["positions.geometry"].$near.$geometry.coordinates)
            .toEqual([25, 60]);
    });

    it.each([
        [null, 1],
        ["24,91", 1],
        ["60,181", 1],
        ["60,24", 0],
        ["60,24", "not-a-number"],
    ])("rejects invalid location/radius input", (location, radius) => {
        expect(() => buildGeoQuery(location, radius)).toThrow(InvalidValues);
    });
});
