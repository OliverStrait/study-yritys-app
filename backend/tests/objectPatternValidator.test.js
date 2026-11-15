import { afterEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { Validator, ExpressValidation } = require("../validation/objectPatternValidator.js");
const { InvalidValues } = require("../error.js");

function makeValidator(schema, pattern = {}) {
    return new Validator(schema, pattern, "search", InvalidValues);
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe("Validator", () => {
    it("cleans unsupported and empty properties while retaining supported values", () => {
        const validator = makeValidator({ name: () => "", city: () => "" });

        expect(validator.clean_object({
            name: "Helsinki",
            city: "",
            unsupported: "value",
        })).toEqual([
            true,
            { name: "Helsinki" },
            [{ name: "unsupported", reason: "not supported" }],
        ]);
    });

    it("reports no valid values when all properties are empty or unsupported", () => {
        const validator = makeValidator({ name: () => "" });

        expect(validator.clean_object({ name: "", extra: "value" })).toEqual([
            false,
            {},
            [{ name: "extra", reason: "not supported" }],
        ]);
    });

    it("applies the shared _ALL_ sanitizer without changing the caller's pattern", () => {
        const sharedPattern = {
            _ALL_: [[value => [true, value.trim()], () => true]],
            name: [],
        };
        const validator = makeValidator({ name: () => "" }, sharedPattern);

        expect(validator.ValueSaniation({ name: " Helsinki " })).toEqual({ name: "Helsinki" });
        expect(sharedPattern).toHaveProperty("_ALL_");
        expect(sharedPattern.name).toEqual([]);
    });

    it("throws the sanitizer error with details for rejected values", () => {
        const validator = makeValidator(
            { name: () => "" },
            {
                name: [[
                    () => [false, "cleaned", "invalid characters"],
                    (_cleaned, _details, ErrorType) => {
                        throw new ErrorType("Could not process input");
                    },
                ]],
            },
        );
        vi.spyOn(console, "log").mockImplementation(() => {});

        let thrown;
        try {
            validator.ValueSaniation({ name: "bad!" });
        } catch (error) {
            thrown = error;
        }
        expect(thrown).toBeInstanceOf(InvalidValues);
        expect(thrown.get_data()).toEqual({
            "invalid-params": [{ name: "name", reason: "invalid characters" }],
        });
    });
});

describe("ExpressValidation", () => {
    it("rejects values that are not Validator instances", () => {
        expect(() => new ExpressValidation({ clean_object: vi.fn() })).toThrow(
            "Validator need to be a Validator type object",
        );
    });

    it("cleans the query and continues when it contains a supported value", () => {
        const middleware = new ExpressValidation(
            makeValidator({ name: () => "" }),
        ).schemaValidation();
        const req = { query: { name: "Helsinki", extra: "ignored" } };
        const next = vi.fn();

        expect(middleware(req, {}, next)).toBeUndefined();
        expect(req.valid_query).toEqual({ name: "Helsinki" });
        expect(next).toHaveBeenCalledOnce();
    });

    it("rejects unsupported query parameters with an InvalidSchema error", () => {
        const middleware = new ExpressValidation(
            makeValidator({ name: () => "" }),
        ).schemaValidation();
        const next = vi.fn();

        expect(() => middleware({ query: { extra: "value" } }, {}, next)).toThrow(
            expect.objectContaining({
                message: "All parameters are invalid",
                status: 400,
            }),
        );
        expect(next).not.toHaveBeenCalled();
    });

    it("allows an empty query when configured to do so", () => {
        const middleware = new ExpressValidation(
            makeValidator({ name: () => "" }),
        ).schemaValidation(true);
        const req = { query: {} };
        const next = vi.fn();

        middleware(req, {}, next);

        expect(req.valid_query).toEqual({});
        expect(next).toHaveBeenCalledOnce();
    });

    it("sanitizes valid_query and forwards sanitation errors to next", () => {
        const sanitizedMiddleware = new ExpressValidation(
            makeValidator(
                { name: () => "" },
                { name: [[value => [true, value.trim()], () => true]] },
            ),
        ).QueryValues();
        const req = { valid_query: { name: " Helsinki " } };
        const next = vi.fn();

        sanitizedMiddleware(req, {}, next);

        expect(req.valid_query).toEqual({ name: "Helsinki" });
        expect(next).toHaveBeenCalledOnce();

        const failure = new InvalidValues("Invalid value");
        const failingValidator = makeValidator({});
        vi.spyOn(failingValidator, "ValueSaniation").mockImplementation(() => {
            throw failure;
        });
        const failingMiddleware = new ExpressValidation(failingValidator).QueryValues();
        const errorNext = vi.fn();

        failingMiddleware({ valid_query: {} }, {}, errorNext);

        expect(errorNext).toHaveBeenCalledWith(failure);
    });
});
