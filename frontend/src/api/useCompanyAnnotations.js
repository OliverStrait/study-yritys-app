import { useEffect, useRef, useState } from 'react'
import { FileStorage } from 'web-interfaces/storage/file'
import { LocalDb } from 'web-interfaces/storage/db'

const COMPANY_DB = new LocalDb('prospecting-tool', 'company-notes')
// For export filename
const COMPANY_FILE = new FileStorage('prospecting-tool-file-settings', 'company-notes-file', {
    suggestedName: 'yritysmuistiinpanot.json',
    types: [{ description: 'JSON-tiedosto', accept: { 'application/json': ['.json'] } }],
})


/**
 * Gets a company's identifier from the supported API field names.
 * @param {object} company Company data returned by an API.
 * @returns {string|null} The normalized identifier, or null when absent.
 */
export function getCompanyId(company) {
    const id = company.y_tunnus ?? company.Y_tunnus ?? company._id
    return id == null ? null : String(id)
}

/**
 * Checks that stored annotation data matches the supported annotation shape.
 * @param {unknown} value Data read from local or file storage.
 * @returns {boolean} Whether the value can safely be used as annotations.
 */
function isValidAnnotations(value) {
    return value !== null
        && typeof value === 'object'
        && !Array.isArray(value)
        && Object.values(value).every(annotation =>
            annotation !== null
            && typeof annotation === 'object'
            && !Array.isArray(annotation)
            && (annotation.notes === undefined || typeof annotation.notes === 'string')
            && (annotation.handled === undefined || typeof annotation.handled === 'boolean')
            && (annotation.lead === undefined || typeof annotation.lead === 'boolean')
            && (annotation.raw === undefined
                || (annotation.raw !== null && typeof annotation.raw === 'object' && !Array.isArray(annotation.raw)))
        )
}

/**
 * Manages company annotations, including database persistence and file import/export.
 * @param {(message: string) => void} onError Reports storage and validation errors.
 */
