import { getCompanyId } from '../api/useCompanyAnnotations.js'

function ResultLine({ data, annotation, isStorageReady, onEdit, onToggleHandled, onToggleLead }) {
    const pos = data.positions?.[0] ?? {}
    const id = getCompanyId(data)
    return (
        <tr className={annotation?.handled ? 'is-viewed' : ''}>
            <td className="title">

                <button
                    type="button"
                    className="company-edit-button"
                    onClick={() => onEdit(data)}
                    disabled={!id || !isStorageReady}
                    aria-label={`Muokkaa yritystä ${data.nimi || 'Nimetön yritys'}`}
                    title="Muokkaa yritystä"
                >
                    <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                </button>
                <span>
                    {data.website ? (
                        <a className="company-website-link" target="_blank" rel="noreferrer" href={data.website}>
                            {data.nimi}
                        </a>
                    ) : data.nimi || 'Nimetön yritys'}
                </span>
            </td>
            <td>
                <address><a target="_blank" href={"https://www.google.com/search?q=" + pos?.osoite + ", " + pos?.kaupunki}> {pos?.osoite}, {pos?.kaupunki}</a></address>
            </td>
            <td style={{ fontSize: ".8em" }}>{data.toimiala} ({data.toimialakoodi})</td>
            <td>{data.registrationDate}</td>
            <td>
                <input
                    type="checkbox"
                    checked={Boolean(annotation?.handled)}
                    onChange={() => onToggleHandled(id, !annotation?.handled)}
                    disabled={!id || !isStorageReady}
                    aria-label={`Merkitse ${data.nimi} käsitellyksi`}
                />
            </td>
            <td>
                <input
                    type="checkbox"
                    checked={Boolean(annotation?.lead)}
                    onChange={() => onToggleLead(id, !annotation?.lead)}
                    disabled={!id || !isStorageReady}
                    aria-label={`Merkitse ${data.nimi} liidiksi`}
                />
            </td>
        </tr>
    )
}

function ResultList({
    result,
    annotations,
    storageReady,
    caption,
    onEdit,
    onToggleHandled,
    onToggleLead,
}) {
    return (
        <div className="result-table-wrap">
            <table className="result-table">
                <caption className="visually-hidden">{caption}</caption>
                <thead>
                    <tr>
                        <th scope="col">Nimi</th>
                        <th scope="col">Osoite</th>
                        <th scope="col">Toimiala</th>
                        <th scope="col">Perustettu</th>
                        <th scope="col">Käsitelty</th>
                        <th scope="col">Liidi</th>
                    </tr>
                </thead>
                <tbody>
                    {result.map((obj, index) => {
                        const id = getCompanyId(obj)
                        return (
                            <ResultLine
                                key={id ?? index}
                                data={obj}
                                annotation={id ? annotations[id] : undefined}
                                isStorageReady={storageReady}
                                onEdit={onEdit}
                                onToggleHandled={onToggleHandled}
                                onToggleLead={onToggleLead}
                            />
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}

export default ResultList
