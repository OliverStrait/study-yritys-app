import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SearchForm from '../src/components/SearchForm.jsx'

afterEach(cleanup)

vi.mock('../src/components/LocationMap.jsx', () => ({
    default: ({ center, radius, results, onLocationChange }) => (
        <div
            data-testid="location-map"
            data-center={center ? `${center.lat},${center.lng}` : ''}
            data-radius={radius}
            data-results-count={results.length}
        >
            <button type="button" onClick={() => onLocationChange({ lat: 60.17, lng: 24.94 })}>
                Choose map point
            </button>
        </div>
    ),
}))

function renderSearchForm(overrides = {}) {
    const props = {
        formData: {
            kaupunki: 'Helsinki',
            osoite: 'Esimerkkikatu 1',
            nimi: 'Esimerkki Oy',
            y_tunnus: '1234567-8',
            toimiala: 'Ohjelmointi',
            toimialakoodi: '62100',
            yhtiomuoto: 'Osakeyhtiö',
            website: true,
        },
        updateInput: vi.fn(),
        toggleWebsite: vi.fn(),
        onSearch: vi.fn(),
        onReset: vi.fn(),
        loading: false,
        searched: false,
        result: [],
        location: null,
        onLocationChange: vi.fn(),
        radius: 2000,
        onRadiusChange: vi.fn(),
        ...overrides,
    }

    return { ...render(<SearchForm {...props} />), props }
}

describe('SearchForm', () => {
    it('renders controlled search fields and forwards field changes', () => {
        const { props } = renderSearchForm()

        expect(screen.getByLabelText('Kaupunki')).toHaveValue('Helsinki')
        expect(screen.getByLabelText('Y-tunnus')).toHaveValue('1234567-8')
        expect(screen.getByLabelText('Vain nettisivulliset')).toBeChecked()

        fireEvent.change(screen.getByLabelText('Kaupunki'), { target: { value: 'Turku' } })
        fireEvent.click(screen.getByLabelText('Vain nettisivulliset'))

        expect(props.updateInput).toHaveBeenCalledOnce()
        expect(props.updateInput.mock.calls[0][0].target.name).toBe('kaupunki')
        expect(props.toggleWebsite).toHaveBeenCalledOnce()
        expect(props.updateInput).not.toHaveBeenCalledWith(
            expect.objectContaining({ target: expect.objectContaining({ name: 'website' }) }),
        )
    })

    it('submits and resets through the supplied handlers', () => {
        const { props } = renderSearchForm()

        const searchButton = screen.getByRole('button', { name: 'Etsi' })
        searchButton.addEventListener('click', (event) => event.preventDefault(), { capture: true, once: true })
        fireEvent.click(searchButton)
        fireEvent.click(screen.getByRole('button', { name: 'Tyhjennä' }))

        expect(props.onSearch).toHaveBeenCalledOnce()
        expect(props.onReset).toHaveBeenCalledOnce()
    })

    it('disables radius selection without a location and allows map selection with one', () => {
        const { props, rerender } = renderSearchForm()
        const radiusInput = screen.getByLabelText('Säde')

        expect(radiusInput).toBeDisabled()
        expect(screen.queryByRole('button', { name: 'Poista keskipiste' })).not.toBeInTheDocument()

        rerender(
            <SearchForm
                {...props}
                location={{ lat: 60.17, lng: 24.94 }}
            />,
        )

        expect(screen.getByLabelText('Säde')).toBeEnabled()
        expect(screen.getByTestId('location-map')).toHaveAttribute('data-center', '60.17,24.94')

        fireEvent.change(screen.getByLabelText('Säde'), { target: { value: '2500' } })
        fireEvent.click(screen.getByRole('button', { name: 'Choose map point' }))
        fireEvent.click(screen.getByRole('button', { name: 'Poista keskipiste' }))

        expect(props.onRadiusChange).toHaveBeenCalledWith(2500)
        expect(props.onLocationChange).toHaveBeenNthCalledWith(1, { lat: 60.17, lng: 24.94 })
        expect(props.onLocationChange).toHaveBeenNthCalledWith(2, null)
    })

    it('shows loading and empty-result states but omits them for non-empty results', () => {
        const { props, rerender } = renderSearchForm({ loading: true })

        expect(screen.getByText('Lataa... Lataa')).toBeInTheDocument()
        expect(screen.queryByText('Tuloksia ei löytynyt')).not.toBeInTheDocument()

        rerender(<SearchForm {...props} loading={false} searched result={[]} />)

        expect(screen.getByText('Tuloksia ei löytynyt')).toBeInTheDocument()
        expect(screen.queryByText('Lataa... Lataa')).not.toBeInTheDocument()

        rerender(<SearchForm {...props} loading searched result={[{ nimi: 'Example Oy' }]} />)

        expect(screen.queryByText('Lataa... Lataa')).not.toBeInTheDocument()
        expect(screen.queryByText('Tuloksia ei löytynyt')).not.toBeInTheDocument()
    })
})
