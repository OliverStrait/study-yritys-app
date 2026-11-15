import { useState } from 'react'
import { SetStorage } from '../api/storage'

const ACTED_COMPANIES = new SetStorage('viewed-companies', "Katsotut yritykset",
    {
        fetch: "Paikallisvarasto {name} hakeminen epäonnistui",
        save: "Katsotun tilan tallentaminen paikallisesti epäonnistui."
    }
);

function ResultLine({ data, isViewed, onToggleViewed }) {
    const pos = data.positions[0]
    return (
        <tr className={isViewed ? 'is-viewed' : ''}>
            {/* TODO Epätasainen data. Osalla osoitteella on protokolla nimi ja osalla ei ole. */}
            <td className="title "><a className='fa fa-external-link' target="_blank" href={data.website} >{data.nimi} </a></td>
            <td>
                <address><a target="_blank" href={"https://www.google.com/search?q=" + pos?.osoite + ", " + pos?.kaupunki}> {pos?.osoite}, {pos?.kaupunki}</a></address>
            </td>
            <td style={{ fontSize: ".8em" }}>{data.toimiala} ({data.toimialakoodi})</td>
            <td > {data.registrationDate} </td>
            <td>
                <input
                    type="checkbox"
                    checked={isViewed}
                    onChange={onToggleViewed}
                    disabled={!data.y_tunnus}
                    aria-label={`Merkitse ${data.nimi} katsotuksi`}
                />
            </td>
        </tr>
    )
}

function ResultList({ result }) {
    const [viewed, setViewed] = useState(ACTED_COMPANIES.get())
    const toggleViewed = async (id) => {
        var newe = await ACTED_COMPANIES.flipset(id)
        console.log(newe)
        setViewed(newe)

    }

    return (
        <div className="result-table-wrap">
            {viewed.error && <p role="alert">{viewed.error}</p>}
            <table className="result-table">
                <thead>
                    <tr>
                        <th scope="col">Nimi</th>
                        <th scope="col">Osoite</th>
                        <th scope="col">Toimiala</th>
                        <th scope="col">Perustettu</th>
                        <th scope="col">Katsottu</th>
                    </tr>
                </thead>
                <tbody>
                    {result.map(obj => {
                        const id = obj.y_tunnus ? String(obj.y_tunnus) : null
                        return (
                            <ResultLine
                                key={obj.y_tunnus}
                                data={obj}
                                isViewed={id !== null && viewed.set.has(id)}
                                onToggleViewed={id ? () => toggleViewed(id) : undefined}
                            />
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}

export default ResultList
