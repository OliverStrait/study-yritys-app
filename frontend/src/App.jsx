import { useState } from 'react'
import './App.css'
import axios from "axios"
import "./forms.css"
import { useEffect } from 'react'
function ResultBox({ data }) {
    return (
        <div class="result-box" >
            {/* TODO Epätasainen data. Osalla osoitteella on protokolla nimi ja osalla ei ole. */}
            <h3 class="title"><a target="_blank" href={data.website} >{data.nimi}</a></h3>
            <ul>
                <address>{data.osoite}, {data.kaupunki}</address>
                <li style={{ fontSize: ".8em" }}>{data.toimiala} ({data.toimialakoodi})</li>
            </ul>
        </div>
    )
}
function ResultLine({ data }) {
    let pos = data.positions[0]
    return (
        <tr className="result-box" >
            {/* TODO Epätasainen data. Osalla osoitteella on protokolla nimi ja osalla ei ole. */}
            <td className="title "><a className='fa fa-external-link' target="_blank" href={data.website} >{data.nimi} </a></td>
            <td>
                <address><a target="_blank" href={"https://www.google.com/search?q=" + pos?.osoite + ", " + pos?.kaupunki}> {pos?.osoite}, {pos?.kaupunki}</a></address>
            </td>
            <td style={{ fontSize: ".8em" }}>{data.toimiala} ({data.toimialakoodi})</td>
            <td > {data.registrationDate} </td>
        </tr>
    )
}
/**
 * 
 * @param {{pages:{active:Number, pages: Number}, callback:(page:int)}} param0 
 * @returns 
 */
function Pagination({ current, pages, callback }) {

    /**
     * Generates array of page numbers from current page and around 
     * @param {int} current current page
     * @param {int} max all pages
     * @param {int} limit_low pages down from current page
     * @param {int} limit_max pages up from current page
     * @returns {{pages:[int],current:int,skip:{start: boolean, end:boolen}, disable: {start:boolean, end:booleand}, meta: { current: int, next: int, before: int } }}
     * - skip: Return `true` if page-range does not reach start or end
    * - disable: `true`if curent page is either max or start
     */
    function paginator(current, max, limit_low = 5, limit_max = 5) {
        const start_page = Math.max(1, current - limit_low)

        const end_page = (Math.min(max, current + limit_max)
            // Has starting puffer to always have corrent page count at start
            + Math.max(limit_max + 1 - current, 0)
        )

        const pages = Array.from({ length: end_page > max ? max : end_page - start_page + 1 }, (_, i) => i + start_page)
        return {
            pages,
            skip: { end: end_page < max, start: start_page > 1 },
            disable: { start: current == 1, end: current == max },
            meta: { current: current, next: current + 1, before: current - 1, max }
        }
    }

    const { pages: render_pages, skip: skip_to, disable, meta } = paginator(current, pages)

    return (<>

        <ul className='pagination' aria-label='Pagination'>

            {skip_to.start ? <li>
                <a href={"#"} onClick={(e) => { e.preventDefault(); callback(1) }}>&laquo;</a>
            </li> : ""
            }
            <li>
                <a className={disable.start ? "disabled" : ""} aria_label="Alkuun" href={"#"} onClick={(e) => { e.preventDefault(); callback(meta.before) }}>&lt;</a>
            </li>
            {render_pages.map((page, i) => {
                // if (page < render_low || page > render_up) return null
                if (page == current) {
                    return <li>
                        <a href=""
                            className='active'
                            aria-disabled="true"
                            aria-current="page"
                            aria-label={"sivu " + { page_num: page }}>
                            {page}
                        </a></li>
                }
                else {
                    return (
                        <li>
                            <a href={"#"} onClick={(e) => { e.preventDefault(); callback(page) }} aria-label={"sivu " + { page_num: page }}> {page}</a>
                        </li>
                    )
                }
            })}
            <li>
                <a className={disable.end ? "disabled" : ""}
                    href={"#"} onClick={(e) => { e.preventDefault(); callback(meta.next) }} aria-disabled={disable.end ? "true" : "false"}>&gt;</a>
            </li>
            {skip_to.end ? <li>
                <a href={"#"} onClick={(e) => { e.preventDefault(); callback(meta.max) }} >&raquo;</a>
            </li> : ""}

        </ul ></>)

}
/**
 * 
 * @param {{changePage:Function}} param0 
 * @returns 
 */
