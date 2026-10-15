const axios = require('axios');

const MIN_TIMEOUT = 2.7
const MAX_TIMEOUT = 3.96
/**
 * Table of random timeouts to simulate human interaction
 */
const TIMEOUT_TABLE = Array.from({ length: 153 }, () => (1 + Math.random() * MAX_TIMEOUT) + Math.random())
var headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    'Accept-Encoding': 'gzip, deflate',
    'Connection': 'keep-alive',
}
var heade = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36"
var headers = {
    'User-Agent': "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36",
    //  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    //  'Accept-Encoding': 'gzip, deflate',
    //  'Connection': 'keep-alive',
}
function getRandomElement(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));


class SlowPoke {
    sequence_start = [0, 8, 7, 0, 0, 5, 3, 1, 2, 5, 3, 10, 0, 0, 1, 3, 1, 12]
    long_pause = [5231, 4331, 5000, 3444, 5000, 5000, 7000]
    short_pause = [1500, 1311, 1030, 1120, 1388, 2033, 2058, 1611, 2400, 1399, 1098, 1123]

    getRandomElement(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }
    randomArray(n, min, max) {
        return Array.from({ length: n }, () => Math.floor(Math.random() * (max - min + 1)) + min)
    }
    constructor(min_delay = 1000, max_delay = 2060) {
        this.query_pause = 0
        this.min_delay = min_delay
        this.max_delay = max_delay
        this.construct_arrays(min_delay, max_delay)
        this.new_pause_sequense()
        this._lock = false
        this.fetch_quoe = []
    }
    push(func, resolver) {
        this.fetch_quoe.push({ func, resolver })
    }
    start() {
        if (this._lock === false) { return this.__fetch() }
        else console.log("fetch not starting. lock: ", this.query_lock)
    }
    async __fetch() {
        if (this.fetch_quoe.length) {
            this._lock = true
            const { func, resolver } = this.fetch_quoe.pop()
            console.log(`i:[${this.fetch_quoe.length}]`)
            resolver(await func())
        }
        if (this.fetch_quoe.length) {
            await this.delay()
            return this.__fetch()
        }
        else {
            console.log("Query ended")
            this._lock = false
        }
    }
    construct_arrays(min, max) {
        this.short_pause = this.randomArray(12, min, max)
        this.long_pause = [523.1, 433.1, 500, 344.4, 500.0, 500, 700].map((a) => Math.floor(min * a))
    }
    new_pause_sequense() {
        const query_pause = this.getRandomElement(this.sequence_start)
        this.timeouts = Array.from({ length: 20 - query_pause }, () => this.getRandomElement(this.short_pause))
    }

    get_delay_time() {
        if (!this.timeouts.length) { this.new_pause_sequense() }
        return this.timeouts.pop()
    }
    async delay() {
        const f = ms => new Promise(resolve => setTimeout(resolve, ms));
        let time = this.get_delay_time()
        console.log("tO:", time)
        await f(time)
    }

    static GET(url) {
        async function get_fetch() {

        }
        return get_fetch
    }
}

module.exports = { SlowPoke }