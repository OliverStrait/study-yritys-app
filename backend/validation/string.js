
const RM_REG_EX_CODE = /[+\-\*\?\^\{\}\[\]\|\(\)\$\.\\]/g

const IS_DECIMAL = /^[1-9][0-9]*/
const IS_INT = /^[1-9]\d*$/
const SAN_INT_STR = /^[0]|[^0-9]*/g


/** Remove Reqular Expression executional patterns from string
 * 
 * @param {*} value 
 * @returns 
 */
function sanitizeReqEx(value) {
    let new_value = value.replace(RM_REG_EX_CODE, "")
    if (new_value.length == value.length)
        return [true, new_value]
    else
        return [false, new_value, "Has REG_EX characters"]
}

function isInt(value) {
    if (value.match(IS_INT)) {
        return [true, value]
    }
    else return [false, value.replace(SAN_INT_STR, ""), "Not an integer"]
}
function inAnyString(data) {
    return new RegExp(`.* ${data}.*`, "i")
}
function startsWith(data) {
    return new RegExp(`^${data}`, "i")
}
/**
 * Build a validator func that checks if value is in array
 * @param {[string]} str_array 
 * @returns (d)=>bool
 */
function inStringArray(str_array) {
    return (d) => { return str_array.includes(d) }
}
/** Build a validator that checks value over regEx pattern
 * @returns (d)=>bool
 */
function regExValidator(REG_EX) {
    return v => v && v.match(REG_EX)

}
module.exports = { regExValidator, inStringArray, sanitizeReqEx, isInt, inAnyString, startsWith }