
const USERAGENT_HDR = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 slowpoke',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    'Accept-Encoding': 'gzip, deflate',
    'Connection': 'keep-alive',
}

/**
 * Slowpoke is rate-limiter callback handler
 */
class SlowPoke {
    USERAGENT = USERAGENT_HDR;
    sequence_start = [0, 8, 7, 0, 0, 5, 3, 1, 2, 5, 3, 10, 0, 0, 1, 3, 1, 12]
    long_pause = [5231, 4331, 5000, 3444, 5000, 5000, 7000]
    short_pause = [1500, 1311, 1030, 1120, 1388, 2033, 2058, 1611, 2400, 1399, 1098, 1123]



    constructor(min_delay = 1000, max_delay = 2060) {
        this.query_pause = 0
        this.min_delay = min_delay
        this.max_delay = max_delay
        this.#construct_delay_arrays(min_delay, max_delay)
        this.#new_timeout_sequense()
        this._lock = false
        this.fetch_quoe = []
    }

    /**push callback functions to quoe */
    push(func, resolver) {
        this.fetch_quoe.push({ func, resolver })
    }
    /**Start the rate-limited callback quoe */
    start() {
        if (this._lock === false) { return this.#fetch() }
        else console.log("fetch not starting. lock: ", this.query_lock)
    }

    /**Main fetch function to handle the quoue */
    async #fetch() {
        if (this.fetch_quoe.length) {
            this._lock = true
            const { func, resolver } = this.fetch_quoe.pop()
            resolver(await func())
        }
        if (this.fetch_quoe.length) {
            await this.#delay()
            return this.#fetch()
        }
        else {
            this._lock = false
        }
    }
    #construct_delay_arrays(min, max) {
        this.short_pause = randomArray(12, min, max)
        this.long_pause = [523.1, 433.1, 500, 344.4, 500.0, 500, 700].map((a) => Math.floor(min * a))
    }
    /**
     * Generate new this.timeouts sequence
     */
    #new_timeout_sequense() {
        const query_pause = getRandomElement(this.sequence_start)
        this.timeouts = Array.from({ length: 20 - query_pause }, () => getRandomElement(this.short_pause))
    }

    /**Run next delay  */
    async #delay() {
        if (!this.timeouts.length) { this.#new_timeout_sequense() }
        let time = this.timeouts.pop()
        await ms_delay(time)
    }

    static GET(url) {
        async function get_fetch() {

        }
        return get_fetch
    }
}

function getRandomElement(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}
function randomArray(n, min, max) {
    return Array.from({ length: n }, () => Math.floor(Math.random() * (max - min + 1)) + min)
}

/**millisecond delay Timeout */
function ms_delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
module.exports = { SlowPoke }