import { afterEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { HttpErrInfo, InvalidSchema, InvalidValues, ErrorEndware } = require("../error.js");

function makeResponse() {
    return {
        headers: {},
        set(name, value) {
            this.headers[name] = value;
            return this;
        },
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
        end() {
            this.ended = true;
            return this;
        },
    };
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe("HttpErrInfo", () => {
    it("stores its message and accumulates data", () => {
        const error = new HttpErrInfo("Invalid request");

        expect(error).toBeInstanceOf(Error);
        expect(error.message).toBe("Invalid request");
        expect(error.status).toBe(400);
        expect(error.title).toBe("");
        expect(error.get_data()).toEqual({});
        expect(error.add_data({ field: "name" })).toBe(error);
        error.add_data({ reason: "required" });
        expect(error.get_data()).toEqual({ field: "name", reason: "required" });
    });

    it("appends invalid fields across calls", () => {
        const error = new HttpErrInfo("Invalid request");

        expect(error.add_invalid_fields(["name"])).toBe(error);
        error.add_invalid_fields(["address", "postalCode"]);

        expect(error.get_data()).toEqual({ "invalid-params": ["name", "address", "postalCode"] });
    });

    it.each([
        [InvalidSchema, 400, "Invalid query schema"],
        [InvalidValues, 422, "Invalid values"],
    ])("sets status and title for %s", (ErrorType, status, title) => {
        const error = new ErrorType("Invalid input");

        expect(error).toBeInstanceOf(HttpErrInfo);
        expect(error.status).toBe(status);
        expect(error.title).toBe(title);
    });
});

describe("ErrorEndware", () => {
    it("returns known errors as problem details", () => {
        const error = new InvalidSchema("Unknown query field")
            .add_invalid_fields(["unknown"]);
        const response = makeResponse();
        const next = vi.fn();

        ErrorEndware()(error, {}, response, next);

        expect(response.headers["Content-Type"]).toBe("application/problem+json");
        expect(response.statusCode).toBe(400);
        expect(response.body).toEqual({
            title: "Invalid query schema",
            detail: "Unknown query field",
            "invalid-params": ["unknown"],
        });
        expect(response.ended).toBe(true);
        expect(next).not.toHaveBeenCalled();
    });

    it("returns a 500 without a stack trace when details are disabled", () => {
        const error = new Error("Internal failure");
        const response = makeResponse();
        const next = vi.fn();
        vi.spyOn(console, "log").mockImplementation(() => {});

        ErrorEndware(false)(error, {}, response, next);

        expect(response.statusCode).toBe(500);
        expect(response.body.title).toBe("Unexpected internal error");
        expect(response.body).not.toHaveProperty("stack");
        expect(JSON.stringify(response.body)).not.toContain(error.stack);
        expect(next).not.toHaveBeenCalled();
    });

    it("forwards unexpected errors when details are enabled", () => {
        const error = new Error("Internal failure");
        const response = makeResponse();
        const next = vi.fn();

        ErrorEndware(true)(error, {}, response, next);

        expect(next).toHaveBeenCalledWith(error);
        expect(response.statusCode).toBeUndefined();
    });

    it("forwards undefined errors to next", () => {
        const response = makeResponse();
        const next = vi.fn();

        ErrorEndware(false)(undefined, {}, response, next);

        expect(next).toHaveBeenCalledWith(undefined);
        expect(response.statusCode).toBeUndefined();
    });
});