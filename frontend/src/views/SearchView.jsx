import { useState } from 'react'
import axios from 'axios'

import Pagination from '../components/Pagination.jsx'
import LocationMap from '../components/LocationMap.jsx'
import ResultList from '../components/ResultList.jsx'
import SearchForm from '../components/SearchForm.jsx'

const DATA_EMPTY = {
    kaupunki: '',
    osoite: '',
    website: false,
    yhtiomuoto: '',
    y_tunnus: '',
    nimi: '',
    toimiala: '',
    toimialakoodi: '',
    rekisterointi_pvm: '',
}

function useSearchResults() {
    const [result, setResult] = useState([])
    const [pagemeta, setPageMeta] = useState(null)
    const [loading, setLoading] = useState(false)
    const [searched, setSearched] = useState(false)

    async function fetchQuery(params, geoSearch) {
        const endpoint = geoSearch ? '/api/yritys/geo' : '/api/yritys'
        const response = await axios.get(endpoint, { params })
        return response.data
    }

    async function load(query, page, location, radius) {
        try {
            setLoading(true)
            setSearched(true)
            const params = location
                ? { location: `${location.lng},${location.lat}`, radius: radius / 1000 }
                : { ...query, page }
            const data = await fetchQuery(params, Boolean(location))
            setResult(data.data)
            setPageMeta(data.meta ? { active: page, pages: data.meta.pages } : null)
            return data.data
        } finally {
            setLoading(false)
        }
    }

    function startSearch() {
        setResult([])
        setPageMeta(null)
        setSearched(false)
    }

    return { loading, result, pagemeta, searched, load, startSearch }
}

function SearchView({
    annotations,
    storageReady,
    loadingFile,
    saveRawCompanies,
    onError,
    onEdit,
    onToggleHandled,
    onToggleLead,
}) {
    const [formData, setFormData] = useState(DATA_EMPTY)
    const [location, setLocation] = useState(null)
    const [radius, setRadius] = useState(1000)
    const { loading, result, pagemeta, searched, load, startSearch } = useSearchResults()

    function updateInput(event) {
        const { name, value } = event.target
        setFormData(previous => ({ ...previous, [name]: value }))
    }

    function toggleWebsite() {
        setFormData(previous => ({ ...previous, website: !previous.website }))
    }

    function handleReset(event) {
        event.preventDefault()
        setFormData(DATA_EMPTY)
        setLocation(null)
        setRadius(1000)
    }

    async function fetchPage(page) {
        try {
            const companies = await load(formData, page, location, radius)
            await saveRawCompanies(companies)
        } catch (error) {
            onError(error instanceof Error ? error.message : 'Yrityshaussa tapahtui virhe')
        }
    }

    function handleSearch(event) {
        event.preventDefault()
        startSearch()
        fetchPage(1)
    }

    return (
        <>
            <SearchForm
                formData={formData}
                updateInput={updateInput}
                toggleWebsite={toggleWebsite}
                onSearch={handleSearch}
                onReset={handleReset}
                loading={loading}
                searched={searched}
                result={result}
                location={location}
                onLocationChange={setLocation}
                radius={radius}
                onRadiusChange={setRadius}
            />
            {result.length > 0 && (
                <div className="result-field">
                    {pagemeta?.pages > 1 && (
                        <Pagination
                            key={result[0].Y_tunnus}
                            current={pagemeta.active}
                            pages={pagemeta.pages}
                            callback={fetchPage}
                        />
                    )}
                    {loading && <p>Haetaan sivua...</p>}
                    <ResultList
                        result={result}
                        annotations={annotations}
                        storageReady={storageReady && !loadingFile}
                        caption="Yrityshaun tulokset"
                        onEdit={onEdit}
                        onToggleHandled={onToggleHandled}
                        onToggleLead={onToggleLead}
                    />
                </div>
            )}
        </>
    )
}

export default SearchView