function ResultList({ result }) {
    return (

        <div>

            <table>
                <tbody>
                    {result.map(obj => <ResultLine data={obj} />)}
                </tbody>
            </table>
        </div>
    )
}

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
    const [page, setPage] = useState(1)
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
        // console.log("FETCH NEW PAGE", page)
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
    const [loading, result, pagemeta, searched, load, startSearch] = useResult()

    function updateInput(e) {
        const { name, value } = e.target
        setFormData((prev) => ({ ...prev, [name]: value }));
    }

    function handleReset() {
        setFormData(DATA_EMPTY)
    }

    async function fetchPage(page) {
        await load(formData, page)
    }

    return (
        <>
            <h1>Yritysrekisterihaku: tekniset yritykset</h1>
            <form action="/search" method="GET" id="form.yritystieto">

                {/* <label>Trade Register Status:
    <input onChange={updateInput} type="text" name="tradeRegisterStatus" value={formData?.tradeRegisterStatus}/>
    </label> */}


                {/* <label>Status:
    <input onChange={updateInput} type="text" name="status" value="2"/>
  </label> */}

                {/* <label>End Date:
    <input onChange={updateInput} type="date" name="endDate"/>
  </label> */}

                {/* <label>Last Modified:
    <input onChange={updateInput} type="datetime-local" name="lastModified" value={formData?.tradeRegisterStatus}/>
  </label> */}
                <fieldset>
                    <legend>Sijainti</legend>
                    <div className="form-group">
                        <label for="yritys.kaupunki">Kaupunki</label>
                        <input id="yritys.kaupunki" onChange={updateInput} type="text" name="kaupunki" value={formData?.kaupunki} />
                    </div>
                    <div className="form-group">
                        <label for="yritys.osoite">Osoite</label>
                        <input id="yritys.osoite" onChange={updateInput} type="text" name="osoite" value={formData?.osoite} />
                    </div>
                </fieldset>
                <fieldset>
                    <legend>Tunnisteet</legend>
                    <div className="form-group ">
                        <label for="yritys.nimi">Nimi </label>
                        <input id="yritys.nimi" onChange={updateInput} type="text" name="nimi" value={formData?.nimi} />
                    </div>
                    <div className="form-group">
                        <label for="yritys.y_tunnus">Y-tunnus</label>
                        <input id="yritys.y_tunnus" onChange={updateInput} type="text" name="y_tunnus" value={formData?.y_tunnus} />
                    </div>
                </fieldset>


                {/* <label>Website:
    <input onChange={updateInput} type="url" name="Website" value={formData?.}/>
  </label> */}

                <fieldset className='fill-span'>
                    <legend>Tyyppi</legend>
                    <div className="form-group">
                        <label for="yritys.toimiala">Toimiala</label>
                        <input id="yritys.toimiala" onChange={updateInput} type="text" name="toimiala" value={formData?.toimiala} placeholder='Ohjelmointi' />
                    </div>
                    <div className="form-group">
                        <label for="yritys.toimialakoodi" >Toimialakoodi</label>
                        <input id="yritys.toimialakoodi" onChange={updateInput} type="text" name="toimialakoodi" value={formData?.toimialakoodi} placeholder='62100' />
                    </div>
                    <div className="form-group">
                        <label for="yritys.yhtiomuoto">Yhtiömuoto</label>
                        <input id="yritys.yhtiomuoto" onChange={updateInput} type="text" name="yhtiomuoto" value={formData?.yhtiomuoto} />
                    </div>

                </fieldset>
                {/* <label>Rekisteröinti‑pvm:
                    <input onChange={updateInput} type="date" name="Rekisterointi_pvm" value={formData?.tradeRegisterStatus} />
                </label> */}
                <fieldset className='fill-span' name="yritys.website">
                    <div className=" fill-span">
                        <label for="w_true">Vain nettisivulliset</label>
                        <input onChange={(e) => {
                            setFormData((prev) => ({ ...prev, website: !(formData?.website) }))
                        }} type="checkbox" name="website" id="yritys.website" checked={formData?.website} />
                    </div>
                </fieldset>
                <div className="form-actions fill-span">
                    <button onClick={(e) => { e.preventDefault(); startSearch(); fetchPage(1) }} type="submit">Etsi</button>
                    <button type="reset" onClick={(e) => { e.preventDefault(); handleReset() }}>Tyhjennä</button>
                </div>
                <div className="form-actions fill-span">
                    {loading && !searched ? "Lataa... Lataa" : searched && result.length == 0 ? "Tuloksia ei löytynyt" : ""}
                </div>

            </form>
            {result.length > 0 ?
                <div className="result-field"  >
                    <Pagination key={result[0].Y_tunnus} current={pagemeta.active} pages={pagemeta.pages} callback={fetchPage}></Pagination>
                    {loading ? <p>Haetaan sivua...</p> : ""}
                    <ResultList result={result}></ResultList>
                </div > : ""
            }
        </>

    )
}

export default App
