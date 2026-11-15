import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { Company } = require("../datatypes/yritys_rek.js");

describe("company position geometry", () => {
    it("does not create empty Point geometry for positions without coordinates", () => {
        const company = new Company({ positions: [{}] });

        expect(company.positions[0].geometry).toBeUndefined();
    });
});
