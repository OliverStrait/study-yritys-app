/**
 * System to describe known http errors in manner of instances of HttpErrInfo.
 */

class HttpErrInfo extends Error {

    /** HTTP Status code (int) */
    status = 400
    title = ""
    /**@type {object} */
    #data

    constructor(message, options) {
        super(message, options)
        /**@type{object} */
        this.#data = {}
    }

    add_data(obj) {
        Object.assign(this.#data, obj)
        return this
    }

    add_invalid_fields(list) {
        if (!Array.isArray(this.#data["invalid-params"])) {
            this.#data["invalid-params"] = []
        }
        this.#data["invalid-params"] = this.#data["invalid-params"].concat(list)
        return this
    }

    get_data() {
        return this.#data
    }
}

class InvalidSchema extends HttpErrInfo {
    status = 400
    title = "Invalid query schema"
}
class InvalidValues extends HttpErrInfo {
    status = 422
    title = "Invalid values"
}

/** Error-handling endware that process known errors and unknown 
 * 
 * @param {boolean} show_details flag if technical details are send to application
 * @returns 
 */
function ErrorEndware(show_details = false) {
    return function ErrorHandler(err, req, res, next) {
        res.set("Content-Type", "application/problem+json")
        if (err instanceof HttpErrInfo) {
            let error_data = { title: err.title, detail: err.message }
            Object.assign(error_data, err.get_data())
            res.status(err.status).json(error_data)
            res.end()
        }
        else if (err != undefined && show_details == false) {
            console.log(err)
            let error_data = { title: "Unexpected internal error", detail: err.message, cause: err.cause?.message }
            res.status(500).json(error_data)
        }
        else next(err)
    }
}
module.exports = { HttpErrInfo, InvalidSchema, InvalidValues, ErrorEndware }