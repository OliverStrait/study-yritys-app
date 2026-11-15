const FALLBACK_ERROR = { save: "Could not update localStorage {name}", fetch: "Could not fetch {name}" }
/**
 * 
 */
class SetStorage {
    /**
     * 
     * @param {*} key keyslug for the storage
     * @param {*} name Readable name for the storage
     * @param {{save:string, fetch:string}} errors  error message, {name} 
     */
    constructor(key, name, errors = {}) {
        this.key = key;
        this.name = name
        this.error_msgs = { ...FALLBACK_ERROR, ...errors }
        this.get()
    }
    #build_error(msg) {
        return msg.replace("{name}", this.name)
    }
    /** Load and get data from storage
     * 
     * @returns {set:Set, error:string}
     */
    get() {
        try {
            const stored = window.localStorage.getItem(this.key)
            const data = stored ? JSON.parse(stored) : []
            if (!Array.isArray(data) || !data.every(id => typeof id === 'string')) {
                throw new Error('Invalid viewed data')
            }
            this.data = new Set(data)
            return { set: this.data, error: '' }
        } catch (e) {
            console.log(e)
            return {
                set: new Set(),
                error: this.#build_error(this.error_msgs.fetch),
            }
        }
    }

    /** If value is not in set, value added, otherwise removed
     * 
     * @param {string} data 
     * @returns {set:Set, error:string}
     */
    async flipset(data) {
        if (this.data.has(data)) {
            this.data.delete(data)
        } else {
            this.data.add(data)
        }
        try {
            window.localStorage.setItem(this.key, JSON.stringify([...this.data]));
            throw new Error("asad")
        }
        catch (e) {
            console.log(e)
            return { set: this.data, error: this.#build_error(this.error_msgs.save) }
        }
    }
}


export { SetStorage }