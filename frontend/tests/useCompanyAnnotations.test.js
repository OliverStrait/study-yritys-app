import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import useCompanyAnnotations from '../src/api/useCompanyAnnotations.js'

const storage = vi.hoisted(() => ({
    databaseRead: vi.fn(),
    databaseWrite: vi.fn(),
    fileRead: vi.fn(),
    fileWrite: vi.fn(),
}))

vi.mock('web-interfaces/storage/db', () => ({
    LocalDb: class {
        read() {
            return storage.databaseRead()
        }

        write(value) {
            return storage.databaseWrite(value)
        }
    },
}))

vi.mock('web-interfaces/storage/file', () => ({
    FileStorage: class {
        read() {
            return storage.fileRead()
        }

        write(value) {
            return storage.fileWrite(value)
        }
    },
}))

describe('useCompanyAnnotations', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        storage.databaseRead.mockResolvedValue({})
        storage.databaseWrite.mockResolvedValue(undefined)
        storage.fileRead.mockResolvedValue('{}')
        storage.fileWrite.mockResolvedValue('company-notes.json')
        window.localStorage.clear()
    })

    async function renderReadyHook(onError = vi.fn()) {
        const hook = renderHook(() => useCompanyAnnotations(onError))
        await waitFor(() => expect(hook.result.current.storageReady).toBe(true))
        return { ...hook, onError }
    }

    it('loads annotations and persists merged company changes', async () => {
        storage.databaseRead.mockResolvedValue({
            '123': { notes: 'Existing note', handled: false },
        })
        const { result } = await renderReadyHook()

        expect(result.current.annotations).toEqual({
            '123': { notes: 'Existing note', handled: false },
        })

        await act(async () => {
            await result.current.saveCompany('123', { lead: true })
        })

        expect(storage.databaseWrite).toHaveBeenCalledWith({
            '123': { notes: 'Existing note', handled: false, lead: true },
        })
        expect(result.current.annotations['123']).toEqual({
            notes: 'Existing note',
            handled: false,
            lead: true,
        })
    })

    it('persists raw API records and rejects companies without an identifier', async () => {
        const { result, onError } = await renderReadyHook()
        let saved
        let rejected

        await act(async () => {
            saved = await result.current.saveRawCompanies([
                { y_tunnus: '123', name: 'Example Oy' },
            ])
            rejected = await result.current.saveRawCompanies([{ name: 'Missing ID' }])
        })

        expect(saved).toBe(true)
        expect(storage.databaseWrite).toHaveBeenCalledWith({
            '123': { raw: { y_tunnus: '123', name: 'Example Oy' } },
        })
        expect(rejected).toBe(false)
        expect(result.current.storageError).toContain('puuttuu tunniste')
        expect(result.current.annotations['123'].raw.name).toBe('Example Oy')
        expect(onError).toHaveBeenCalledWith(result.current.storageError)
    })

    it('reports invalid stored annotation data without marking storage ready', async () => {
        storage.databaseRead.mockResolvedValue({
            '123': { handled: 'yes' },
        })
        const errorHandler = vi.fn()
        const hook = renderHook(() => useCompanyAnnotations(errorHandler))
        await waitFor(() => expect(errorHandler).toHaveBeenCalled())

        expect(hook.result.current.storageReady).toBe(false)
        expect(hook.result.current.storageError).toContain('tietosisältö ei ole kelvollinen')
        expect(errorHandler).toHaveBeenCalledWith(hook.result.current.storageError)
    })

    it('reports database write failures and preserves the previous annotation', async () => {
        const onError = vi.fn()
        const { result } = await renderReadyHook(onError)
        storage.databaseWrite.mockRejectedValue(new Error('quota exceeded'))

        await act(async () => {
            await expect(result.current.saveCompany('123', { notes: 'New note' }))
                .rejects.toThrow('quota exceeded')
        })

        expect(result.current.annotations).toEqual({})
        expect(result.current.storageError).toContain('quota exceeded')
        expect(onError).toHaveBeenCalledWith(result.current.storageError)
    })

    it('imports valid file data and rejects malformed annotation data', async () => {
        const { result, onError } = await renderReadyHook()
        storage.fileRead.mockResolvedValue(JSON.stringify({ '123': { notes: 'Imported' } }))

        await act(async () => {
            await result.current.loadFromFile()
        })

        expect(storage.databaseWrite).toHaveBeenCalledWith({ '123': { notes: 'Imported' } })
        expect(result.current.annotations).toEqual({ '123': { notes: 'Imported' } })

        storage.fileRead.mockResolvedValue(JSON.stringify({ '123': { notes: 12 } }))
        await act(async () => {
            await expect(result.current.loadFromFile()).rejects.toThrow('muoto ei ole kelvollinen')
        })

        expect(onError).toHaveBeenCalledWith(expect.stringContaining('muoto ei ole kelvollinen'))
    })
})
