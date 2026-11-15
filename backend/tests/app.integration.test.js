import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";
import request from "supertest";

const require = createRequire(import.meta.url);
const { createApp } = require("../app.js");

let app;
let collection;
let findCursor;

beforeEach(() => {
    vi.spyOn(console, "debug").mockImplementation(() => { });
    vi.spyOn(console, "log").mockImplementation(() => { });

    findCursor = {
        skip: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockResolvedValue([]),
    };
    collection = {
        aggregate: vi.fn(() => ({
            toArray: vi.fn().mockResolvedValue([{ n: 3 }]),
        })),
        find: vi.fn(() => findCursor),
    };
    app = createApp({ yritysCollection: collection });
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe("yritys API integration", () => {
    it("returns company results and metadata for a valid search", async () => {
        const company = { y_tunnus: "1234567-8", positions: [] };
        findCursor.toArray.mockResolvedValue([company]);

        const response = await request(app)
            .get("/api/yritys")
            .query({ kaupunki: "Helsinki", toimialakoodi: "62", page: "2" });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            data: [company],
            meta: { total: 3, pages: 1 },
        });
        expect(collection.aggregate).toHaveBeenCalledWith([
            {
                $match: {
                    toimialakoodi: /^62/i,
                    positions: { $elemMatch: { kaupunki: /^Helsinki/i } },
                },
            },
            { $group: { _id: null, n: { $sum: 1 } } },
        ]);
        expect(collection.find).toHaveBeenCalledWith(
            {
                toimialakoodi: /^62/i,
                positions: { $elemMatch: { kaupunki: /^Helsinki/i } },
            },
            expect.objectContaining({ projection: expect.any(Object) }),
        );
        expect(findCursor.skip).toHaveBeenCalledWith(20);
        expect(findCursor.limit).toHaveBeenCalledWith(20);
    });

    it("rejects an empty search query", async () => {
        const response = await request(app).get("/api/yritys");

        expect(response.status).toBe(400);
        expect(response.headers["content-type"]).toMatch(/application\/problem\+json/);
        expect(response.body).toMatchObject({
            title: "Invalid query schema",
            detail: "Empty query",
        });
        expect(collection.find).not.toHaveBeenCalled();
    });

    it("rejects unsupported query parameters", async () => {
        const response = await request(app)
            .get("/api/yritys")
            .query({ unsupported: "value" });

        expect(response.status).toBe(400);
        expect(response.body).toMatchObject({
            title: "Invalid query schema",
            detail: "All parameters are invalid",
        });
        expect(response.body["invalid-params"]).toContainEqual({
            name: "unsupported",
            reason: "not supported",
        });
        expect(collection.find).not.toHaveBeenCalled();
    });

    it("rejects unsafe regular-expression characters in search values", async () => {
        const response = await request(app)
            .get("/api/yritys")
            .query({ kaupunki: "Hel|sinki" });

        expect(response.status).toBe(422);
        expect(response.body).toMatchObject({
            title: "Invalid values",
            detail: "Could not process input",
        });
        expect(response.body["invalid-params"]).toContainEqual({
            name: "kaupunki",
            reason: "Has REG_EX characters",
        });
        expect(collection.find).not.toHaveBeenCalled();
    });
});

describe("company geo API integration", () => {
    it("queries nearby companies and wraps results in data", async () => {
        const company = { y_tunnus: "1234567-8" };
        findCursor.toArray.mockResolvedValue([company]);

        const response = await request(app)
            .get("/api/yritys/geo")
            .query({ location: "24.9384,60.1699", radius: "2.5" });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ data: [company] });
        expect(collection.find).toHaveBeenCalledWith(
            {
                "positions.geometry": {
                    $near: {
                        $geometry: {
                            type: "Point",
                            coordinates: [24.9384, 60.1699],
                        },
                        $maxDistance: 2500,
                    },
                },
            },
            expect.objectContaining({ projection: expect.any(Object) }),
        );
    });

    it("returns a validation error for an invalid geo radius", async () => {
        const response = await request(app)
            .get("/api/yritys/geo")
            .query({ location: "24.9384,60.1699", radius: "0" });

        expect(response.status).toBe(422);
        expect(response.headers["content-type"]).toMatch(/application\/problem\+json/);
        expect(response.body).toMatchObject({
            title: "Invalid values",
            detail: "Invalid radius",
        });
        expect(collection.find).not.toHaveBeenCalled();
    });
});
