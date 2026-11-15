import { useEffect } from 'react'
import { Circle, CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import './LocationMap.css'

const FINLAND_CENTER = [64.5, 26]

function MapClickHandler({ onLocationChange }) {
    useMapEvents({
        click(event) {
            onLocationChange({ lat: event.latlng.lat, lng: event.latlng.lng })
        },
    })

    return null
}

function MapViewController({ center }) {
    const map = useMap()

    useEffect(() => {
        if (center) {
            map.setView([center.lat, center.lng], Math.max(map.getZoom(), 12))
        } else {
            map.setView(FINLAND_CENTER, 5)
        }
    }, [center, map])

    return null
}

function getResultLocation(result) {
    const coordinates = result.positions?.[0]?.geometry?.coordinates
    if (!Array.isArray(coordinates) || coordinates.length !== 2) {
        return null
    }

    const [longitude, latitude] = coordinates
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
        return null
    }

    return [latitude, longitude]
}

function LocationMap({ center, radius, results, onLocationChange }) {
    return (
        <div className="location-map">
            <MapContainer center={FINLAND_CENTER} zoom={5} scrollWheelZoom>
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapClickHandler onLocationChange={onLocationChange} />
                <MapViewController center={center} />
                {center && (
                    <>
                        <Circle
                            center={[center.lat, center.lng]}
                            radius={radius}
                            pathOptions={{ color: '#146c94', fillColor: '#4aa3c7', fillOpacity: 0.18 }}
                        />
                        <CircleMarker
                            center={[center.lat, center.lng]}
                            radius={7}
                            pathOptions={{ color: '#fff', fillColor: '#146c94', fillOpacity: 1, weight: 2 }}
                        >
                            <Popup>Valittu haun keskipiste</Popup>
                        </CircleMarker>
                    </>
                )}
                {results.map((result) => {
                    const location = getResultLocation(result)
                    if (!location) {
                        return null
                    }

                    return (
                        <CircleMarker
                            key={result.Y_tunnus}
                            center={location}
                            radius={6}
                            pathOptions={{ color: '#fff', fillColor: '#bd4b2b', fillOpacity: 0.9, weight: 2 }}
                        >
                            <Popup>
                                <strong>{result.nimi}</strong>
                                <br />
                                {result.positions?.[0]?.osoite}, {result.positions?.[0]?.kaupunki}
                            </Popup>
                        </CircleMarker>
                    )
                })}
            </MapContainer>
        </div>
    )
}

export default LocationMap
