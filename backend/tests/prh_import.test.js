/** Validation test that Data importer can transform external format into internal format */

import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { mapCompany, parseArgs } = require("../scripts/import-prh-companies.js");

const validCompany = {
    businessId: { value: "0184194-4" },
    registrationDate: "1978-03-15",
    status: "2",
    lastModified: "2026-11-05 09:14:01",
    names: [{ name: "Company Oy", type: "1", endDate: null }],
    mainBusinessLine: {
        type: "68202",
        descriptions: [{ languageCode: "1", description: "Asuntojen hallinta" }]
    },
    companyForms: [{
        descriptions: [{ languageCode: "1", description: "Osakeyhtiö" }]
    }],
    website: { url: "example.fi" },
    addresses: [{
        type: 2,
        street: "Katu",
        buildingNumber: "1",
        postCode: "00100",
        postOffices: [{ languageCode: "1", city: "Helsinki", active: true }]
    }]
};

describe("PRH company importer", () => {
    it("maps PRH fields to the company schema and uses its Finnish descriptions", () => {
        expect(mapCompany(validCompany)).toMatchObject({
            y_tunnus: "0184194-4",
            nimi: "Company Oy",
            toimialakoodi: "68202",
            toimiala: "Asuntojen hallinta",
            yhtiomuoto: "Osakeyhtiö",
            positions: [{ kaupunki: "Helsinki", osoite: "Katu 1", postinumero: "00100" }]
        });
    });

    it("skips a record missing fields required by companySchema", () => {
        expect(mapCompany({ ...validCompany, status: "5" })).toBeNull();
    });

    it("accepts CLI overrides and rejects unknown options", () => {
        expect(parseArgs(["--db_name", "test-db", "--collection=copy"])).toMatchObject({
            db_name: "test-db",
            collection: "copy"
        });
        expect(() => parseArgs(["--bogus", "value"])).toThrow("Unknown option");
    });
});
