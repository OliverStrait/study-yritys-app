#!/usr/bin/env node
/**
 * Download data from buplic interface as bulk zip-archive and transform that datatype into internal 
 * datatype used  in Project.
 * Upsert missing data
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createRequire } = require("node:module");
const { Readable } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const { pathToFileURL } = require("node:url");

const requireBackend = createRequire(path.join(__dirname, "..", "package.json"));
const { MongoClient } = requireBackend("mongodb");
const unzipper = requireBackend("unzipper");

// Mongoose Schema
const { Company } = requireBackend("./datatypes/yritys_rek.js");

const DATA_URL = "https://avoindata.prh.fi/opendata-ytj-api/v3/all_companies";
const BATCH_SIZE = 1000;
const PROGRESS_INTERVAL = 10000;
const VALID_STATUSES = new Set(["1", "2", "3", "4"]);
const VALID_COMPANY_FORMS = new Set([
    "Osakeyhtiö",
    "Ry",
    "Keskusyhtiö",
    "Sosiaaliyhtiö",
    "Yritys",
    "Muu"
]);

/**
 * Parsess CLI argument commands
 * @param {*} args 
 * @returns 
 */
function parseArgs(args) {
    const options = {
        mongoURI: "mongodb://localhost:27017",
        db_name: "yritysrekisteri_p",
        collection: "tekninen_copy_v2",
        archive: null
    };
    const cli_keys = ["mongoURI", "db_name", "collection", "archive"];

    for (let i = 0; i < args.length; i += 1) {
        const [key, inlineValue] = args[i].replace(/^--/, "").split(/=(.*)/s, 2);
        if (key === "help") {
            options.help = true;
            continue;
        }
        if (!cli_keys.includes(key)) {
            throw new Error(`Unknown option: --${key}`);
        }
        const value = inlineValue === undefined ? args[++i] : inlineValue;
        if (!value || value.startsWith("--")) {
            throw new Error(`Option --${key} requires a value`);
        }
        options[key] = value;
    }

    return options;
}

/** Parses Date formats into correct format*/
function parseDate(value) {
    if (typeof value !== "string" || value.trim() === "") return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

/** Find finnish description from original data. */
function descriptionInFinnish(record) {
    if (!Array.isArray(record?.descriptions)) return "";
    const finnish = record.descriptions.find(item => String(item.languageCode) === "1");
    return finnish?.description || record.descriptions[0]?.description || "";
}

/** Main function to map CompanyData between two formats. */
function mapCompany(company) {
    const businessId = company?.businessId?.value;
    const registrationDate = parseDate(company?.registrationDate);
    const status = String(company?.status ?? "");
    const industryCode = String(company?.mainBusinessLine?.type ?? "");

    if (!/^\d{7}-\d$/.test(businessId || "") ||
        !registrationDate ||
        !VALID_STATUSES.has(status) ||
        !/^\d{5}$/.test(industryCode)) {
        return null;
    }

    const activeNames = (company.names || []).filter(name => name?.name && !name.endDate);
    const name = activeNames.find(item => String(item.type) === "1") || activeNames[0];
    const industry = descriptionInFinnish(company.mainBusinessLine).trim();
    if (!name || !industry) return null;

    const activeForms = (company.companyForms || []).filter(form => !form?.endDate);
    const rawForm = descriptionInFinnish(activeForms[0]);
    const companyForm = VALID_COMPANY_FORMS.has(rawForm) ? rawForm : "Muu";

    const website = typeof company.website?.url === "string"
        ? company.website.url.trim() || null
        : null;
    const sourceModified = parseDate(company.lastModified) || new Date();
    const position = mapAddress(company.addresses);

    return {
        website,
        status,
        registrationDate,
        lastModified: sourceModified,
        y_tunnus: businessId,
        nimi: name.name.trim().slice(0, 255),
        toimiala: industry.slice(0, 255),
        toimialakoodi: industryCode,
        rekisteroity: registrationDate,
        muokattu: sourceModified,
        yhtiomuoto: companyForm,
        positions: position ? [position] : []
    };
}

/**
 * Map Address data-type into internal type.
 * @param {Object} addresses 
 * @returns 
 */
function mapAddress(addresses) {
    if (!Array.isArray(addresses)) return null;
    const candidates = [...addresses].sort((a, b) => Number(b?.type === 2) - Number(a?.type === 2));

    for (const address of candidates) {
        const postCode = String(address?.postCode || "");
        const activeOffices = (address?.postOffices || []).filter(office => office?.active !== false);
        const office = activeOffices.find(item => String(item.languageCode) === "1") || activeOffices[0];
        const city = office?.city?.trim();
        const street = [
            address?.street,
            address?.buildingNumber,
            address?.entrance,
            address?.apartmentNumber,
            address?.apartmentIdSuffix
        ].filter(value => typeof value === "string" && value.trim()).join(" ").trim();
        const addressLine = street || address?.freeAddressLine?.trim() || address?.postOfficeBox?.trim();

        if (/^\d{5}$/.test(postCode) && city && addressLine) {
            return {
                kaupunki: city.slice(0, 50),
                osoite: addressLine.slice(0, 255),
                postinumero: postCode
            };
        }
    }
    return null;
}

/** Download new archive from public API. */
async function downloadArchive(directory) {
    const archivePath = path.join(directory, "all_companies.zip");
    console.log("Downloading company archive from PRH...");
    const response = await fetch(DATA_URL, { signal: AbortSignal.timeout(600000) });
    if (!response.ok) {
        throw new Error(`PRH download failed: HTTP ${response.status} ${response.statusText}`);
    }
    if (!response.body) throw new Error("PRH download returned an empty response");
    await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(archivePath));
    console.log("Download complete. Preparing company import...");
    return archivePath;
}

