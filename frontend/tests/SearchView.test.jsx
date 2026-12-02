import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import axios from 'axios'
import SearchView from '../src/views/SearchView.jsx'

vi.mock('axios', () => ({
    default: {
        get: vi.fn(),
    },
}))

vi.mock('../src/components/LocationMap.jsx', () => ({
    default: () => <div data-testid="location-map" />,
}))

describe('SearchView', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('sends search failures to the app notification callback', async () => {
        const onError = vi.fn()
        const saveRawCompanies = vi.fn()
        axios.get.mockRejectedValue(new Error('Network unavailable'))

        render(
            <SearchView
                annotations={{}}
                storageReady
                loadingFile={false}
                saveRawCompanies={saveRawCompanies}
                onError={onError}
                onEdit={vi.fn()}
                onToggleHandled={vi.fn()}
                onToggleLead={vi.fn()}
            />,
        )

        fireEvent.click(screen.getByRole('button', { name: 'Etsi' }))

        await waitFor(() => expect(onError).toHaveBeenCalledWith('Network unavailable'))
        expect(saveRawCompanies).not.toHaveBeenCalled()
    })
})
