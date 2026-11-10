import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { isInt, sanitizeReqEx } = require("../validation/string.js");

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