/**
 * Main hook to process new data into MongoDb Collection
 * @param {*} archivePath Path to downloaded archive
 * @param {*} collection MGDB Collection
 * @returns 
 */
async function importArchive(archivePath, collection) {
    const streamJsonPath = pathToFileURL(requireBackend.resolve("stream-json")).href;
    const streamArrayPath = pathToFileURL(
        requireBackend.resolve("stream-json/streamers/stream-array.js")
    ).href;
    const { parser } = await import(streamJsonPath);
    const { streamArray } = await import(streamArrayPath);

    let jsonFound = false;
    let processed = 0;
    let imported = 0;
    let skipped = 0;
    let operations = [];

    async function flush() {
        if (!operations.length) return;
        await collection.bulkWrite(operations, { ordered: false });
        imported += operations.length;
        operations = [];
    }

    console.log("Reading archive and importing companies...");
    const zipStream = fs.createReadStream(archivePath).pipe(unzipper.Parse({ forceStream: true }));
    for await (const entry of zipStream) {
        if (entry.type !== "File" || !entry.path.toLowerCase().endsWith(".json")) {
            entry.autodrain();
            continue;
        }
        if (jsonFound) throw new Error("Archive contains more than one JSON file");
        jsonFound = true;

        const records = entry.pipe(parser.asStream()).pipe(streamArray.asStream());
        for await (const { value } of records) {
            processed += 1;
            const mapped = mapCompany(value);
            if (!mapped) {
                skipped += 1;
                if (processed % PROGRESS_INTERVAL === 0) {
                    console.log(`Processed ${processed.toLocaleString()} records (${imported.toLocaleString()} upserted, ${skipped.toLocaleString()} skipped)...`);
                }
                continue;
            }
            operations.push({
                updateOne: {
                    filter: { y_tunnus: mapped.y_tunnus },
                    update: {
                        $set: mapped,
                        $setOnInsert: { created: new Date() },
                        $currentDate: { edited: true }
                    },
                    upsert: true
                }
            });
            if (operations.length >= BATCH_SIZE) await flush();
            if (processed % PROGRESS_INTERVAL === 0) {
                console.log(`Processed ${processed.toLocaleString()} records (${imported.toLocaleString()} upserted, ${skipped.toLocaleString()} skipped)...`);
            }
        }
    }

    if (!jsonFound) throw new Error("Archive does not contain a JSON file");
    await flush();
    if (imported === 0 && skipped > 0) {
        throw new Error("No company records matched companySchema; check the PRH data mapping");
    }
    return { imported, skipped };
}

function printHelp() {
    console.log(`Usage: node backend/scripts/import-prh-companies.js [options]

Options:
  --mongoURI <uri>       MongoDB URI (default: mongodb://localhost:27017)
  --db_name <name>       Database name (default: yritysrekisteri_p)
  --collection <name>    Collection name (default: tekninen_copy_v2)
  --archive <path>       Use a local ZIP instead of downloading from PRH
  --help                 Show this help`);
}

/**
 * Main program hook-
 * @returns 
 */
async function main() {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
        printHelp();
        return;
    }
    if (!Company.schema) throw new Error("Company schema could not be loaded");

    const tempDirectory = options.archive ? null : await fs.promises.mkdtemp(path.join(os.tmpdir(), "prh-companies-"));
    let client;
    try {
        if (options.archive) console.log(`Using local archive: ${path.resolve(options.archive)}`);
        const archivePath = options.archive
            ? path.resolve(options.archive)
            : await downloadArchive(tempDirectory);
        await fs.promises.access(archivePath, fs.constants.R_OK);

        client = new MongoClient(options.mongoURI);
        await client.connect();
        console.log(`Connected to MongoDB. Target: ${options.db_name}.${options.collection}`);
        const collection = client.db(options.db_name).collection(options.collection);
        const result = await importArchive(archivePath, collection);
        console.log(`Import complete: ${result.imported} companies upserted; ${result.skipped} records skipped.`);
    } finally {
        if (client) await client.close();
        if (tempDirectory) await fs.promises.rm(tempDirectory, { recursive: true, force: true });
    }
}

module.exports = { mapCompany, mapAddress, parseArgs };

if (require.main === module) {
    // Only CLI execution allowed
    main().catch(error => {
        console.error("Company import failed:", error.message);
        process.exitCode = 1;
    });
}
