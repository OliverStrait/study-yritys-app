import { useState } from 'react'
import axios from "axios"

import Pagination from './components/Pagination.jsx'
import LocationMap from './components/LocationMap.jsx'
import ResultList from './components/ResultList.jsx'
import SearchForm from './components/SearchForm.jsx'
import './App.css'
import "./forms.css"

const DATA_EMPTY = {
    kaupunki: "",
    osoite: "",
    website: false,
    yhtiomuoto: "",
    y_tunnus: "",
    nimi: "",
    toimiala: "",
    toimialakoodi: "",
    rekisterointi_pvm: "",
}

function useResult() {
    const [result, setResult] = useState([])
    const [pagemeta, setPageMeta] = useState(null)
    const [loading, setLoading] = useState(false)
    const [searched, setSearched] = useState(false)

    async function FetchQuery(params) {
        let result = await axios.get("/api/yritys", { params: params })
        if (result.status == 200) {
            return result.data
        }
    }

    async function load(query, page) {
        try {
            setLoading(true)
            setSearched(true)
            query.page = page
            let data = await FetchQuery(query)
            setResult(data.data)
            setPageMeta({
                active: query.page, pages: data.meta.pages
            })
        }
        finally {
            setLoading(false)
        }
    }

    function startSearch() {
        setResult([])
        setSearched(false)
    }

    return [
        loading,
        result,
        pagemeta,
        searched,
        load,
        startSearch
    ]
}

function App() {
    const [formData, setFormData] = useState(DATA_EMPTY)
    const [location, setLocation] = useState(null)
    const [radius, setRadius] = useState(1000)
    const [loading, result, pagemeta, searched, load, startSearch] = useResult()

    function updateInput(e) {
        const { name, value } = e.target
        setFormData((prev) => ({ ...prev, [name]: value }))
    }

    function toggleWebsite() {
        setFormData((prev) => ({ ...prev, website: !prev.website }))
    }

    function handleReset(e) {
        e.preventDefault()
        setFormData(DATA_EMPTY)
        setLocation(null)
        setRadius(1000)
    }

    async function fetchPage(page) {
        await load(formData, page)
    }

    function handleSearch(e) {
        e.preventDefault()
        startSearch()
        fetchPage(1)
    }

    return (
        <>
            <h1>Yritysrekisterihaku: tekniset yritykset</h1>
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
            {result.length > 0 ?
                <div className="result-field"  >
                    <Pagination key={result[0].Y_tunnus} current={pagemeta.active} pages={pagemeta.pages} callback={fetchPage} />
                    {loading ? <p>Haetaan sivua...</p> : ""}
                    <ResultList result={result} />
                </div > : ""
            }
        </>
    )
}

export default App
