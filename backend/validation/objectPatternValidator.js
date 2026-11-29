const err = require("../error")
const obj_tool = require("../obj_tools")

/**
 * Validator engine that goes through validations schemas on data when
 */
class Validator {

    constructor(schema, validation_pattern, name, ValidationError) {
        this.schema = schema;
        this.validation = this.#const_validation_schema(validation_pattern);
        this.name = name;
        this.errorClass = ValidationError.prototype.isPrototypeOf(err.HttpErrInfo.prototype) ? ValidationError : err.HttpErrInfo
    }
    #const_validation_schema(validation_pattern) {
        const schema = { ...validation_pattern }
        /**Insert for all rule into all values */
        if ("_ALL_" in schema) {
            const FOR_ALL = schema["_ALL_"]
            obj_tool.PopProperty(schema, "_ALL_")

            for (let [entr, value] of Object.entries(schema)) {
                schema[entr] = [].concat(FOR_ALL, value)
            }
        }
        return schema
    }

    /** clean an object against the schema. 
     * This validates pattern, not the content.
     * Return valid: true, if data has no errors.
     * Return valid_obj, invalid fields is removed
     * Invalid_values
     * @param {Object} object
    * @returns [valid:bool, valid_obj, list[{p:name, v:data}]]
    */
    clean_object(target) {
        var valid_obj = {}
        var invalid_values = []
        var valid = false
        for (let [name, data] of Object.entries(target))

            if (name in this.schema) {
                if (data.length != 0) {
                    valid = true
                    valid_obj[name] = data
                }
                else continue
            }
            else { invalid_values.push({ name: name, reason: "not supported" }) }

        return [valid, valid_obj, invalid_values]
    }


    /** Sanitaze object-property values regarding rules stated in schema-object
     * 
     * @param {object} schema_pattern 
     * @param {string} name 
     * @returns 
     */
    ValueSaniation(obj) {
        const ErrorType = err.InvalidValues
        const schema = this.validation
        var req = {}
        var invalid_details = []
        for (const [param, value] of Object.entries(obj)) {

            for (let [func, errFunc] of schema[param]) {

                let [valid, sanitazed, err_reason] = func(value)
                if (!valid) {
                    invalid_details.push({ name: param, reason: err_reason })
                    try {
                        let valid = errFunc(sanitazed, invalid_details, ErrorType)
                        if (!valid) {
                            let error = new ErrorType("Could not process input")
                            throw error
                        }
                    }
                    catch (e) {
                        console.log(e)
                        if (e instanceof err.HttpErrInfo) {
                            e.add_invalid_fields(invalid_details)
                        }
                        throw e
                    }
                }
                req[param] = sanitazed
            }
        }
        return req

    }
}

class ExpressValidation {

    /**
     * 
     * @param {Validator} validator 
     */
    constructor(validator) {
        if (!(validator instanceof Validator)) {
            throw new Error("Validator need to be a Validator type object")
        }
        this.validator = validator
    }

    /** Express middleware for validating Request Query schema and removing unvanted fields.
     * Adds `req.valid_query` in success
     * @param {object} schema Object that include valid schema as parameters
     * @param {string} name Name of schema for errors
     * @returns function
     */
    schemaValidation(allowEmpty = false, allowCleaned = false) {
        const ErrorType = err.InvalidSchema
        return (req, res, next) => {
            var [valid, validQuery, invalid] = this.validator.clean_object(req.query)

            if (!valid && allowEmpty && invalid.length == 0) {
                req.valid_query = validQuery
                return next()
            }
            var cleaned_allowed = valid | (allowCleaned && validQuery.length > 0);
            if (!valid && !allowEmpty) {
                let msg = (!valid && invalid.length == 0) ? "Empty query" : `All parameters are invalid`
                throw new ErrorType(msg).add_data({ "invalid-params": invalid })
            }
            if (cleaned_allowed) {
                req.valid_query = validQuery
                return next()
            }
            throw new ErrorType("Empty query").add_data({ "invalid-params": invalid })

        }
    }
    /**Query object value sanitizer middleware. Works after `QuerySchema`-middleware
     * 
     * @param {Object} schema with structure `{Param_name: [[sanitizer, err_handler]],
     * @param {String} name 
     * @returns `function(req,res,next)`
     */
    QueryValues() {

        return (req, res, next) => {
            try {
                req.valid_query = this.validator.ValueSaniation(req.valid_query)
                next()
            }
            catch (e) {
                next(e)
            }
        }
    }
}

module.exports = { Validator, ExpressValidation }