function useCompanyAnnotations(onError) {
    const [annotations, setAnnotations] = useState({})
    const [storageError, setStorageError] = useState('')
    const [storageReady, setStorageReady] = useState(false)
    const [savingDatabase, setSavingDatabase] = useState(false)
    const [savingFile, setSavingFile] = useState(false)
    const [loadingFile, setLoadingFile] = useState(false)
    const [fileOperationStatus, setFileOperationStatus] = useState(null)
    const annotationsRef = useRef({})
    const saveQueue = useRef(Promise.resolve())
    const pendingSaves = useRef(0)
    const storageInitialization = useRef(null)

    if (!storageInitialization.current) {
        let resolveInitialization
        const promise = new Promise(resolve => { resolveInitialization = resolve })
        storageInitialization.current = { promise, resolve: resolveInitialization }
    }

    useEffect(() => {
        let isMounted = true

        /** Loads annotations from the database, migrating legacy viewed-company data when needed. */
        async function loadAnnotations() {
            try {
                let loaded = await COMPANY_DB.read()
                let migrateLegacyViewed = false
                if (loaded === undefined) {
                    const legacyViewed = window.localStorage.getItem('viewed-companies')
                    if (legacyViewed) {
                        const ids = JSON.parse(legacyViewed)
                        if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string')) {
                            throw new Error('Vanha katsottujen yritysten tietosisältö ei ole kelvollinen')
                        }
                        loaded = Object.fromEntries(ids.map(id => [id, {
                            handled: true,
                            lead: false,
                            notes: '',
                        }]))
                        migrateLegacyViewed = true
                    }
                }
                loaded = loaded ?? {}
                if (!isValidAnnotations(loaded)) {
                    throw new Error('Yritysmerkintöjen paikallinen tietosisältö ei ole kelvollinen')
                }
                if (migrateLegacyViewed) {
                    await COMPANY_DB.write(loaded)
                }
                if (isMounted) {
                    annotationsRef.current = loaded
                    setAnnotations(loaded)
                    setStorageReady(true)
                    storageInitialization.current.resolve(true)
                }
            } catch (error) {
                if (isMounted) {
                    const message = `Yritysmerkintöjen lataus selaimen tietokannasta epäonnistui: ${error.message}`
                    setStorageError(message)
                    onError(message)
                    storageInitialization.current.resolve(false)
                }
            }
        }

        loadAnnotations()
        return () => { isMounted = false }
    }, [onError])

    /** Serializes database writes so each update includes the previous successful update. */
    function enqueueDatabaseSave(update, errorPrefix) {
        pendingSaves.current += 1
        setSavingDatabase(true)
        const operation = saveQueue.current.then(async () => {
            const next = update(annotationsRef.current)
            try {
                await COMPANY_DB.write(next)
            } catch (error) {
                const message = `${errorPrefix}: ${error.message}`
                setStorageError(message)
                onError(message)
                throw error
            }

            annotationsRef.current = next
            setAnnotations(next)
            setStorageError('')
        }).finally(() => {
            pendingSaves.current -= 1
            if (pendingSaves.current === 0) {
                setSavingDatabase(false)
            }
        })
        saveQueue.current = operation.catch(() => { })
        return operation
    }

    /** Merges changes into one company's annotation and persists the result. */
    function saveCompany(id, changes) {
        if (!id) {
            const error = new Error('Yritykseltä puuttuu tallennukseen tarvittava tunniste')
            setStorageError(error.message)
            onError(error.message)
            return Promise.reject(error)
        }

        return enqueueDatabaseSave(current => ({
            ...current,
            [id]: { ...current[id], ...changes },
        }), 'Tallennus selaimen tietokantaan epäonnistui')
    }

    /** Persists raw API company records without replacing existing annotation fields. */
    async function saveRawCompanies(companies) {
        if (!Array.isArray(companies)) {
            const message = 'API-tuloksia ei voitu tallentaa: tulos ei ole lista'
            setStorageError(message)
            onError(message)
            return false
        }

        if (companies.length === 0) {
            return true
        }

        if (!await storageInitialization.current.promise) {
            return false
        }

        const companiesById = new Map()
        for (const company of companies) {
            const id = getCompanyId(company)
            if (!id) {
                const message = 'API-tulosta ei voitu tallentaa: yritykseltä puuttuu tunniste'
                setStorageError(message)
                onError(message)
                return false
            }
            companiesById.set(id, company)
        }

        try {
            await enqueueDatabaseSave(current => {
                const next = { ...current }
                for (const [id, raw] of companiesById) {
                    next[id] = { ...current[id], raw }
                }
                return next
            }, 'API-tulosten tallennus selaimen tietokantaan epäonnistui')
            return true
        } catch {
            return false
        }
    }

    /** Exports the current annotations as formatted JSON. */
    async function saveToFile() {
        if (!storageReady) {
            const error = new Error('Yritysmerkintöjen lataus ei ole vielä valmis')
            onError(error.message)
            throw error
        }
        if (pendingSaves.current > 0) {
            const error = new Error('Odota, että selaimen tietokantaan tallennus valmistuu')
            onError(error.message)
            throw error
        }

        setSavingFile(true)
        setFileOperationStatus({ type: 'status', message: 'Tallennetaan tiedostoon...' })
        try {
            const filename = await COMPANY_FILE.write(JSON.stringify(annotationsRef.current, null, 2))
            setFileOperationStatus({ type: 'status', message: `Tallennettu tiedostoon ${filename}` })
        } catch (error) {
            const cancelled = error.name === 'AbortError'
            const message = cancelled
                ? 'Tiedoston valinta peruutettiin.'
                : `Tiedostoon tallennus epäonnistui: ${error.message}`
            if (cancelled) {
                setFileOperationStatus({ type: 'status', message })
            } else {
                setFileOperationStatus(null)
                onError(message)
            }
            throw error
        } finally {
            setSavingFile(false)
        }
    }

    /** Imports and validates a JSON annotation file before replacing stored annotations. */
    async function loadFromFile() {
        if (!storageReady) {
            const error = new Error('Yritysmerkintöjen lataus ei ole vielä valmis')
            onError(error.message)
            throw error
        }
        if (pendingSaves.current > 0) {
            const error = new Error('Odota, että selaimen tietokantaan tallennus valmistuu')
            onError(error.message)
            throw error
        }

        setLoadingFile(true)
        setFileOperationStatus({ type: 'status', message: 'Luetaan tiedostoa...' })
        try {
            const text = await COMPANY_FILE.read()
            let loaded
            try {
                loaded = JSON.parse(text)
            } catch (error) {
                throw new Error(`Valitun tiedoston JSON-luku epäonnistui: ${error.message}`)
            }
            if (!isValidAnnotations(loaded)) {
                throw new Error('Valitun tiedoston yritysmerkintöjen muoto ei ole kelvollinen')
            }

            await COMPANY_DB.write(loaded)
            annotationsRef.current = loaded
            setAnnotations(loaded)
            setStorageError('')
            setFileOperationStatus({ type: 'status', message: 'Tiedosto ladattu selaimen tietokantaan' })
        } catch (error) {
            const cancelled = error.name === 'AbortError'
            const message = cancelled
                ? 'Tiedoston valinta peruutettiin.'
                : `Tiedostosta lataus epäonnistui: ${error.message}`
            if (cancelled) {
                setFileOperationStatus({ type: 'status', message })
            } else {
                setFileOperationStatus(null)
                onError(message)
            }
            throw error
        } finally {
            setLoadingFile(false)
        }
    }

    /** Updates a boolean company flag without requiring callers to handle the promise. */
    function toggleCompanyFlag(id, flag, value) {
        saveCompany(id, { [flag]: value }).catch(() => { })
    }

    return {
        annotations,
        storageError,
        storageReady,
        savingDatabase,
        savingFile,
        loadingFile,
        fileOperationStatus,
        saveCompany,
        saveRawCompanies,
        saveToFile,
        loadFromFile,
        toggleCompanyFlag,
    }
}

export default useCompanyAnnotations
