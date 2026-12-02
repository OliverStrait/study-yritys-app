import { cleanup, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import LocationMap from '../src/components/LocationMap.jsx'

const mapMocks = vi.hoisted(() => ({
    clickHandler: null,
    setView: vi.fn(),
}))

vi.mock('react-leaflet', () => ({
    Circle: ({ center, radius }) => (
        <div data-testid="search-radius" data-center={center.join(',')} data-radius={radius} />
    ),
    CircleMarker: ({ center, radius, children }) => (
        <div data-testid="map-marker" data-center={center.join(',')} data-radius={radius}>
            {children}
        </div>
    ),
    MapContainer: ({ children }) => <div data-testid="map">{children}</div>,
    Popup: ({ children }) => <div>{children}</div>,
    TileLayer: () => null,
    useMap: () => ({ setView: mapMocks.setView, getZoom: () => 5 }),
    useMapEvents: (events) => {
        mapMocks.clickHandler = events.click
    },
}))

afterEach(() => {
    cleanup()
    mapMocks.clickHandler = null
    mapMocks.setView.mockClear()
})

describe('LocationMap', () => {
    it('passes a clicked map location to the supplied callback', () => {
        const onLocationChange = vi.fn()
        render(<LocationMap center={null} radius={2000} results={[]} onLocationChange={onLocationChange} />)

        mapMocks.clickHandler({ latlng: { lat: 60.17, lng: 24.94 } })

        expect(onLocationChange).toHaveBeenCalledWith({ lat: 60.17, lng: 24.94 })
    })

    it('shows the selected location, radius and valid search results', () => {
        render(
            <LocationMap
                center={{ lat: 60.17, lng: 24.94 }}
                radius={2500}
                results={[
                    {
                        Y_tunnus: '1234567-8',
                        nimi: 'Esimerkki Oy',
                        positions: [{
                            geometry: { coordinates: [24.95, 60.18] },
                            osoite: 'Esimerkkikatu 1',
                            kaupunki: 'Helsinki',
                        }],
                    },
                    {
                        Y_tunnus: 'invalid',
                        nimi: 'Virheellinen sijainti Oy',
                        positions: [{ geometry: { coordinates: ['24.95', 60.18] } }],
                    },
                ]}
                onLocationChange={vi.fn()}
            />,
        )

        expect(screen.getByTestId('search-radius')).toHaveAttribute('data-center', '60.17,24.94')
        expect(screen.getByTestId('search-radius')).toHaveAttribute('data-radius', '2500')
        expect(screen.getAllByTestId('map-marker')).toHaveLength(2)
        expect(screen.getByText('Valittu haun keskipiste')).toBeInTheDocument()
        expect(screen.getByText('Esimerkki Oy')).toBeInTheDocument()
        expect(screen.getByText('Esimerkkikatu 1, Helsinki')).toBeInTheDocument()
        expect(screen.queryByText('Virheellinen sijainti Oy')).not.toBeInTheDocument()
    })
})
