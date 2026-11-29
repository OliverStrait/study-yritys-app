import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { isInt, sanitizeReqEx, inStringArray, regExValidator } = require("../validation/string.js");

describe("sanitizeReqEx", () => {
    it("returns valid unchanged strings", () => {
        expect(sanitizeReqEx("safe text 123")).toEqual([true, "safe text 123"]);
    });

    it("removes regular-expression metacharacters and reports the change", () => {
        expect(sanitizeReqEx("a+b-c*d?e^f{g}h[i]j|k(l)m$n.o\\p")).toEqual([
            false,
            "abcdefghijklmnop",
            "Has REG_EX characters",
        ]);
    });
});

describe("String isInt validator", () => {
    it.each(["1", "42", "9000"])("accepts the positive integer %s", (value) => {
        expect(isInt(value)).toEqual([true, value]);
    });

    it.each([
        ["0", "", "Not an integer"],
        ["-5", "5", "Not an integer"],
        ["12.3", "123", "Not an integer"],
        ["abc", "", "Not an integer"],
    ])("rejects non int strings %s", (value, sanitized) => {
        expect(isInt(value)).toEqual([false, sanitized, "Not an integer"]);
    });
});

describe("inStringArray validator", () => {
    const TESTED_STRINGS = ["Helsinki", "Espoo", "Vantaa", "ABCDREA", "NEOGEM"]
    const validator = inStringArray(TESTED_STRINGS);

    it("accepts a value present in the array", () => {
        expect(validator(TESTED_STRINGS[1])).toBe(true);
        expect(validator(TESTED_STRINGS[TESTED_STRINGS.length - 1])).toBe(true);
        expect(validator(TESTED_STRINGS[0])).toBe(true);
    });

    it("rejects a value absent from the array", () => {
        expect(validator("Thurm34nasnmd")).toBe(false);
    });
});

describe("regExValidator", () => {
    const validator = regExValidator(/^\d{5}$/);

    it("accepts a string matching the regular expression", () => {
        expect(validator("00100")).toBeTruthy();
    });

    it("rejects a string that does not match", () => {
        expect(validator("Helsinki")).toBeFalsy();
    });

    it("rejects an empty value", () => {
        expect(validator("")).toBeFalsy();
    });
});